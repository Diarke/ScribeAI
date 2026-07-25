import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.enums import DocumentType


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    client_id: uuid.UUID
    call_id: uuid.UUID | None
    type: DocumentType
    content: str
    file_url: str | None
    created_at: datetime


class GenerateProposalResponse(BaseModel):
    document: DocumentOut
    content: str
