from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.errors import AppError
from app.models.enums import PaymentStatus, SubscriptionPlan, SubscriptionStatus
from app.models.payment import Payment
from app.models.subscription import Subscription
from app.models.user import User
from app.schemas.billing import ChangePlanRequest, PaymentOut, SubscriptionOut

router = APIRouter(prefix="/billing", tags=["billing"])

PLAN_HOURS_LIMIT = {
    SubscriptionPlan.starter: 50,
    SubscriptionPlan.professional: 300,
}

PLAN_PRICE_TENGE = {
    SubscriptionPlan.starter: 25000,
    SubscriptionPlan.professional: 75000,
}


@router.get("/subscription", response_model=SubscriptionOut)
async def get_subscription(current_user: User = Depends(get_current_user)) -> Subscription:
    if current_user.subscription is None:
        raise AppError(404, "no_subscription", "Подписка не найдена")
    return current_user.subscription


@router.post("/change-plan", response_model=SubscriptionOut)
async def change_plan(
    payload: ChangePlanRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Subscription:
    if payload.plan == SubscriptionPlan.enterprise:
        raise AppError(
            400,
            "enterprise_requires_contact",
            "Тариф Enterprise подключается через отдел продаж — свяжитесь с нами",
        )

    subscription = current_user.subscription
    if subscription is None:
        raise AppError(404, "no_subscription", "Подписка не найдена")

    subscription.plan = payload.plan
    subscription.billing_period = payload.billing_period
    subscription.hours_limit = PLAN_HOURS_LIMIT[payload.plan]
    subscription.status = SubscriptionStatus.active
    period_days = 365 if payload.billing_period.value == "yearly" else 30
    subscription.current_period_end = datetime.now(timezone.utc) + timedelta(days=period_days)

    amount = PLAN_PRICE_TENGE[payload.plan] * (12 if payload.billing_period.value == "yearly" else 1)
    db.add(
        Payment(
            user_id=current_user.id,
            amount=amount,
            status=PaymentStatus.success,
            paid_at=datetime.now(timezone.utc),
        )
    )

    await db.commit()
    await db.refresh(subscription)
    return subscription


@router.post("/cancel", response_model=SubscriptionOut)
async def cancel_subscription(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Subscription:
    subscription = current_user.subscription
    if subscription is None:
        raise AppError(404, "no_subscription", "Подписка не найдена")

    subscription.status = SubscriptionStatus.cancelled
    await db.commit()
    await db.refresh(subscription)
    return subscription


@router.get("/payments", response_model=list[PaymentOut])
async def list_payments(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Payment]:
    result = await db.execute(
        select(Payment)
        .where(Payment.user_id == current_user.id)
        .order_by(Payment.paid_at.desc().nullslast())
    )
    return list(result.scalars().all())
