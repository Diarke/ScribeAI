import uuid
from datetime import date

from fastapi import APIRouter, BackgroundTasks, Depends, Form, UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.errors import AppError
from app.models.call import Call
from app.models.call_analysis import CallAnalysis
from app.models.client import Client
from app.models.enums import CallStatus
from app.models.user import User
from app.schemas.calls import (
    AnalysisUpdateRequest,
    AudioUrlOut,
    CallOut,
    CallStatusOut,
    CallUploadResponse,
    TranscriptUpdateRequest,
)
from app.services import call_processing_service, supabase_service

router = APIRouter(prefix="/calls", tags=["calls"])


async def _get_owned_call(call_id: uuid.UUID, user: User, db: AsyncSession) -> Call:
    call = await db.scalar(
        select(Call)
        .join(Client, Call.client_id == Client.id)
        .options(selectinload(Call.analysis))
        .where(Call.id == call_id, Client.user_id == user.id)
    )
    if call is None:
        raise AppError(404, "call_not_found", "Звонок не найден")
    return call


@router.post("/upload", response_model=CallUploadResponse, status_code=202)
async def upload_call(
    background_tasks: BackgroundTasks,
    audio_file: UploadFile,
    call_date: date = Form(...),
    duration_seconds: int = Form(...),
    client_id: uuid.UUID | None = Form(default=None),
    client_name: str | None = Form(default=None),
    client_phone: str | None = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Call:
    subscription = current_user.subscription
    if subscription is None:
        raise AppError(402, "no_subscription", "Подписка не найдена")

    projected_hours_used = subscription.hours_used + duration_seconds / 3600
    if projected_hours_used > subscription.hours_limit:
        raise AppError(
            402,
            "hours_limit_reached",
            "Достигнут лимит часов по текущему тарифу. Обновите подписку, чтобы продолжить.",
        )

    if client_id is not None:
        client = await db.scalar(
            select(Client).where(Client.id == client_id, Client.user_id == current_user.id)
        )
        if client is None:
            raise AppError(404, "client_not_found", "Клиент не найден")
    else:
        if not client_name:
            raise AppError(
                400,
                "client_required",
                "Укажите client_id или client_name для создания нового клиента",
            )
        client = Client(
            user_id=current_user.id,
            company_name=client_name,
            contact_name=client_name,
            phone=client_phone,
        )
        db.add(client)
        await db.flush()

    audio_bytes = await audio_file.read()
    storage_path = f"{current_user.id}/{uuid.uuid4()}-{audio_file.filename or 'call.mp3'}"
    audio_path = await supabase_service.upload_call_recording(
        storage_path, audio_bytes, audio_file.content_type
    )

    call = Call(
        client_id=client.id,
        audio_path=audio_path,
        status=CallStatus.pending,
        call_date=call_date,
        duration_seconds=duration_seconds,
    )
    db.add(call)
    await db.commit()
    await db.refresh(call)

    background_tasks.add_task(call_processing_service.process_call, call.id)

    return call


@router.get("/{call_id}", response_model=CallOut)
async def get_call(
    call_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CallOut:
    """Returns call data without the audio URL — signing it can be slow or
    transiently unavailable on Supabase's side (see get_call_audio_url), and
    that shouldn't block the whole page (transcript, analysis, etc.) from
    loading. Clients fetch the audio URL separately via GET /{call_id}/audio-url.
    """
    call = await _get_owned_call(call_id, current_user, db)
    return call


@router.get("/{call_id}/audio-url", response_model=AudioUrlOut)
async def get_call_audio_url_endpoint(
    call_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> AudioUrlOut:
    """Separate, fast-failing endpoint for the signed audio URL.

    Returns 503 audio_not_ready (not 500) when Supabase Storage is in one of
    its transient "Object not found" windows — intended to be polled by the
    client every few seconds until it succeeds, rather than having a single
    request block for however long the outage lasts.
    """
    call = await _get_owned_call(call_id, current_user, db)
    audio_url = await supabase_service.get_call_audio_url(call.audio_path)
    return AudioUrlOut(audio_url=audio_url)


@router.get("/{call_id}/status", response_model=CallStatusOut)
async def get_call_status(
    call_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Call:
    return await _get_owned_call(call_id, current_user, db)


@router.patch("/{call_id}/transcript", response_model=CallOut)
async def update_transcript(
    call_id: uuid.UUID,
    payload: TranscriptUpdateRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Call:
    call = await _get_owned_call(call_id, current_user, db)
    call.transcript_edited = payload.transcript_edited
    await db.commit()
    await db.refresh(call)

    background_tasks.add_task(call_processing_service.reanalyze_call, call.id)

    return call


@router.patch("/{call_id}/analysis", response_model=CallOut)
async def update_analysis(
    call_id: uuid.UUID,
    payload: AnalysisUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Call:
    call = await _get_owned_call(call_id, current_user, db)

    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        return call

    analysis = call.analysis
    if analysis is None:
        analysis = CallAnalysis(call_id=call.id)
        db.add(analysis)

    for field, value in updates.items():
        setattr(analysis, field, value)
    analysis.version += 1

    await db.commit()
    await db.refresh(call)
    return call


@router.delete("/{call_id}", status_code=204)
async def delete_call(
    call_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    call = await _get_owned_call(call_id, current_user, db)
    await db.delete(call)
    await db.commit()
