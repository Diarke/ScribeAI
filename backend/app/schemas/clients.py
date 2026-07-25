import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import CallStatus


class ClientCreateRequest(BaseModel):
    company_name: str = Field(min_length=1)
    contact_name: str = Field(min_length=1)
    contact_position: str | None = None
    phone: str | None = None
    email: str | None = None


class ClientOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    company_name: str
    contact_name: str
    contact_position: str | None
    phone: str | None
    email: str | None
    is_favorite: bool
    created_at: datetime
    updated_at: datetime


class ClientCallSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    status: CallStatus
    call_date: date
    duration_seconds: int | None
    created_at: datetime


class LatestAnalysisOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    call_id: uuid.UUID
    budget_min: int | None
    budget_max: int | None
    pain_points: list[str]
    objections: list[str]
    next_steps: list[str]
    version: int


class ClientDetailOut(ClientOut):
    calls: list[ClientCallSummaryOut]
    latest_analysis: LatestAnalysisOut | None
