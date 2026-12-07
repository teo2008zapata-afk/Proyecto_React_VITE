import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

from app.validation import parse_admin_emails

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")


def _integer_setting(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, str(default)))
    except ValueError as error:
        raise ValueError(f"{name} debe ser un número entero válido.") from error


@dataclass(frozen=True)
class Settings:
    node_env: str
    port: int
    database_url: str | None
    frontend_origin: str
    frontend_url: str
    cookie_secure: bool
    cookie_same_site: str
    smtp_host: str | None
    smtp_port: int
    smtp_secure: bool
    smtp_user: str | None
    smtp_password: str | None
    smtp_from: str | None
    admin_emails: list[str]
    mercadopago_environment: str
    mercadopago_access_token: str | None
    mercadopago_webhook_secret: str | None
    mercadopago_webhook_url: str | None


def load_settings() -> Settings:
    port = _integer_setting("PORT", 3000)
    if not 1 <= port <= 65535:
        raise ValueError("PORT debe ser un puerto válido.")

    node_env = os.getenv("NODE_ENV", "development")
    cookie_same_site = os.getenv("COOKIE_SAME_SITE", "lax").lower()
    cookie_secure = (
        os.getenv("COOKIE_SECURE") == "true" or node_env == "production"
    )
    if cookie_same_site not in {"lax", "strict", "none"}:
        raise ValueError("COOKIE_SAME_SITE debe ser lax, strict o none.")
    if cookie_same_site == "none" and not cookie_secure:
        raise ValueError("COOKIE_SAME_SITE=none requiere COOKIE_SECURE=true.")

    mercadopago_environment = os.getenv(
        "MERCADOPAGO_ENVIRONMENT",
        "sandbox",
    ).lower()
    if mercadopago_environment not in {"sandbox", "production"}:
        raise ValueError(
            "MERCADOPAGO_ENVIRONMENT debe ser sandbox o production."
        )

    return Settings(
        node_env=node_env,
        port=port,
        database_url=os.getenv("DATABASE_URL"),
        frontend_origin=os.getenv("FRONTEND_ORIGIN", "http://localhost:5173"),
        frontend_url=os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/"),
        cookie_secure=cookie_secure,
        cookie_same_site=cookie_same_site,
        smtp_host=os.getenv("SMTP_HOST"),
        smtp_port=_integer_setting("SMTP_PORT", 587),
        smtp_secure=os.getenv("SMTP_SECURE") == "true",
        smtp_user=os.getenv("SMTP_USER"),
        smtp_password=os.getenv("SMTP_PASSWORD"),
        smtp_from=os.getenv("SMTP_FROM"),
        admin_emails=parse_admin_emails(os.getenv("ADMIN_EMAILS", "")),
        mercadopago_environment=mercadopago_environment,
        mercadopago_access_token=os.getenv("MERCADOPAGO_ACCESS_TOKEN") or None,
        mercadopago_webhook_secret=(
            os.getenv("MERCADOPAGO_WEBHOOK_SECRET") or None
        ),
        mercadopago_webhook_url=os.getenv("MERCADOPAGO_WEBHOOK_URL") or None,
    )


settings = load_settings()
