import uuid

from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.errors import AppError
from app.models.client import Client
from app.models.enums import AttachmentType
from app.models.note import Note
from app.models.user import User
from app.schemas.notes import NoteOut
from app.services import supabase_service

router = APIRouter(tags=["notes"])


async def _get_owned_client(client_id: uuid.UUID, user: User, db: AsyncSession) -> Client:
    client = await db.scalar(select(Client).where(Client.id == client_id, Client.user_id == user.id))
    if client is None:
        raise AppError(404, "client_not_found", "Клиент не найден")
    return client


def _attachment_type_from_mime(content_type: str | None) -> AttachmentType:
    if content_type and content_type.startswith("image/"):
        return AttachmentType.image
    return AttachmentType.document


@router.get("/clients/{client_id}/notes", response_model=list[NoteOut])
async def list_notes(
    client_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Note]:
    await _get_owned_client(client_id, current_user, db)

    result = await db.execute(
        select(Note).where(Note.client_id == client_id).order_by(Note.created_at.desc())
    )
    return list(result.scalars().all())


@router.post("/clients/{client_id}/notes", response_model=NoteOut, status_code=201)
async def create_note(
    client_id: uuid.UUID,
    text: str = Form(...),
    file: UploadFile | None = File(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Note:
    await _get_owned_client(client_id, current_user, db)

    attachment_url = None
    attachment_name = None
    attachment_type = None

    if file is not None:
        content = await file.read()
        attachment_name = file.filename or "attachment"
        storage_path = f"notes/{client_id}/{uuid.uuid4()}-{attachment_name}"
        attachment_url = await supabase_service.upload_attachment(storage_path, content, file.content_type)
        attachment_type = _attachment_type_from_mime(file.content_type)

    note = Note(
        client_id=client_id,
        author_id=current_user.id,
        text=text,
        attachment_url=attachment_url,
        attachment_name=attachment_name,
        attachment_type=attachment_type,
    )
    db.add(note)
    await db.commit()
    await db.refresh(note)
    return note


@router.delete("/notes/{note_id}", status_code=204)
async def delete_note(
    note_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    note = await db.scalar(
        select(Note).join(Client, Note.client_id == Client.id).where(
            Note.id == note_id, Client.user_id == current_user.id
        )
    )
    if note is None:
        raise AppError(404, "note_not_found", "Заметка не найдена")

    await db.delete(note)
    await db.commit()
