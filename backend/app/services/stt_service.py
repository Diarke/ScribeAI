from app.services.ai_providers import get_stt_provider


async def transcribe_audio(audio_url: str) -> dict:
    """Transcribes a call recording.

    Returns {"segments": [{"start", "end", "speaker", "text"}, ...], "raw_text": str}.
    """
    provider = get_stt_provider()
    result = await provider.transcribe(audio_url)

    return {
        "segments": [segment.model_dump() for segment in result.segments],
        "raw_text": result.raw_text,
    }
