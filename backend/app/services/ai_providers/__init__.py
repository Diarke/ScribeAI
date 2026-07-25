from functools import lru_cache

from app.core.config import settings
from app.core.errors import AppError
from app.services.ai_providers.base import LLMProvider, STTProvider
from app.services.ai_providers.groq_provider import GroqLLMProvider, GroqSTTProvider

_STT_PROVIDERS: dict[str, type[STTProvider]] = {
    "groq": GroqSTTProvider,
}

_LLM_PROVIDERS: dict[str, type[LLMProvider]] = {
    "groq": GroqLLMProvider,
}


@lru_cache
def get_stt_provider() -> STTProvider:
    """Returns the STT provider selected by the STT_PROVIDER env var.

    Business logic should call this instead of importing a provider SDK directly —
    swapping vendors is then a config-only change.
    """
    provider_cls = _STT_PROVIDERS.get(settings.stt_provider)
    if provider_cls is None:
        raise AppError(
            500, "unknown_stt_provider", f"Неизвестный STT_PROVIDER: {settings.stt_provider!r}"
        )
    return provider_cls()


@lru_cache
def get_llm_provider() -> LLMProvider:
    """Returns the LLM provider selected by the LLM_PROVIDER env var.

    Business logic should call this instead of importing a provider SDK directly —
    swapping vendors is then a config-only change.
    """
    provider_cls = _LLM_PROVIDERS.get(settings.llm_provider)
    if provider_cls is None:
        raise AppError(
            500, "unknown_llm_provider", f"Неизвестный LLM_PROVIDER: {settings.llm_provider!r}"
        )
    return provider_cls()
