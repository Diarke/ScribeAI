from storage3.exceptions import StorageApiError
from supabase import AsyncClient, acreate_client
from supabase_auth.errors import AuthApiError
from supabase_auth.types import Session

from app.core.config import settings
from app.core.errors import AppError

_client: AsyncClient | None = None


async def get_supabase_admin() -> AsyncClient:
    """Lazily-initialized service-role client — full admin privileges, server-side only."""
    global _client
    if _client is None:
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


async def sign_out(access_token: str) -> None:
    client = await get_supabase_admin()
    try:
        await client.auth.admin.sign_out(access_token, scope="global")
    except AuthApiError:
        # Token already invalid/expired — logout is idempotent either way.
        pass


async def upload_call_recording(path: str, content: bytes, content_type: str | None) -> str:
    """Uploads audio bytes to the (private) call-recordings bucket and returns its storage path.

    The bucket is private, so no URL is generated here — callers must fetch a
    fresh signed URL via get_call_audio_url() whenever they actually need to
    read the file, rather than persisting a URL that will eventually expire.
    """
    client = await get_supabase_admin()
    bucket = client.storage.from_(settings.supabase_storage_bucket)
    try:
        await bucket.upload(
            path,
            content,
            file_options={"content-type": content_type or "application/octet-stream"},
        )
    except StorageApiError as exc:
        raise AppError(500, "upload_failed", f"Не удалось загрузить аудиофайл: {exc.message}") from exc
    return path


async def get_call_audio_url(path: str) -> str:
    """Generates a fresh signed URL for a call recording, valid for 1 hour."""
    client = await get_supabase_admin()
    bucket = client.storage.from_(settings.supabase_storage_bucket)
    try:
        signed = await bucket.create_signed_url(path, 60 * 60)
    except StorageApiError as exc:
        raise AppError(500, "signed_url_failed", f"Не удалось получить ссылку на аудиофайл: {exc.message}") from exc
    return signed["signedURL"]


async def delete_call_recording(path: str) -> None:
    client = await get_supabase_admin()
    bucket = client.storage.from_(settings.supabase_storage_bucket)
    try:
        await bucket.remove([path])
    except StorageApiError:
        # File already gone — deletion is idempotent either way.
        pass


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
