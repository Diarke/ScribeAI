import httpx

from app.core.config import settings
from app.core.errors import AppError
from app.models.client import Client
from app.models.crm_connection import CrmConnection


def get_amocrm_auth_url(state: str) -> str:
    return (
        "https://www.amocrm.ru/oauth?"
        f"client_id={settings.amocrm_client_id}&"
        f"state={state}&"
        "mode=post_message"
    )


async def exchange_amocrm_code(code: str, referer_domain: str) -> dict:
    """Exchanges an OAuth authorization code for access/refresh tokens."""
    url = f"https://{referer_domain}/oauth2/access_token"
    payload = {
        "client_id": settings.amocrm_client_id,
        "client_secret": settings.amocrm_client_secret,
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": settings.amocrm_redirect_uri,
    }
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.post(url, json=payload)
    except httpx.RequestError as exc:
        raise AppError(502, "amocrm_unreachable", "Не удалось связаться с amoCRM. Попробуйте позже") from exc

    if response.status_code != 200:
        raise AppError(400, "amocrm_auth_failed", "Не удалось авторизоваться в amoCRM")
    return response.json()


async def send_to_amocrm(connection: CrmConnection, client: Client, analysis: dict) -> None:
    base_url = f"https://{connection.domain}"
    headers = {"Authorization": f"Bearer {connection.access_token}"}

    contact_payload = [
        {
            "name": client.contact_name,
            "custom_fields_values": (
                [{"field_code": "PHONE", "values": [{"value": client.phone}]}] if client.phone else None
            ),
        }
    ]

    try:
        async with httpx.AsyncClient(timeout=30) as http_client:
            contact_response = await http_client.post(
                f"{base_url}/api/v4/contacts", json=contact_payload, headers=headers
            )
            if contact_response.status_code not in (200, 201):
                raise AppError(502, "amocrm_error", "Не удалось создать контакт в amoCRM")

            contact_id = contact_response.json()["_embedded"]["contacts"][0]["id"]

            lead_payload = [
                {
                    "name": f"Сделка: {client.company_name}",
                    "price": analysis.get("budget_max") or analysis.get("budget_min") or 0,
                    "_embedded": {"contacts": [{"id": contact_id}]},
                }
            ]
            lead_response = await http_client.post(
                f"{base_url}/api/v4/leads", json=lead_payload, headers=headers
            )
            if lead_response.status_code not in (200, 201):
                raise AppError(502, "amocrm_error", "Не удалось создать сделку в amoCRM")
    except httpx.RequestError as exc:
        raise AppError(502, "amocrm_unreachable", "Не удалось связаться с amoCRM. Попробуйте позже") from exc


async def send_to_bitrix24(connection: CrmConnection, client: Client, analysis: dict) -> None:
    webhook_url = connection.webhook_url
    if not webhook_url:
        raise AppError(400, "bitrix24_not_configured", "Webhook URL Bitrix24 не настроен")

    try:
        async with httpx.AsyncClient(timeout=30) as http_client:
            contact_response = await http_client.post(
                f"{webhook_url.rstrip('/')}/crm.contact.add",
                json={
                    "fields": {
                        "NAME": client.contact_name,
                        "COMPANY_TITLE": client.company_name,
                        "PHONE": [{"VALUE": client.phone, "VALUE_TYPE": "WORK"}] if client.phone else None,
                    }
                },
            )
            if contact_response.status_code != 200 or "result" not in contact_response.json():
                raise AppError(502, "bitrix24_error", "Не удалось создать контакт в Bitrix24")

            contact_id = contact_response.json()["result"]

            deal_response = await http_client.post(
                f"{webhook_url.rstrip('/')}/crm.deal.add",
                json={
                    "fields": {
                        "TITLE": f"Сделка: {client.company_name}",
                        "CONTACT_ID": contact_id,
                        "OPPORTUNITY": analysis.get("budget_max") or analysis.get("budget_min") or 0,
                    }
                },
            )
            if deal_response.status_code != 200 or "result" not in deal_response.json():
                raise AppError(502, "bitrix24_error", "Не удалось создать сделку в Bitrix24")
    except httpx.RequestError as exc:
        raise AppError(502, "bitrix24_unreachable", "Не удалось связаться с Bitrix24. Попробуйте позже") from exc
