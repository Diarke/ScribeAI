import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Enum, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import CreatedAtMixin, UUIDPKMixin
from app.models.enums import ChatRole

if TYPE_CHECKING:
    from app.models.client import Client


class ChatMessage(UUIDPKMixin, CreatedAtMixin, Base):
    __tablename__ = "chat_messages"

    client_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    role: Mapped[ChatRole] = mapped_column(
        Enum(ChatRole, name="chat_role", native_enum=True), nullable=False
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    attachment_url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    attachment_name: Mapped[str | None] = mapped_column(String(255), nullable=True)

    client: Mapped["Client"] = relationship("Client", back_populates="chat_messages")
