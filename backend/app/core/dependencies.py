from uuid import UUID

from fastapi import Depends, Header
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.errors import AppError
from app.core.security import decode_access_token
from app.models.user import User


async def get_current_user(
    authorization: str | None = Header(default=None),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Verifies the Bearer JWT and loads the matching app User (with team + subscription).

    Use as `Depends(get_current_user)` on every protected router.
    """
    if not authorization or not authorization.lower().startswith("bearer "):
        raise AppError(401, "unauthorized", "Отсутствует заголовок Authorization: Bearer <token>")

    token = authorization.split(" ", 1)[1].strip()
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
