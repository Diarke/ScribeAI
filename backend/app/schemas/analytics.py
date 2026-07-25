from datetime import date

from pydantic import BaseModel

from app.models.enums import CallStatus


class OverviewOut(BaseModel):
    total_calls: int
    avg_budget: float | None
    active_clients: int
    conversion_rate: float


class CallsTimelinePoint(BaseModel):
    date: date
    count: int


class TopObjection(BaseModel):
    objection: str
    count: int


class StatusDistributionEntry(BaseModel):
    status: CallStatus
    count: int
