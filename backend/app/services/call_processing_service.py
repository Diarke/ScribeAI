import logging
import uuid

from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models.call import Call
from app.models.call_analysis import CallAnalysis
from app.models.client import Client
from app.models.enums import CallStatus
from app.models.subscription import Subscription
from app.services import llm_service, stt_service, supabase_service

logger = logging.getLogger(__name__)


async def process_call(call_id: uuid.UUID) -> None:
    """Runs the full call-processing flow: transcribe -> clean -> analyze -> persist.

    Intended to be scheduled via FastAPI BackgroundTasks, so it opens its own DB
    session (the request-scoped session is already closed by the time this runs)
    and never re-raises — any failure is recorded on the Call row instead, since
    there is no request cycle left to observe an exception here.
    """
    async with AsyncSessionLocal() as db:
        call = await db.scalar(select(Call).where(Call.id == call_id))
        if call is None:
            logger.error("process_call: call %s not found", call_id)
            return

        call.status = CallStatus.processing
        call.error_message = None
        await db.commit()

        try:
            audio_url = await supabase_service.get_call_audio_url(call.audio_path)
            stt_result = await stt_service.transcribe_audio(audio_url)
            raw_text = stt_result["raw_text"]

            cleaned_text = await llm_service.clean_transcript(raw_text)
            analysis_data = await llm_service.extract_analysis(cleaned_text)

            call.transcript_raw = raw_text
            call.transcript_edited = cleaned_text
            call.transcript_segments = stt_result["segments"]

            existing_analysis = await db.scalar(
                select(CallAnalysis).where(CallAnalysis.call_id == call.id)
            )
            if existing_analysis is not None:
                existing_analysis.budget_min = analysis_data.get("budget_min")
                existing_analysis.budget_max = analysis_data.get("budget_max")
                existing_analysis.pain_points = analysis_data.get("pain_points", [])
                existing_analysis.objections = analysis_data.get("objections", [])
                existing_analysis.next_steps = analysis_data.get("next_steps", [])
                existing_analysis.version += 1
            else:
                db.add(
                    CallAnalysis(
                        call_id=call.id,
                        budget_min=analysis_data.get("budget_min"),
                        budget_max=analysis_data.get("budget_max"),
                        pain_points=analysis_data.get("pain_points", []),
                        objections=analysis_data.get("objections", []),
                        next_steps=analysis_data.get("next_steps", []),
                    )
                )

            call.status = CallStatus.completed

            if call.duration_seconds:
                subscription = await db.scalar(
                    select(Subscription)
                    .join(Client, Client.user_id == Subscription.user_id)
                    .where(Client.id == call.client_id)
                )
                if subscription is not None:
                    subscription.hours_used += call.duration_seconds / 3600

            await db.commit()

        except Exception as exc:
            logger.exception("process_call failed for call %s", call_id)
            await db.rollback()
            call.status = CallStatus.error
            call.error_message = str(exc)
            await db.commit()


async def reanalyze_call(call_id: uuid.UUID) -> None:
    """Re-runs analysis extraction against the (manually edited) transcript.

    Unlike process_call, this skips transcription — it's triggered by a manager
    editing Call.transcript_edited, so the STT step is neither needed nor wanted.
    """
    async with AsyncSessionLocal() as db:
        call = await db.scalar(select(Call).where(Call.id == call_id))
        if call is None or not call.transcript_edited:
            logger.error("reanalyze_call: call %s not found or has no transcript", call_id)
            return

        call.status = CallStatus.processing
        call.error_message = None
        await db.commit()

        try:
            analysis_data = await llm_service.extract_analysis(call.transcript_edited)

            existing_analysis = await db.scalar(
                select(CallAnalysis).where(CallAnalysis.call_id == call.id)
            )
            if existing_analysis is not None:
                existing_analysis.budget_min = analysis_data.get("budget_min")
                existing_analysis.budget_max = analysis_data.get("budget_max")
                existing_analysis.pain_points = analysis_data.get("pain_points", [])
                existing_analysis.objections = analysis_data.get("objections", [])
                existing_analysis.next_steps = analysis_data.get("next_steps", [])
                existing_analysis.version += 1
            else:
                db.add(
                    CallAnalysis(
                        call_id=call.id,
                        budget_min=analysis_data.get("budget_min"),
                        budget_max=analysis_data.get("budget_max"),
                        pain_points=analysis_data.get("pain_points", []),
                        objections=analysis_data.get("objections", []),
                        next_steps=analysis_data.get("next_steps", []),
                    )
                )

            call.status = CallStatus.completed
            await db.commit()

        except Exception as exc:
            logger.exception("reanalyze_call failed for call %s", call_id)
            await db.rollback()
            call.status = CallStatus.error
            call.error_message = str(exc)
            await db.commit()
