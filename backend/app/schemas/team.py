import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr

from app.models.enums import TeamInviteStatus, UserRole


class TeamMemberOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    name: str
    role: UserRole


class TeamInviteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    role: UserRole
    status: TeamInviteStatus
    created_at: datetime


class TeamOut(BaseModel):
    members: list[TeamMemberOut]
    pending_invites: list[TeamInviteOut]


class TeamInviteRequest(BaseModel):
    email: EmailStr
    role: UserRole


class RoleUpdateRequest(BaseModel):
    role: UserRole


class MyInviteOut(BaseModel):
    id: uuid.UUID
    team_name: str
    invited_by_name: str
    role: UserRole
    created_at: datetime


class AcceptInviteResponse(BaseModel):
    team_name: str
    role: UserRole
