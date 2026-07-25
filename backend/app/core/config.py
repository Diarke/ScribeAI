from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class ModelConfig(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


class Settings(ModelConfig):
    # Database (Supabase Postgres)
    database_url: str
    database_url_async: str

    # Supabase
    supabase_url: str
    supabase_service_role_key: str
    supabase_jwt_secret: str
    supabase_storage_bucket: str = "call-recordings"
    supabase_attachments_bucket: str = "attachments"

    # AI providers — swapping these (and adding the matching provider class)
    # is the only code-level change needed to point the app at a different
    # STT/LLM vendor; routers and services never import an SDK directly.
    stt_provider: str
    llm_provider: str

    # Groq
    groq_api_key: str
    groq_stt_model: str
    groq_llm_model: str

    # CRM
    amocrm_client_id: str
    amocrm_client_secret: str
    amocrm_redirect_uri: str = ""
    bitrix24_webhook_url: str

    # App
    frontend_origin: str
    secret_key: str
    environment: str


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
