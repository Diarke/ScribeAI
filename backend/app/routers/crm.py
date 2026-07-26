import uuid

from fastapi import APIRouter, Depends, Query
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.errors import AppError
from app.core.security import create_oauth_state, decode_oauth_state
from app.models.call import Call
from app.models.client import Client
from app.models.crm_connection import CrmConnection
from app.models.enums import CrmProvider
from app.models.user import User
from app.schemas.crm import (
    AmocrmConnectResponse,
    Bitrix24ConnectRequest,
    CrmConnectionOut,
    CrmStatusOut,
    SendToCrmResponse,
)
from app.services import crm_service

router = APIRouter(tags=["crm"])


@router.get("/crm/status", response_model=CrmStatusOut)
async def crm_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CrmStatusOut:
    result = await db.execute(select(CrmConnection).where(CrmConnection.user_id == current_user.id))
    return CrmStatusOut(connections=list(result.scalars().all()))


@router.post("/crm/amocrm/connect", response_model=AmocrmConnectResponse)
async def amocrm_connect(current_user: User = Depends(get_current_user)) -> AmocrmConnectResponse:
    state = create_oauth_state(str(current_user.id))
    return AmocrmConnectResponse(auth_url=crm_service.get_amocrm_auth_url(state))


@router.get("/crm/amocrm/callback")
async def amocrm_callback(
    code: str = Query(...),
    state: str = Query(...),
    referer: str = Query(...),
    db: AsyncSession = Depends(get_db),
) -> RedirectResponse:
    error_url = f"{settings.frontend_origin}/settings?tab=crm&crm_error=1"

    try:
        user_id = decode_oauth_state(state)
        tokens = await crm_service.exchange_amocrm_code(code, referer)

        connection = await db.scalar(
            select(CrmConnection).where(
                CrmConnection.user_id == user_id, CrmConnection.provider == CrmProvider.amocrm
            )
        )
        if connection is None:
            connection = CrmConnection(user_id=user_id, provider=CrmProvider.amocrm, domain=referer)
            db.add(connection)

        connection.access_token = tokens["access_token"]
        connection.refresh_token = tokens.get("refresh_token")
        connection.domain = referer

        await db.commit()
    except AppError:
        await db.rollback()
        return RedirectResponse(url=error_url)

    success_url = f"{settings.frontend_origin}/settings?tab=crm&crm_connected=amocrm"
    return RedirectResponse(url=success_url)


@router.post("/crm/bitrix24/connect", response_model=CrmConnectionOut)
async def bitrix24_connect(
    payload: Bitrix24ConnectRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CrmConnection:
    connection = await db.scalar(
        select(CrmConnection).where(
            CrmConnection.user_id == current_user.id, CrmConnection.provider == CrmProvider.bitrix24
        )
    )
    if connection is None:
        connection = CrmConnection(
            user_id=current_user.id,
            provider=CrmProvider.bitrix24,
            access_token="",
            domain=payload.domain,
        )
        db.add(connection)

    connection.webhook_url = payload.webhook_url
    connection.domain = payload.domain

    await db.commit()
    await db.refresh(connection)
    return connection


@router.delete("/crm/{provider}/disconnect", status_code=204)
async def disconnect_crm(
    provider: CrmProvider,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    connection = await db.scalar(
        select(CrmConnection).where(
            CrmConnection.user_id == current_user.id, CrmConnection.provider == provider
        )
    )
    if connection is None:
        raise AppError(404, "crm_not_connected", "CRM не подключена")

    await db.delete(connection)
    await db.commit()


@router.post("/clients/{client_id}/send-to-crm", response_model=SendToCrmResponse)
async def send_to_crm(
    client_id: uuid.UUID,
    provider: CrmProvider = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SendToCrmResponse:
    client = await db.scalar(select(Client).where(Client.id == client_id, Client.user_id == current_user.id))
    if client is None:
        raise AppError(404, "client_not_found", "Клиент не найден")

    connection = await db.scalar(
        select(CrmConnection).where(
            CrmConnection.user_id == current_user.id, CrmConnection.provider == provider
        )
    )
    if connection is None:
        raise AppError(400, "crm_not_connected", "CRM не подключена")

    latest_call = await db.scalar(
        select(Call)
        .options(selectinload(Call.analysis))
        .where(Call.client_id == client_id, Call.analysis != None)  # noqa: E711
        .order_by(Call.created_at.desc())
        .limit(1)
    )
    if latest_call is None or latest_call.analysis is None:
        raise AppError(400, "no_analysis", "Нет анализа звонков для отправки в CRM")

    analysis = {
        "budget_min": latest_call.analysis.budget_min,
        "budget_max": latest_call.analysis.budget_max,
        "pain_points": latest_call.analysis.pain_points or [],
        "objections": latest_call.analysis.objections or [],
        "next_steps": latest_call.analysis.next_steps or [],
    }

    if provider == CrmProvider.amocrm:
        await crm_service.send_to_amocrm(connection, client, analysis)
    else:
        await crm_service.send_to_bitrix24(connection, client, analysis)

    return SendToCrmResponse(status="sent", provider=provider)
