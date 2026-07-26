import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, Enum, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import CreatedAtMixin, UUIDPKMixin
from app.models.enums import CallStatus

if TYPE_CHECKING:
    from app.models.call_analysis import CallAnalysis
    from app.models.client import Client
    from app.models.document import Document


class Call(UUIDPKMixin, CreatedAtMixin, Base):
    __tablename__ = "calls"

    client_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    audio_path: Mapped[str] = mapped_column(String(2048), nullable=False)
    status: Mapped[CallStatus] = mapped_column(
        Enum(CallStatus, name="call_status", native_enum=True),
        nullable=False,
        default=CallStatus.pending,
        server_default=CallStatus.pending.value,
        index=True,
    )
    call_date: Mapped[date] = mapped_column(Date, nullable=False)
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    transcript_raw: Mapped[str | None] = mapped_column(Text, nullable=True)
    transcript_edited: Mapped[str | None] = mapped_column(Text, nullable=True)
    # [{start, end, speaker, text}, ...]
    transcript_segments: Mapped[list | None] = mapped_column(JSONB, nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)

    client: Mapped["Client"] = relationship("Client", back_populates="calls")
    analysis: Mapped["CallAnalysis | None"] = relationship(
        "CallAnalysis", back_populates="call", cascade="all, delete-orphan", uselist=False
    )
    documents: Mapped[list["Document"]] = relationship("Document", back_populates="call")
