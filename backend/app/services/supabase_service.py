import asyncio
import logging
import time

import jwt
from storage3.exceptions import StorageApiError
from supabase import AsyncClient, acreate_client
from supabase_auth.errors import AuthApiError
from supabase_auth.types import Session

from app.core.config import settings
from app.core.errors import AppError

logger = logging.getLogger(__name__)

_client: AsyncClient | None = None

# In-memory cache of signed URLs, keyed by storage path: {path: (url, created_at)}.
# The signed URL itself is valid for 1 hour server-side, but we stop reusing our
# cached copy after 30 minutes so a link never gets close to actually expiring
# while still in a client's hands.
_SIGNED_URL_CACHE: dict[str, tuple[str, float]] = {}
_SIGNED_URL_CACHE_TTL_SECONDS = 30 * 60
_SIGNED_URL_EXPIRES_IN_SECONDS = 60 * 60


def _assert_service_role_key(key: str) -> None:
    """Fails loudly at startup if SUPABASE_SERVICE_ROLE_KEY isn't actually a
    service_role JWT — e.g. the anon/publishable key or a user access token
    got pasted in by mistake. Without this, the failure mode is a Storage RLS
    error deep in a traceback with no indication the wrong key is in play.
    """
    try:
        payload = jwt.decode(key, options={"verify_signature": False})
    except jwt.InvalidTokenError as exc:
        raise RuntimeError(
            "SUPABASE_SERVICE_ROLE_KEY does not decode as a JWT — check the value in .env / Render"
        ) from exc

    role = payload.get("role")
    logger.info("Supabase admin client key check: role=%s ref=%s", role, payload.get("ref"))

    if role != "service_role":
        raise RuntimeError(
            f"SUPABASE_SERVICE_ROLE_KEY has role={role!r}, expected 'service_role'. "
            "This is likely the anon/publishable key or a user JWT — Storage/Admin "
            "calls will fail with RLS errors until the correct service_role key is set."
        )


async def get_supabase_admin() -> AsyncClient:
    """Lazily-initialized service-role client — full admin privileges, server-side only.

    Must be constructed ONLY from settings.supabase_service_role_key. Never pass a
    request's Authorization header, a decoded user JWT, or anything derived from
    get_current_user()/current_user here — that would silently downgrade every
    call made through this client to the "authenticated" role and break RLS-gated
    operations like Storage uploads.
    """
    global _client
    if _client is None:
        _assert_service_role_key(settings.supabase_service_role_key)
        _client = await acreate_client(settings.supabase_url, settings.supabase_service_role_key)
    return _client


async def register_auth_user(email: str, password: str) -> str:
    """Creates a pre-confirmed Supabase Auth user and returns its id."""
    client = await get_supabase_admin()
    try:
        response = await client.auth.admin.create_user(
            {"email": email, "password": password, "email_confirm": True}
        )
    except AuthApiError as exc:
        raise AppError(400, "registration_failed", exc.message) from exc
    return response.user.id


async def delete_auth_user(auth_user_id: str) -> None:
    """Compensating action if we fail to persist the app-level User row after auth signup."""
    client = await get_supabase_admin()
    try:
        await client.auth.admin.delete_user(auth_user_id)
    except AuthApiError:
        pass


async def sign_in_with_password(email: str, password: str) -> Session:
    client = await get_supabase_admin()
    try:
        response = await client.auth.sign_in_with_password({"email": email, "password": password})
    except AuthApiError as exc:
        raise AppError(401, "invalid_credentials", "Неверный email или пароль") from exc
    return response.session


async def refresh_session(refresh_token: str) -> Session:
    client = await get_supabase_admin()
    try:
        response = await client.auth.refresh_session(refresh_token)
    except AuthApiError as exc:
        raise AppError(401, "invalid_refresh_token", "Сессия истекла, войдите снова") from exc
    return response.session


async def sign_out(access_token: str) -> None:
    client = await get_supabase_admin()
    try:
        await client.auth.admin.sign_out(access_token, scope="global")
    except AuthApiError:
        # Token already invalid/expired — logout is idempotent either way.
        pass


_UPLOAD_RETRY_DELAYS_SECONDS = (0.5, 1.5)


