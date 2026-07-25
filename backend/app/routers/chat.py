import uuid

from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.errors import AppError
from app.models.call import Call
from app.models.chat_message import ChatMessage
from app.models.client import Client
from app.models.enums import ChatRole
from app.models.user import User
from app.schemas.chat import (
    ChatAttachmentResponse,
    ChatMessageOut,
    ChatSendRequest,
    ChatSendResponse,
)
from app.services import llm_service, supabase_service

router = APIRouter(tags=["chat"])

HISTORY_LIMIT = 20


async def _get_owned_client(client_id: uuid.UUID, user: User, db: AsyncSession) -> Client:
    client = await db.scalar(select(Client).where(Client.id == client_id, Client.user_id == user.id))
    if client is None:
        raise AppError(404, "client_not_found", "Клиент не найден")
    return client


def _build_client_context(client: Client, calls: list[Call]) -> str:
    lines = [f"Компания: {client.company_name}", f"Контакт: {client.contact_name}"]
    for call in calls:
        lines.append(f"\n--- Звонок от {call.call_date} ---")
        if call.transcript_edited or call.transcript_raw:
            lines.append(f"Транскрипт: {call.transcript_edited or call.transcript_raw}")
        if call.analysis:
            lines.append(
                f"Бюджет: {call.analysis.budget_min}-{call.analysis.budget_max}, "
                f"Боли: {call.analysis.pain_points}, "
                f"Возражения: {call.analysis.objections}, "
                f"Следующие шаги: {call.analysis.next_steps}"
            )
    return "\n".join(lines)


@router.get("/clients/{client_id}/chat", response_model=list[ChatMessageOut])
async def list_chat_messages(
    client_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[ChatMessage]:
    await _get_owned_client(client_id, current_user, db)

    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.client_id == client_id)
        .order_by(ChatMessage.created_at.asc())
    )
    return list(result.scalars().all())


@router.post("/clients/{client_id}/chat", response_model=ChatSendResponse, status_code=201)
async def send_chat_message(
    client_id: uuid.UUID,
    payload: ChatSendRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ChatSendResponse:
    client = await _get_owned_client(client_id, current_user, db)

    calls_result = await db.execute(
        select(Call)
        .options(selectinload(Call.analysis))
        .where(Call.client_id == client_id)
        .order_by(Call.call_date.asc())
    )
    calls = list(calls_result.scalars().all())
    client_context = _build_client_context(client, calls)

    history_result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.client_id == client_id)
        .order_by(ChatMessage.created_at.desc())
        .limit(HISTORY_LIMIT)
    )
    history = list(reversed(history_result.scalars().all()))
    chat_history = [{"role": message.role.value, "content": message.content} for message in history]

    reply_text = await llm_service.chat_reply(client_context, chat_history, payload.message)

    user_message = ChatMessage(client_id=client_id, role=ChatRole.user, content=payload.message)
    assistant_message = ChatMessage(client_id=client_id, role=ChatRole.assistant, content=reply_text)
    db.add_all([user_message, assistant_message])
    await db.commit()
    await db.refresh(user_message)
    await db.refresh(assistant_message)

    return ChatSendResponse(user_message=user_message, assistant_message=assistant_message)


@router.post("/clients/{client_id}/chat/attachment", response_model=ChatAttachmentResponse, status_code=201)
async def upload_chat_attachment(
    client_id: uuid.UUID,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ChatAttachmentResponse:
    await _get_owned_client(client_id, current_user, db)

    content = await file.read()
    filename = file.filename or "attachment"
    storage_path = f"chat/{client_id}/{uuid.uuid4()}-{filename}"
    url = await supabase_service.upload_attachment(storage_path, content, file.content_type)

    return ChatAttachmentResponse(url=url, name=filename)
