import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.errors import AppError
from app.models.call import Call
from app.models.client import Client
from app.models.user import User
from app.schemas.clients import (
    ClientCreateRequest,
    ClientDetailOut,
    ClientOut,
    LatestAnalysisOut,
)

router = APIRouter(prefix="/clients", tags=["clients"])


async def _get_owned_client(client_id: uuid.UUID, user: User, db: AsyncSession) -> Client:
    client = await db.scalar(select(Client).where(Client.id == client_id, Client.user_id == user.id))
    if client is None:
        raise AppError(404, "client_not_found", "Клиент не найден")
    return client


@router.get("", response_model=list[ClientOut])
async def list_clients(
    favorite: bool | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Client]:
    query = select(Client).where(Client.user_id == current_user.id)
    if favorite is not None:
        query = query.where(Client.is_favorite == favorite)
    query = query.order_by(Client.created_at.desc())

    result = await db.execute(query)
    return list(result.scalars().all())


@router.get("/{client_id}", response_model=ClientDetailOut)
async def get_client(
    client_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ClientDetailOut:
    client = await db.scalar(
        select(Client)
        .options(selectinload(Client.calls).selectinload(Call.analysis))
        .where(Client.id == client_id, Client.user_id == current_user.id)
    )
    if client is None:
        raise AppError(404, "client_not_found", "Клиент не найден")

    calls_by_recency = sorted(client.calls, key=lambda call: call.created_at, reverse=True)
    latest_analysis = None
    for call in calls_by_recency:
        if call.analysis is not None:
            latest_analysis = LatestAnalysisOut(
                call_id=call.id,
                budget_min=call.analysis.budget_min,
                budget_max=call.analysis.budget_max,
                pain_points=call.analysis.pain_points or [],
                objections=call.analysis.objections or [],
                next_steps=call.analysis.next_steps or [],
                version=call.analysis.version,
            )
            break

    return ClientDetailOut(
        **ClientOut.model_validate(client).model_dump(),
        calls=calls_by_recency,
        latest_analysis=latest_analysis,
    )


@router.post("", response_model=ClientOut, status_code=201)
async def create_client(
    payload: ClientCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Client:
    client = Client(user_id=current_user.id, **payload.model_dump())
    db.add(client)
    await db.commit()
    await db.refresh(client)
    return client


@router.patch("/{client_id}/favorite", response_model=ClientOut)
async def toggle_favorite(
    client_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Client:
    client = await _get_owned_client(client_id, current_user, db)
    client.is_favorite = not client.is_favorite
    await db.commit()
    await db.refresh(client)
    return client
