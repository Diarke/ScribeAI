from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Header
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.errors import AppError
from app.models.enums import BillingPeriod, SubscriptionPlan, SubscriptionStatus, UserRole
from app.models.subscription import Subscription
from app.models.user import User
from app.schemas.auth import LoginRequest, RefreshRequest, RegisterRequest, TokenResponse, UserOut
from app.services import supabase_service

router = APIRouter(prefix="/auth", tags=["auth"])

STARTER_PLAN_HOURS_LIMIT = 50


@router.post("/register", response_model=TokenResponse, status_code=201)
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    existing = await db.execute(select(User.id).where(User.email == payload.email))
    if existing.scalar_one_or_none() is not None:
        raise AppError(400, "email_taken", "Пользователь с таким email уже зарегистрирован")

    auth_user_id = await supabase_service.register_auth_user(payload.email, payload.password)

    try:
        user = User(
            id=auth_user_id,
            email=payload.email,
            name=payload.name,
            company_name=payload.company_name,
            role=UserRole.admin,
        )
        db.add(user)
        await db.flush()

        db.add(
            Subscription(
                user_id=user.id,
                plan=SubscriptionPlan.starter,
                billing_period=BillingPeriod.monthly,
                hours_limit=STARTER_PLAN_HOURS_LIMIT,
                status=SubscriptionStatus.active,
                current_period_end=datetime.now(timezone.utc) + timedelta(days=30),
            )
        )
        await db.commit()
    except IntegrityError:
        await db.rollback()
        await supabase_service.delete_auth_user(auth_user_id)
        raise AppError(400, "email_taken", "Пользователь с таким email уже зарегистрирован") from None
    except AppError:
        await db.rollback()
        await supabase_service.delete_auth_user(auth_user_id)
        raise
    except Exception as exc:
        await db.rollback()
        await supabase_service.delete_auth_user(auth_user_id)
        raise AppError(
            500, "registration_failed", "Не удалось завершить регистрацию. Попробуйте позже"
        ) from exc

    session = await supabase_service.sign_in_with_password(payload.email, payload.password)
    return TokenResponse(access_token=session.access_token, refresh_token=session.refresh_token)


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest) -> TokenResponse:
    session = await supabase_service.sign_in_with_password(payload.email, payload.password)
    return TokenResponse(access_token=session.access_token, refresh_token=session.refresh_token)


@router.post("/refresh", response_model=TokenResponse)
async def refresh(payload: RefreshRequest) -> TokenResponse:
    session = await supabase_service.refresh_session(payload.refresh_token)
    return TokenResponse(access_token=session.access_token, refresh_token=session.refresh_token)


@router.post("/logout", status_code=204)
async def logout(authorization: str | None = Header(default=None)) -> None:
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        await supabase_service.sign_out(token)


@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)) -> User:
    return current_user
