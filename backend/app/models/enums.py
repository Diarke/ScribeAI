import enum


class UserRole(str, enum.Enum):
    admin = "admin"
    manager = "manager"
    viewer = "viewer"


class TeamInviteStatus(str, enum.Enum):
    pending = "pending"
    accepted = "accepted"
    declined = "declined"


class CallStatus(str, enum.Enum):
    pending = "pending"
    processing = "processing"
    completed = "completed"
    error = "error"


class ChatRole(str, enum.Enum):
    user = "user"
    assistant = "assistant"


class AttachmentType(str, enum.Enum):
    image = "image"
    document = "document"


class CrmProvider(str, enum.Enum):
    amocrm = "amocrm"
    bitrix24 = "bitrix24"


class DocumentType(str, enum.Enum):
    proposal = "proposal"
    follow_up = "follow_up"


class SubscriptionPlan(str, enum.Enum):
    starter = "starter"
    professional = "professional"
    enterprise = "enterprise"


class BillingPeriod(str, enum.Enum):
    monthly = "monthly"
    yearly = "yearly"


class SubscriptionStatus(str, enum.Enum):
    active = "active"
    cancelled = "cancelled"


class PaymentStatus(str, enum.Enum):
    success = "success"
    failed = "failed"
    pending = "pending"
