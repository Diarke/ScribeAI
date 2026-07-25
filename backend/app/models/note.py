import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Enum, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import CreatedAtMixin, UUIDPKMixin
from app.models.enums import AttachmentType

if TYPE_CHECKING:
    from app.models.client import Client
    from app.models.user import User


class Note(UUIDPKMixin, CreatedAtMixin, Base):
    __tablename__ = "notes"

    client_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    author_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    text: Mapped[str] = mapped_column(Text, nullable=False)
    attachment_url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    attachment_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    attachment_type: Mapped[AttachmentType | None] = mapped_column(
        Enum(AttachmentType, name="attachment_type", native_enum=True), nullable=True
    )

    client: Mapped["Client"] = relationship("Client", back_populates="notes")
    author: Mapped["User"] = relationship("User", back_populates="notes")
