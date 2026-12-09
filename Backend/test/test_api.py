from dataclasses import replace

import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.main import create_app
from app.rate_limit import rate_limiter


@pytest.fixture
def client(monkeypatch):
    test_settings = replace(
        settings,
        node_env="development",
        admin_emails=["bootstrap@example.com"],
    )
    monkeypatch.setattr("app.api.auth.settings", test_settings)
    monkeypatch.setattr("app.main.settings", test_settings)
    rate_limiter._events.clear()
    with TestClient(create_app(run_startup_checks=False)) as test_client:
        yield test_client


def test_health_endpoint_does_not_require_database(client):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_startup_opens_database_pool_before_bootstrapping(monkeypatch):
    events = []

    class FakePool:
        def open(self, *, wait=False):
            events.append(("open", wait))

        def close(self):
            events.append(("close",))

    monkeypatch.setattr("app.main.get_pool", FakePool)
    monkeypatch.setattr(
        "app.main.bootstrap_configured_admins",
        lambda: events.append(("bootstrap",)),
    )
    with TestClient(create_app()):
        assert events == [("open", True), ("bootstrap",)]

    assert events == [("open", True), ("bootstrap",), ("close",)]


def test_api_rejects_request_bodies_over_ten_kibibytes(client):
    response = client.post(
        "/api/auth/login",
        content=b"x" * (10 * 1024 + 1),
        headers={"Content-Type": "application/json"},
    )

    assert response.status_code == 413
    assert response.json() == {
        "message": "La solicitud supera el tamaño permitido."
    }


def test_api_allows_same_origin_mutations_for_swagger(client):
    response = client.post(
        "/api/auth/register",
        json={},
        headers={"Origin": str(client.base_url).rstrip("/")},
    )

    assert response.status_code == 400


def test_api_rejects_mutations_from_untrusted_origins(client):
    response = client.post(
        "/api/auth/register",
        json={},
        headers={"Origin": "http://untrusted.example"},
    )

    assert response.status_code == 403
    assert response.json() == {
        "message": "Origen de solicitud no permitido."
    }


def test_mercadopago_webhook_requires_signature_without_browser_origin(
    client,
    monkeypatch,
):
    production_settings = replace(settings, node_env="production")
    payment_settings = replace(
        settings,
        mercadopago_webhook_secret="events-secret",
    )
    monkeypatch.setattr("app.main.settings", production_settings)
    monkeypatch.setattr("app.api.payments.settings", payment_settings)

    response = client.post(
        "/api/payments/mercadopago/webhook?type=payment&data.id=12345",
        json={
            "type": "payment",
            "data": {"id": "12345"},
        },
    )

    assert response.status_code == 401
    assert response.json() == {
        "message": "La firma del evento de Mercado Pago no es válida."
    }


def test_api_applies_global_rate_limit(client):
    responses = [client.get("/api/health") for _ in range(121)]

    assert [response.status_code for response in responses[:120]] == [200] * 120
    assert responses[120].status_code == 429


def test_registration_reports_validation_errors_before_database_access(client):
    response = client.post("/api/auth/register", json={})

    assert response.status_code == 400
    assert response.json()["errors"]["firstName"]
    assert response.json()["errors"]["dataTreatmentAccepted"]


def test_public_registration_cannot_claim_configured_admin_email(client):
    response = client.post(
        "/api/auth/register",
        json={
            "firstName": "Ana",
            "lastName": "Prueba",
            "documentType": "CC",
            "documentNumber": "123456789",
            "address": "Calle 10",
            "phone": "3001234567",
            "email": "bootstrap@example.com",
            "password": "ClaveSegura1",
            "dataTreatmentAccepted": True,
        },
    )

    assert response.status_code == 409
    assert "ADMIN_EMAILS" in response.json()["message"]


def test_development_registration_does_not_apply_hourly_limit(client):
    responses = [client.post("/api/auth/register", json={}) for _ in range(11)]

    assert [response.status_code for response in responses] == [400] * 11


def test_password_recovery_rejects_invalid_email(client):
    response = client.post(
        "/api/auth/forgot-password",
        json={"email": "not-an-email"},
    )

    assert response.status_code == 400
    assert response.json() == {
        "message": "Ingresa un correo electrónico válido."
    }


def test_password_reset_rejects_invalid_token_and_password(client):
    response = client.post(
        "/api/auth/reset-password",
        json={"token": "invalid", "password": "weak"},
    )

    assert response.status_code == 400
    assert response.json()["errors"]["token"]
    assert response.json()["errors"]["password"]


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("GET", "/api/admin/users"),
        ("POST", "/api/admin/users"),
        ("PUT", "/api/admin/users/not-a-uuid"),
        ("DELETE", "/api/admin/users/not-a-uuid"),
        ("GET", "/api/admin/roles"),
        ("GET", "/api/admin/roles/permissions"),
        ("GET", "/api/admin/products"),
        ("GET", "/api/admin/orders"),
        ("POST", "/api/payments/mercadopago/checkout"),
        ("POST", "/api/payments/mercadopago/verify"),
        ("GET", "/api/payments/orders"),
        ("GET", "/api/payments/orders/DS-00000000000000000000000000000000"),
        ("POST", "/api/admin/roles"),
        ("POST", "/api/admin/products"),
        ("PUT", "/api/admin/roles/supervisor"),
        ("PUT", "/api/admin/products/not-a-uuid"),
        ("DELETE", "/api/admin/roles/supervisor"),
        ("DELETE", "/api/admin/products/not-a-uuid"),
    ],
)
def test_admin_routes_require_authentication(client, method, path):
    response = client.request(method, path)

    assert response.status_code == 401
