import jwt
from jwt import PyJWKClient

from app.core.config import settings
from app.core.errors import AppError

AUDIENCE = "authenticated"

_jwks_client: PyJWKClient | None = None


def _get_jwks_client() -> PyJWKClient:
    """Lazily-initialized, self-caching client for Supabase's rotating public signing keys."""
    global _jwks_client
    if _jwks_client is None:
        jwks_url = f"{settings.supabase_url}/auth/v1/.well-known/jwks.json"
        _jwks_client = PyJWKClient(jwks_url, cache_keys=True)
    return _jwks_client


def decode_access_token(token: str) -> dict:
    """Verifies a Supabase Auth access token.

    Supabase issues either legacy HS256 tokens (signed with the shared
    project JWT secret) or, for projects on the newer signing-keys system,
    asymmetric (ES256/RS256) tokens verified against the project's JWKS —
    support both since either can be in play depending on project vintage.
    """
    try:
        header = jwt.get_unverified_header(token)
    except jwt.InvalidTokenError as exc:
        raise AppError(401, "invalid_token", "Недействительный токен") from exc

    try:
        if header.get("alg") == "HS256":
            payload = jwt.decode(
                token, settings.supabase_jwt_secret, algorithms=["HS256"], audience=AUDIENCE
            )
        else:
            signing_key = _get_jwks_client().get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token, signing_key.key, algorithms=[header.get("alg", "ES256")], audience=AUDIENCE
            )
    except jwt.ExpiredSignatureError as exc:
        raise AppError(401, "token_expired", "Срок действия токена истёк") from exc
    except jwt.InvalidTokenError as exc:
        raise AppError(401, "invalid_token", "Недействительный токен") from exc

    return payload


def create_oauth_state(user_id: str) -> str:
    """Signs a short-lived state token binding an OAuth redirect back to the initiating user."""
    return jwt.encode({"user_id": user_id}, settings.secret_key, algorithm="HS256")


def decode_oauth_state(state: str) -> str:
    try:
        payload = jwt.decode(state, settings.secret_key, algorithms=["HS256"])
    except jwt.InvalidTokenError as exc:
        raise AppError(400, "invalid_state", "Недействительный state-параметр OAuth") from exc
    return payload["user_id"]
