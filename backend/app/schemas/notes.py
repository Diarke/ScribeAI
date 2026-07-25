import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.enums import AttachmentType


class NoteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    client_id: uuid.UUID
    author_id: uuid.UUID
    text: str
    attachment_url: str | None
    attachment_name: str | None
    attachment_type: AttachmentType | None
    created_at: datetime
