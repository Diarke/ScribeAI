"""Import every model so they register on Base.metadata for Alembic autogenerate."""

from app.core.database import Base
from app.models.call import Call
from app.models.call_analysis import CallAnalysis
from app.models.chat_message import ChatMessage
from app.models.client import Client
from app.models.crm_connection import CrmConnection
from app.models.document import Document
from app.models.note import Note
from app.models.payment import Payment
from app.models.subscription import Subscription
from app.models.team import Team
from app.models.team_invite import TeamInvite
from app.models.user import User

__all__ = [
    "Base",
    "Call",
    "CallAnalysis",
    "ChatMessage",
    "Client",
    "CrmConnection",
    "Document",
    "Note",
    "Payment",
    "Subscription",
    "Team",
    "TeamInvite",
    "User",
]
