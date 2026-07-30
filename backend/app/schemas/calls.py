import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import CallStatus


class TranscriptSegmentOut(BaseModel):
    start: float
    end: float
    speaker: str | None = None
    text: str


class CallAnalysisOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    budget_min: int | None
    budget_max: int | None
    pain_points: list[str]
    objections: list[str]
    next_steps: list[str]
    version: int


class CallOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    client_id: uuid.UUID
    status: CallStatus
    call_date: date
    duration_seconds: int | None
    transcript_raw: str | None
    transcript_edited: str | None
    transcript_segments: list[TranscriptSegmentOut] | None
    error_message: str | None
    created_at: datetime
    analysis: CallAnalysisOut | None


class AudioUrlOut(BaseModel):
    audio_url: str


class CallStatusOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    status: CallStatus
    error_message: str | None


class CallUploadResponse(BaseModel):
    id: uuid.UUID
    status: CallStatus


class TranscriptUpdateRequest(BaseModel):
    transcript_edited: str = Field(min_length=1)


class AnalysisUpdateRequest(BaseModel):
    budget_min: int | None = None
    budget_max: int | None = None
    pain_points: list[str] | None = None
    objections: list[str] | None = None
    next_steps: list[str] | None = None
