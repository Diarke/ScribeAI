from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.call import Call
from app.models.call_analysis import CallAnalysis
from app.models.client import Client
from app.models.enums import CallStatus
from app.models.user import User
from app.schemas.analytics import (
    CallsTimelinePoint,
    OverviewOut,
    StatusDistributionEntry,
    TopObjection,
)

router = APIRouter(prefix="/analytics", tags=["analytics"])

Period = Literal["7d", "30d", "90d"]
PERIOD_DAYS = {"7d": 7, "30d": 30, "90d": 90}


def _period_start(period: Period) -> datetime:
    return datetime.now(timezone.utc) - timedelta(days=PERIOD_DAYS[period])


@router.get("/overview", response_model=OverviewOut)
async def overview(
    period: Period = Query(default="30d"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> OverviewOut:
    since = _period_start(period)

    base_query = (
        select(Call)
        .join(Client, Call.client_id == Client.id)
        .where(Client.user_id == current_user.id, Call.created_at >= since)
    )

    total_calls = await db.scalar(
        select(func.count()).select_from(base_query.subquery())
    )

    avg_budget = await db.scalar(
        select(func.avg((CallAnalysis.budget_min + CallAnalysis.budget_max) / 2.0))
        .join(Call, CallAnalysis.call_id == Call.id)
        .join(Client, Call.client_id == Client.id)
        .where(
            Client.user_id == current_user.id,
            Call.created_at >= since,
            CallAnalysis.budget_min.is_not(None),
            CallAnalysis.budget_max.is_not(None),
        )
    )

    active_clients = await db.scalar(
        select(func.count(func.distinct(Call.client_id)))
        .join(Client, Call.client_id == Client.id)
        .where(Client.user_id == current_user.id, Call.created_at >= since)
    )

    completed_calls = await db.scalar(
        select(func.count())
        .select_from(Call)
        .join(Client, Call.client_id == Client.id)
        .where(
            Client.user_id == current_user.id,
            Call.created_at >= since,
            Call.status == CallStatus.completed,
        )
    )

    conversion_rate = (completed_calls / total_calls * 100) if total_calls else 0.0

    return OverviewOut(
        total_calls=total_calls or 0,
        avg_budget=float(avg_budget) if avg_budget is not None else None,
        active_clients=active_clients or 0,
        conversion_rate=round(conversion_rate, 2),
    )


@router.get("/calls-timeline", response_model=list[CallsTimelinePoint])
async def calls_timeline(
    period: Period = Query(default="30d"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[CallsTimelinePoint]:
    since = _period_start(period)

    result = await db.execute(
        select(Call.call_date, func.count())
        .join(Client, Call.client_id == Client.id)
        .where(Client.user_id == current_user.id, Call.created_at >= since)
        .group_by(Call.call_date)
        .order_by(Call.call_date.asc())
    )
    return [CallsTimelinePoint(date=row[0], count=row[1]) for row in result.all()]


@router.get("/top-objections", response_model=list[TopObjection])
async def top_objections(
    period: Period = Query(default="30d"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[TopObjection]:
    since = _period_start(period)

    result = await db.execute(
        select(CallAnalysis.objections)
        .join(Call, CallAnalysis.call_id == Call.id)
        .join(Client, Call.client_id == Client.id)
        .where(
            Client.user_id == current_user.id,
            Call.created_at >= since,
            CallAnalysis.objections.is_not(None),
        )
    )

    counter: Counter[str] = Counter()
    for (objections,) in result.all():
        counter.update(objections or [])

    return [
        TopObjection(objection=objection, count=count)
        for objection, count in counter.most_common(5)
    ]


@router.get("/status-distribution", response_model=list[StatusDistributionEntry])
async def status_distribution(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[StatusDistributionEntry]:
    result = await db.execute(
        select(Call.status, func.count())
        .join(Client, Call.client_id == Client.id)
        .where(Client.user_id == current_user.id)
        .group_by(Call.status)
    )
    return [StatusDistributionEntry(status=row[0], count=row[1]) for row in result.all()]
