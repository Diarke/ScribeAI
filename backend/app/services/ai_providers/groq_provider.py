import json

import httpx
from groq import AsyncGroq

from app.core.config import settings
from app.services.ai_providers.base import (
    LLMProvider,
    STTProvider,
    TranscriptResult,
    TranscriptSegment,
)

_client: AsyncGroq | None = None


def _get_client() -> AsyncGroq:
    global _client
    if _client is None:
        _client = AsyncGroq(api_key=settings.groq_api_key)
    return _client


class GroqSTTProvider(STTProvider):
    """Speech-to-text via Groq's hosted Whisper."""

    def __init__(self, model: str | None = None):
        self.model = model or settings.groq_stt_model

    async def transcribe(self, audio_url: str) -> TranscriptResult:
        async with httpx.AsyncClient(timeout=120) as http_client:
            response = await http_client.get(audio_url)
            response.raise_for_status()
            audio_bytes = response.content

        filename = audio_url.split("/")[-1].split("?")[0] or "audio.mp3"

        transcription = await _get_client().audio.transcriptions.create(
            file=(filename, audio_bytes),
            model=self.model,
            response_format="verbose_json",
            # No `language` param — auto-detect, so the ru/kk code-switch mix isn't forced
            # into a single language.
        )
        data = transcription.model_dump()

        segments = [
            TranscriptSegment(
                start=seg["start"], end=seg["end"], speaker=None, text=seg["text"].strip()
            )
            for seg in (data.get("segments") or [])
        ]
        return TranscriptResult(
            raw_text=(data.get("text") or "").strip(),
            segments=segments,
            language=data.get("language"),
        )


class GroqLLMProvider(LLMProvider):
    """Text/JSON completion via Groq's hosted Llama."""

    def __init__(self, model: str | None = None):
        self.model = model or settings.groq_llm_model

    @staticmethod
    def _build_messages(prompt: str, system: str | None) -> list[dict]:
        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})
        return messages

    async def complete(self, prompt: str, system: str | None = None) -> str:
        response = await _get_client().chat.completions.create(
            model=self.model,
            messages=self._build_messages(prompt, system),
            temperature=0.3,
        )
        return response.choices[0].message.content or ""

    async def complete_json(self, prompt: str, system: str | None = None) -> dict:
        response = await _get_client().chat.completions.create(
            model=self.model,
            messages=self._build_messages(prompt, system),
            temperature=0,
            response_format={"type": "json_object"},
        )
        content = response.choices[0].message.content or "{}"
        return json.loads(content)
