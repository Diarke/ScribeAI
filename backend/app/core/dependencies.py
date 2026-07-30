from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.errors import AppError
from app.core.security import decode_access_token
from app.models.user import User

# Using HTTPBearer (rather than a raw `authorization: str | None = Header(...)`
# param on every route) gives Swagger UI a proper "Authorize" button — Swagger
# UI has a known issue where Optional header params don't get sent from /docs,
# which made every protected endpoint fail when tested there.
#
# auto_error=False + our own AppError(401, ...) below (instead of letting
# HTTPBearer raise its default 403) because the frontend's api client keys
# its session-expired/redirect-to-login logic specifically off a 401 status.
security = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Verifies the Bearer JWT and loads the matching app User (with team + subscription).

    Use as `Depends(get_current_user)` on every protected router.
    """
    if credentials is None:
        raise AppError(401, "unauthorized", "Отсутствует заголовок Authorization: Bearer <token>")

    token = credentials.credentials
    payload = decode_access_token(token)

    user_id = payload.get("sub")
    if not user_id:
        raise AppError(401, "unauthorized", "Токен не содержит идентификатор пользователя")

    try:
        user_uuid = UUID(user_id)
    except ValueError as exc:
        raise AppError(401, "unauthorized", "Некорректный идентификатор пользователя в токене") from exc

    result = await db.execute(
        select(User)
        .options(selectinload(User.team), selectinload(User.subscription))
        .where(User.id == user_uuid)
    )
    user = result.scalar_one_or_none()
    if user is None:
        raise AppError(401, "unauthorized", "Пользователь не найден")

    return user
