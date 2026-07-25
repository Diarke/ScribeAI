import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Enum, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import CreatedAtMixin, UUIDPKMixin
from app.models.enums import TeamInviteStatus, UserRole

if TYPE_CHECKING:
    from app.models.team import Team
    from app.models.user import User


class TeamInvite(UUIDPKMixin, CreatedAtMixin, Base):
    __tablename__ = "team_invites"

    team_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("teams.id", ondelete="CASCADE"), nullable=False, index=True
    )
    email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, name="user_role", native_enum=True), nullable=False
    )
    status: Mapped[TeamInviteStatus] = mapped_column(
        Enum(TeamInviteStatus, name="team_invite_status", native_enum=True),
        nullable=False,
        default=TeamInviteStatus.pending,
        server_default=TeamInviteStatus.pending.value,
    )
    invited_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )

    team: Mapped["Team"] = relationship("Team", back_populates="invites")
    invited_by_user: Mapped["User"] = relationship(
        "User", back_populates="sent_invites", foreign_keys=[invited_by]
    )
