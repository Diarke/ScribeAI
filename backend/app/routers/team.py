import uuid

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.errors import AppError
from app.models.enums import TeamInviteStatus
from app.models.team import Team
from app.models.team_invite import TeamInvite
from app.models.user import User
from app.schemas.team import (
    AcceptInviteResponse,
    MyInviteOut,
    RoleUpdateRequest,
    TeamInviteOut,
    TeamInviteRequest,
    TeamOut,
)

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
    invited_user = await db.scalar(select(User).where(User.email == payload.email))
    if invited_user is None:
        raise AppError(
            404,
            "user_not_found",
            "Пользователь с такой почтой не найден. Он должен сначала зарегистрироваться в ScribeAI",
        )

    team = await db.scalar(select(Team).where(Team.owner_id == current_user.id))
    if team is None:
        team = Team(owner_id=current_user.id, name=current_user.company_name)
        db.add(team)
        await db.flush()
        current_user.team_id = team.id

    if invited_user.team_id == team.id:
        raise AppError(400, "already_member", "Этот пользователь уже в команде")

    existing_invite = await db.scalar(
        select(TeamInvite).where(
            TeamInvite.team_id == team.id,
            TeamInvite.email == payload.email,
            TeamInvite.status == TeamInviteStatus.pending,
        )
    )
    if existing_invite is not None:
        raise AppError(400, "invite_already_sent", "Приглашение уже отправлено этому пользователю")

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


@router.get("/my-invites", response_model=list[MyInviteOut])
async def my_invites(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[MyInviteOut]:
    result = await db.execute(
        select(TeamInvite)
        .options(selectinload(TeamInvite.team), selectinload(TeamInvite.invited_by_user))
        .where(
            TeamInvite.email == current_user.email,
            TeamInvite.status == TeamInviteStatus.pending,
        )
        .order_by(TeamInvite.created_at.desc())
    )
    invites = result.scalars().all()
    return [
        MyInviteOut(
            id=invite.id,
            team_name=invite.team.name,
            invited_by_name=invite.invited_by_user.name,
            role=invite.role,
            created_at=invite.created_at,
        )
        for invite in invites
    ]


@router.post("/invite/{invite_id}/accept", response_model=AcceptInviteResponse)
async def accept_invite(
    invite_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> AcceptInviteResponse:
    invite = await db.scalar(
        select(TeamInvite)
        .options(selectinload(TeamInvite.team))
        .where(
            TeamInvite.id == invite_id,
            TeamInvite.email == current_user.email,
            TeamInvite.status == TeamInviteStatus.pending,
        )
    )
    if invite is None:
        raise AppError(404, "invite_not_found", "Приглашение не найдено")

    current_user.team_id = invite.team_id
    current_user.role = invite.role
    invite.status = TeamInviteStatus.accepted
    await db.commit()
    return AcceptInviteResponse(team_name=invite.team.name, role=invite.role)


@router.post("/invite/{invite_id}/decline", status_code=204)
async def decline_invite(
    invite_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    invite = await db.scalar(
        select(TeamInvite).where(
            TeamInvite.id == invite_id,
            TeamInvite.email == current_user.email,
            TeamInvite.status == TeamInviteStatus.pending,
        )
    )
    if invite is None:
        raise AppError(404, "invite_not_found", "Приглашение не найдено")

    invite.status = TeamInviteStatus.declined
    await db.commit()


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
