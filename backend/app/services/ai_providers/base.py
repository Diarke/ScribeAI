from abc import ABC, abstractmethod

from pydantic import BaseModel


class TranscriptSegment(BaseModel):
    start: float
    end: float
    speaker: str | None = None
    text: str


class TranscriptResult(BaseModel):
    raw_text: str
    segments: list[TranscriptSegment]
    language: str | None = None


class STTProvider(ABC):
    """Speech-to-text provider interface. Business logic must depend only on this."""

    @abstractmethod
    async def transcribe(self, audio_url: str) -> TranscriptResult:
        """Transcribes the audio at audio_url and returns text + timestamped segments."""
        raise NotImplementedError


class LLMProvider(ABC):
    """Chat/completion LLM provider interface. Business logic must depend only on this."""

    @abstractmethod
    async def complete(self, prompt: str, system: str | None = None) -> str:
        """Returns a free-form text completion."""
        raise NotImplementedError

    @abstractmethod
    async def complete_json(self, prompt: str, system: str | None = None) -> dict:
        """Returns a completion parsed as a JSON object."""
        raise NotImplementedError
