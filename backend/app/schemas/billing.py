import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.enums import BillingPeriod, PaymentStatus, SubscriptionPlan, SubscriptionStatus


class SubscriptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    plan: SubscriptionPlan
    billing_period: BillingPeriod
    hours_used: float
    hours_limit: float
    status: SubscriptionStatus
    current_period_end: datetime


class ChangePlanRequest(BaseModel):
    plan: SubscriptionPlan
    billing_period: BillingPeriod


class PaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    amount: int
    status: PaymentStatus
    paid_at: datetime | None
