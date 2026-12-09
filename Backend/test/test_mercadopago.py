import hashlib
import hmac
import json
import uuid
from dataclasses import replace

import pytest

from app.api.payments import (
    _validate_mercadopago_payment,
    create_mercadopago_checkout,
    get_order_history,
)
from app.config import settings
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


def test_checkout_creates_preference_after_database_transaction(
    monkeypatch,
):
    product_id = uuid.uuid4()
    customer = {
        "firstName": "Ana",
        "lastName": "Prueba",
        "email": "buyer@example.test",
        "phone": "3001234567",
        "address": "Calle 10",
    }
    product = {
        "id": product_id,
        "name": "Producto",
        "sku": "SKU-1",
        "price": "1250.00",
        "stock": 5,
        "reservedStock": 0,
    }

    class FakeResult:
        def __init__(self, *, row=None, rows=None):
            self.row = row
            self.rows = rows or []

        def fetchone(self):
            return self.row

        def fetchall(self):
            return self.rows

    class FakeConnection:
        def execute(self, query, _parameters):
            if "FROM users" in query:
                return FakeResult(row=customer)
            if "FROM products p" in query:
                return FakeResult(rows=[product])
            return FakeResult()

    class FakeTransaction:
        closed = False

        def __enter__(self):
            return FakeConnection()

        def __exit__(self, *_args):
            self.closed = True

    transaction = FakeTransaction()
    monkeypatch.setattr(
        "app.api.payments.connection",
        lambda: transaction,
    )
    monkeypatch.setattr(
        "app.api.payments.settings",
        replace(
            settings,
            frontend_url="https://store.example.test",
            mercadopago_access_token="test-token",
            mercadopago_environment="sandbox",
            mercadopago_webhook_url=None,
        ),
    )

    def create_preference_after_commit(*_args):
        assert transaction.closed
        return "https://sandbox.mercadopago.com/checkout"

    monkeypatch.setattr(
        "app.api.payments.create_preference",
        create_preference_after_commit,
    )

    response = create_mercadopago_checkout(
        {"items": [{"productId": str(product_id), "quantity": 1}]},
        {"id": "user-1"},
    )

    assert response["checkoutUrl"] == "https://sandbox.mercadopago.com/checkout"


def test_order_history_returns_the_authenticated_users_orders_and_items(
    monkeypatch,
):
    order = {
        "id": uuid.uuid4(),
        "reference": "DS-0123456789ABCDEF0123456789ABCDEF",
        "status": "approved",
        "amount_in_cents": 125000,
        "currency": "COP",
        "transactionId": "123456789",
        "createdAt": "2026-12-09T12:00:00+00:00",
        "expiresAt": None,
    }
    item = {
        "name": "Producto de prueba",
        "sku": "SKU-1",
        "quantity": 2,
        "unitPrice": "625.00",
        "lineTotalInCents": 125000,
    }

    class FakeResult:
        def __init__(self, rows):
            self.rows = rows

        def fetchall(self):
            return self.rows

    class FakeConnection:
        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return None

        def execute(self, query, parameters):
            if "FROM orders" in query:
                assert parameters == ("customer-1",)
                return FakeResult([order])
            if "FROM order_items" in query:
                assert parameters == (order["id"],)
                return FakeResult([item])
            raise AssertionError("Unexpected query")

    monkeypatch.setattr(
        "app.api.payments.connection",
        FakeConnection,
    )

    response = get_order_history({"id": "customer-1"})

    assert response == {
        "orders": [
            {
                "reference": order["reference"],
                "status": order["status"],
                "amountInCents": order["amount_in_cents"],
                "currency": order["currency"],
                "transactionId": order["transactionId"],
                "createdAt": order["createdAt"],
                "expiresAt": order["expiresAt"],
                "items": [item],
            }
        ]
    }
