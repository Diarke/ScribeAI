import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import ChatRole


class ChatMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    role: ChatRole
    content: str
    attachment_url: str | None
    attachment_name: str | None
    created_at: datetime


class ChatSendRequest(BaseModel):
    message: str = Field(min_length=1)


class ChatSendResponse(BaseModel):
    user_message: ChatMessageOut
    assistant_message: ChatMessageOut


class ChatAttachmentResponse(BaseModel):
    url: str
    name: str
