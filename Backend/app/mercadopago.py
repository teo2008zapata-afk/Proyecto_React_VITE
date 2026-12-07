import hashlib
import hmac
import json
import re
import uuid
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from app.errors import APIError

API_BASE_URL = "https://api.mercadopago.com"


def create_preference(
    payload: dict,
    access_token: str,
    idempotency_key: str,
    environment: str,
) -> str:
    request = Request(
        f"{API_BASE_URL}/checkout/preferences",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Accept": "application/json",
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
            "X-Idempotency-Key": idempotency_key,
        },
        method="POST",
    )
    response = _request_json(request, "crear la preferencia de pago")
    checkout_url_key = (
        "sandbox_init_point" if environment == "sandbox" else "init_point"
    )
    checkout_url = response.get(checkout_url_key)
    if not isinstance(checkout_url, str) or not checkout_url.startswith("https://"):
        raise APIError(
            502,
            "Mercado Pago no devolvió una URL de pago válida.",
        )
    return checkout_url


def fetch_payment(payment_id: str, access_token: str) -> dict:
    request = Request(
        f"{API_BASE_URL}/v1/payments/{quote(payment_id, safe='')}",
        headers={
            "Accept": "application/json",
            "Authorization": f"Bearer {access_token}",
        },
    )
    response = _request_json(request, "consultar el pago")
    if not isinstance(response, dict):
        raise APIError(502, "Mercado Pago respondió con un pago no válido.")
    return response


def verify_webhook_signature(
    payment_id: str,
    request_id: str | None,
    signature_header: str | None,
    webhook_secret: str,
) -> bool:
    if (
        not payment_id
        or not request_id
        or not signature_header
        or len(payment_id) > 128
        or len(request_id) > 128
    ):
        return False

    signature_fields = {}
    for field in signature_header.split(","):
        key, separator, value = field.strip().partition("=")
        if separator and key in {"ts", "v1"} and value:
            signature_fields[key] = value

    timestamp = signature_fields.get("ts")
    supplied_signature = signature_fields.get("v1")
    if (
        not isinstance(timestamp, str)
        or not re.fullmatch(r"\d{1,15}", timestamp)
        or not isinstance(supplied_signature, str)
        or not re.fullmatch(r"[a-fA-F0-9]{64}", supplied_signature)
    ):
        return False

    normalized_payment_id = payment_id
    try:
        normalized_payment_id = str(uuid.UUID(payment_id)).lower()
    except ValueError:
        pass

    manifest = (
        f"id:{normalized_payment_id};request-id:{request_id};ts:{timestamp};"
    )
    expected_signature = hmac.new(
        webhook_secret.encode("utf-8"),
        manifest.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(
        expected_signature.lower(),
        supplied_signature.lower(),
    )


def _request_json(request: Request, action: str) -> dict:
    try:
        with urlopen(request, timeout=10) as response:
            payload = json.loads(response.read())
    except HTTPError as error:
        raise APIError(
            502,
            f"Mercado Pago no pudo {action} (HTTP {error.code}).",
        ) from error
    except URLError as error:
        raise APIError(
            502,
            "No fue posible conectar con Mercado Pago.",
        ) from error
    except json.JSONDecodeError as error:
        raise APIError(
            502,
            "Mercado Pago respondió con datos JSON no válidos.",
        ) from error

    if not isinstance(payload, dict):
        raise APIError(502, "Mercado Pago respondió con datos no válidos.")
    return payload