async def upload_call_recording(path: str, content: bytes, content_type: str | None) -> str:
    """Uploads audio bytes to the (private) call-recordings bucket and returns its storage path.

    The bucket is private, so no URL is generated here — callers must fetch a
    fresh signed URL via get_call_audio_url() whenever they actually need to
    read the file, rather than persisting a URL that will eventually expire.

    Retries a couple of times on RLS-policy-violation errors: these have been
    observed as a transient Supabase-side issue (PostgREST/Storage schema
    cache momentarily out of sync right after a fresh deploy/policy change)
    even though the correct service_role key and policies are in place — a
    genuine misconfiguration fails every attempt, so retrying costs nothing.
    """
    client = await get_supabase_admin()
    bucket = client.storage.from_(settings.supabase_storage_bucket)

    last_exc: StorageApiError | None = None
    attempts = len(_UPLOAD_RETRY_DELAYS_SECONDS) + 1
    for attempt in range(attempts):
        try:
            await bucket.upload(
                path,
                content,
                file_options={"content-type": content_type or "application/octet-stream"},
            )
            return path
        except StorageApiError as exc:
            last_exc = exc
            is_rls_error = "row-level security" in exc.message.lower()
            logger.warning(
                "upload_call_recording failed for %s (attempt %d/%d, rls=%s): %s",
                path,
                attempt + 1,
                attempts,
                is_rls_error,
                exc,
            )
            if not is_rls_error:
                break
            if attempt < len(_UPLOAD_RETRY_DELAYS_SECONDS):
                await asyncio.sleep(_UPLOAD_RETRY_DELAYS_SECONDS[attempt])

    raise AppError(500, "upload_failed", f"Не удалось загрузить аудиофайл: {last_exc.message}") from last_exc


# Confirmed via direct testing (raw httpx call to the Storage REST API,
# bypassing storage3 entirely, plus re-running storage3's list()/
# create_signed_url() straight after) that neither storage3 nor our own code
# is at fault: paths that 404'd repeatedly in production logs signed
# successfully minutes later through every code path, with no changes
# deployed in between. This is a transient inconsistency on Supabase's
# Storage backend (their metadata DB and the service serving list()/sign()
# briefly disagreeing) — not something a library version or code rewrite can
# fix, and observed outage windows have run from seconds up to several
# minutes, so no fixed retry budget inside a single call can reliably outlast
# it. Blocking one HTTP request for minutes isn't viable, so this function
# now fails fast (one quick retry only) and callers are expected to poll
# get_call_audio_url_status() repeatedly instead of awaiting a single long
# call — see GET /calls/{id}/audio-url.
_NOT_FOUND_RETRY_DELAYS_SECONDS = (0.5,)


async def get_call_audio_url(path: str) -> str:
    """Returns a signed URL for a call recording, reusing a cached one if it's
    still fresh (under 30 minutes old) instead of hitting Supabase Storage on
    every single card view.

    Raises AppError(503, "audio_not_ready", ...) on "Object not found" after
    one quick retry — this is a transient Supabase Storage-side inconsistency
    (see the module comment above), not a permanent failure, so callers
    should treat 503 here as "try again shortly," not as a hard error.
    """
    cached = _SIGNED_URL_CACHE.get(path)
    if cached is not None:
        url, created_at = cached
        if time.monotonic() - created_at < _SIGNED_URL_CACHE_TTL_SECONDS:
            return url

    client = await get_supabase_admin()
    bucket = client.storage.from_(settings.supabase_storage_bucket)

    last_exc: StorageApiError | None = None
    signed = None
    is_not_found = False
    attempts = len(_NOT_FOUND_RETRY_DELAYS_SECONDS) + 1
    for attempt in range(attempts):
        try:
            signed = await bucket.create_signed_url(path, _SIGNED_URL_EXPIRES_IN_SECONDS)
            break
        except StorageApiError as exc:
            last_exc = exc
            is_not_found = "not found" in exc.message.lower()
            logger.warning(
                "create_signed_url failed for %s (attempt %d/%d, not_found=%s): %s",
                path,
                attempt + 1,
                attempts,
                is_not_found,
                exc,
            )
            if not is_not_found:
                break
            if attempt < len(_NOT_FOUND_RETRY_DELAYS_SECONDS):
                await asyncio.sleep(_NOT_FOUND_RETRY_DELAYS_SECONDS[attempt])

    if signed is None:
        if is_not_found:
            raise AppError(
                503,
                "audio_not_ready",
                "Аудиофайл временно недоступен, повторите запрос через несколько секунд",
            ) from last_exc
        raise AppError(
            500, "signed_url_failed", f"Не удалось получить ссылку на аудиофайл: {last_exc.message}"
        ) from last_exc

    url = signed["signedURL"]
    _SIGNED_URL_CACHE[path] = (url, time.monotonic())
    return url


async def delete_call_recording(path: str) -> None:
    client = await get_supabase_admin()
    bucket = client.storage.from_(settings.supabase_storage_bucket)
    try:
        await bucket.remove([path])
    except StorageApiError:
        # File already gone — deletion is idempotent either way.
        pass
    _SIGNED_URL_CACHE.pop(path, None)


async def upload_attachment(path: str, content: bytes, content_type: str | None) -> str:
    """Uploads a chat/note attachment to the attachments bucket and returns its public URL."""
    client = await get_supabase_admin()
    bucket = client.storage.from_(settings.supabase_attachments_bucket)
    try:
        await bucket.upload(
            path,
            content,
            file_options={"content-type": content_type or "application/octet-stream"},
        )
    except StorageApiError as exc:
        raise AppError(500, "upload_failed", f"Не удалось загрузить файл: {exc.message}") from exc
    return bucket.get_public_url(path)
