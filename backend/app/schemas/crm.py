import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import CrmProvider


class CrmConnectionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    provider: CrmProvider
    domain: str
    connected_at: datetime
    expires_at: datetime | None


class CrmStatusOut(BaseModel):
    connections: list[CrmConnectionOut]


class AmocrmConnectResponse(BaseModel):
    auth_url: str


class Bitrix24ConnectRequest(BaseModel):
    webhook_url: str = Field(min_length=1)
    domain: str = Field(min_length=1)


class SendToCrmResponse(BaseModel):
    status: str
    provider: CrmProvider
