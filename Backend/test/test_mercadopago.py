import hashlib
import hmac
import json

import pytest

from app.api.payments import _validate_mercadopago_payment
from app.errors import APIError
from app.mercadopago import create_preference, verify_webhook_signature


def signed_webhook(payment_id, request_id, secret, timestamp="1700000000"):
    manifest = f"id:{payment_id};request-id:{request_id};ts:{timestamp};"
    signature = hmac.new(
        secret.encode("utf-8"),
        manifest.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return f"ts={timestamp},v1={signature}"


def test_sandbox_checkout_uses_only_the_sandbox_url(monkeypatch):
    class FakeResponse:
        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return None

        def read(self):
            return json.dumps(
                {
                    "init_point": "https://www.mercadopago.com.co/live",
                    "sandbox_init_point": "https://sandbox.mercadopago.com/test",
                }
            ).encode("utf-8")

    requests = []

    def fake_urlopen(request, timeout):
        requests.append((request, timeout))
        return FakeResponse()

    monkeypatch.setattr("app.mercadopago.urlopen", fake_urlopen)

    checkout_url = create_preference(
        {"external_reference": "DS-ABC"},
        "TEST-access-token",
        "order-idempotency-key",
        "sandbox",
    )

    assert checkout_url == "https://sandbox.mercadopago.com/test"
    assert requests[0][1] == 10
    assert requests[0][0].get_header("Authorization") == "Bearer TEST-access-token"
    assert requests[0][0].get_header("X-idempotency-key") == "order-idempotency-key"


def test_webhook_signature_matches_mercado_pago_manifest():
    signature = signed_webhook("123456789", "request-123", "webhook-secret")

    assert verify_webhook_signature(
        "123456789",
        "request-123",
        signature,
        "webhook-secret",
    )


def test_webhook_signature_rejects_modified_request_id():
    signature = signed_webhook("123456789", "request-123", "webhook-secret")

    assert not verify_webhook_signature(
        "123456789",
        "different-request",
        signature,
        "webhook-secret",
    )


def test_webhook_signature_rejects_malformed_headers():
    assert not verify_webhook_signature(
        "123456789",
        "request-123",
        "ts=invalid,v1=not-a-signature",
        "webhook-secret",
    )


def test_payment_validation_requires_matching_order_total_and_currency():
    order = {
        "reference": "DS-ABC",
        "amount_in_cents": 125000,
        "currency": "COP",
    }
    payment = {
        "id": 123456789,
        "external_reference": "DS-ABC",
        "transaction_amount": 1250,
        "currency_id": "COP",
        "status": "approved",
    }

    assert _validate_mercadopago_payment(payment, order) == "approved"

    payment["transaction_amount"] = 1249
    with pytest.raises(APIError, match="no coinciden"):
        _validate_mercadopago_payment(payment, order)
