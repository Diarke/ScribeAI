import uuid

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.errors import AppError
from app.models.enums import TeamInviteStatus
from app.models.team import Team
from app.models.team_invite import TeamInvite
from app.models.user import User
from app.schemas.team import RoleUpdateRequest, TeamInviteOut, TeamInviteRequest, TeamOut

router = APIRouter(prefix="/team", tags=["team"])


async def _get_owned_team(current_user: User, db: AsyncSession) -> Team:
    team = await db.scalar(select(Team).where(Team.owner_id == current_user.id))
    if team is None:
        raise AppError(404, "team_not_found", "У вас пока нет команды")
    return team


@router.get("", response_model=TeamOut)
async def get_team(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TeamOut:
    team_id = current_user.team_id or (
        await db.scalar(select(Team.id).where(Team.owner_id == current_user.id))
    )
    if team_id is None:
        return TeamOut(members=[], pending_invites=[])

    members_result = await db.execute(select(User).where(User.team_id == team_id))
    invites_result = await db.execute(
        select(TeamInvite).where(
            TeamInvite.team_id == team_id, TeamInvite.status == TeamInviteStatus.pending
        )
    )
    return TeamOut(
        members=list(members_result.scalars().all()),
        pending_invites=list(invites_result.scalars().all()),
    )


@router.post("/invite", response_model=TeamInviteOut, status_code=201)
async def invite_member(
    payload: TeamInviteRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TeamInvite:
    team = await db.scalar(select(Team).where(Team.owner_id == current_user.id))
    if team is None:
        team = Team(owner_id=current_user.id, name=current_user.company_name)
        db.add(team)
        await db.flush()
        current_user.team_id = team.id

    existing = await db.scalar(
        select(TeamInvite).where(
            TeamInvite.team_id == team.id,
            TeamInvite.email == payload.email,
            TeamInvite.status == TeamInviteStatus.pending,
        )
    )
    if existing is not None:
        raise AppError(400, "invite_exists", "Приглашение для этого email уже отправлено")

    invite = TeamInvite(
        team_id=team.id,
        email=payload.email,
        role=payload.role,
        invited_by=current_user.id,
    )
    db.add(invite)
    await db.commit()
    await db.refresh(invite)
    return invite


@router.patch("/members/{user_id}/role", response_model=RoleUpdateRequest)
async def update_member_role(
    user_id: uuid.UUID,
    payload: RoleUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> RoleUpdateRequest:
    team = await _get_owned_team(current_user, db)

    member = await db.scalar(select(User).where(User.id == user_id, User.team_id == team.id))
    if member is None:
        raise AppError(404, "member_not_found", "Участник не найден")

    member.role = payload.role
    await db.commit()
    return payload


@router.delete("/members/{user_id}", status_code=204)
async def remove_member(
    user_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    team = await _get_owned_team(current_user, db)

    if user_id == current_user.id:
        raise AppError(400, "cannot_remove_owner", "Нельзя удалить владельца команды")

    member = await db.scalar(select(User).where(User.id == user_id, User.team_id == team.id))
    if member is None:
        raise AppError(404, "member_not_found", "Участник не найден")

    member.team_id = None
    await db.commit()


@router.delete("/invite/{invite_id}", status_code=204)
async def cancel_invite(
    invite_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    team = await _get_owned_team(current_user, db)

    invite = await db.scalar(
        select(TeamInvite).where(TeamInvite.id == invite_id, TeamInvite.team_id == team.id)
    )
    if invite is None:
        raise AppError(404, "invite_not_found", "Приглашение не найдено")

    await db.delete(invite)
    await db.commit()
