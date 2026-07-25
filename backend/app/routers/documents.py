import uuid

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.errors import AppError
from app.models.call import Call
from app.models.client import Client
from app.models.document import Document
from app.models.enums import DocumentType
from app.models.user import User
from app.schemas.documents import DocumentOut, GenerateProposalResponse
from app.services import llm_service

router = APIRouter(tags=["documents"])


@router.post("/clients/{client_id}/generate-proposal", response_model=GenerateProposalResponse, status_code=201)
async def generate_proposal(
    client_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> GenerateProposalResponse:
    client = await db.scalar(select(Client).where(Client.id == client_id, Client.user_id == current_user.id))
    if client is None:
        raise AppError(404, "client_not_found", "Клиент не найден")

    latest_call = await db.scalar(
        select(Call)
        .options(selectinload(Call.analysis))
        .where(Call.client_id == client_id, Call.analysis != None)  # noqa: E711
        .order_by(Call.created_at.desc())
        .limit(1)
    )
    if latest_call is None or latest_call.analysis is None:
        raise AppError(400, "no_analysis", "Нет анализа звонков для генерации КП")

    client_data = {
        "company_name": client.company_name,
        "contact_name": client.contact_name,
        "contact_position": client.contact_position,
    }
    analysis = {
        "budget_min": latest_call.analysis.budget_min,
        "budget_max": latest_call.analysis.budget_max,
        "pain_points": latest_call.analysis.pain_points or [],
        "objections": latest_call.analysis.objections or [],
        "next_steps": latest_call.analysis.next_steps or [],
    }

    content = await llm_service.generate_proposal(client_data, analysis)

    document = Document(
        client_id=client_id,
        call_id=latest_call.id,
        type=DocumentType.proposal,
        content=content,
    )
    db.add(document)
    await db.commit()
    await db.refresh(document)

    return GenerateProposalResponse(document=document, content=content)


@router.get("/clients/{client_id}/documents", response_model=list[DocumentOut])
async def list_documents(
    client_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Document]:
    client = await db.scalar(select(Client).where(Client.id == client_id, Client.user_id == current_user.id))
    if client is None:
        raise AppError(404, "client_not_found", "Клиент не найден")

    result = await db.execute(
        select(Document).where(Document.client_id == client_id).order_by(Document.created_at.desc())
    )
    return list(result.scalars().all())
