import smtplib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Body, Depends, Request, Response
from psycopg.errors import UniqueViolation

from app.config import settings
from app.database import connection
from app.errors import APIError
from app.mailer import is_mailer_configured, send_password_reset_email
from app.rate_limit import rate_limiter
from app.security import (
    SESSION_COOKIE_NAME,
    clear_session_cookie,
    create_session,
    hash_password,
    hash_token,
    load_user,
    verify_password,
)
from app.security import current_user, require_permission
from app.validation import (
    get_password_errors,
    is_valid_email,
    normalize_email,
    validate_password_reset,
    validate_registration,
)

router = APIRouter()
RESET_TOKEN_TTL = timedelta(minutes=30)
RECOVERY_RESPONSE = {
    "message": (
        "Si existe una cuenta, recibirás instrucciones cuando el correo esté "
        "disponible."
    )
}


@router.post("/register", status_code=201)
def register(request: Request, body: Any = Body(default=None)):
    rate_limiter.check(
        request,
        "register",
        10,
        60 * 60,
        skip=settings.node_env != "production",
        message="Demasiados intentos de registro. Inténtalo más tarde.",
    )
    errors, value = validate_registration(body)
    if errors:
        raise APIError(400, "Revisa los datos del formulario.", errors)
    if value["email"] in settings.admin_emails:
        raise APIError(
            409,
            "Esta cuenta administrativa debe existir antes de configurarla en ADMIN_EMAILS.",
        )

    password_hash = hash_password(value["password"])
    try:
        with connection() as conn:
            conn.execute(
                """
                INSERT INTO users (
                  first_name, last_name, document_type, document_number, address,
                  phone, email, password_hash, data_treatment_accepted_at
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, now())
                """,
                (
                    value["firstName"],
                    value["lastName"],
                    value["documentType"],
                    value["documentNumber"],
                    value["address"],
                    value["phone"],
                    value["email"],
                    password_hash,
                ),
            )
    except UniqueViolation as error:
        raise APIError(
            409,
            "Ya existe una cuenta con ese correo o documento.",
        ) from error
    return {"message": "Cuenta creada correctamente."}


@router.post("/login")
def login(
    request: Request,
    response: Response,
    body: Any = Body(default=None),
):
    rate_limiter.check(
        request,
        "login",
        10,
        15 * 60,
        message="Demasiados intentos. Espera unos minutos e inténtalo otra vez.",
    )
    value = body if isinstance(body, dict) else {}
    email = normalize_email(value.get("email"))
    password = value.get("password")
    if not is_valid_email(email) or not isinstance(password, str) or not password:
        raise APIError(400, "Ingresa un correo válido y una contraseña.")
    if "rememberMe" in value and not isinstance(value["rememberMe"], bool):
        raise APIError(400, "La opción Recordarme no es válida.")

    with connection() as conn:
        account = conn.execute(
            """
            SELECT u.id, u.password_hash, u.is_active AS "isActive",
                   r.is_active AS "roleIsActive"
            FROM users u
            JOIN roles r ON r.role_code = u.role_code
            WHERE u.email = %s
            """,
            (email,),
        ).fetchone()
        if not account or not verify_password(password, account["password_hash"]):
            raise APIError(401, "El correo o la contraseña no son correctos.")
        if not account["isActive"] or not account["roleIsActive"]:
            raise APIError(
                403,
                "La cuenta está inactiva. Contacta al administrador.",
            )

        conn.execute("DELETE FROM auth_sessions WHERE expires_at <= now()")
        create_session(
            conn,
            account["id"],
            value.get("rememberMe") is True,
            response,
        )
        user = load_user(conn, account["id"])
    return {"user": user}


@router.get("/me")
def get_me(user: dict = Depends(current_user)):
    return {"user": user}


@router.post("/logout", status_code=204)
def logout(request: Request, response: Response):
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if token:
        with connection() as conn:
            conn.execute(
                "DELETE FROM auth_sessions WHERE token_hash = %s",
                (hash_token(token),),
            )
    clear_session_cookie(response)
    response.status_code = 204
    return response


@router.post("/forgot-password", status_code=202)
def forgot_password(request: Request, body: Any = Body(default=None)):
    rate_limiter.check(
        request,
        "recovery",
        5,
        60 * 60,
        message="Has solicitado demasiados enlaces. Inténtalo más tarde.",
    )
    value = body if isinstance(body, dict) else {}
    email = normalize_email(value.get("email"))
    if not is_valid_email(email):
        raise APIError(400, "Ingresa un correo electrónico válido.")
    if not is_mailer_configured():
        raise APIError(
            503,
            "El envío de recuperación no está configurado en el Backend.",
        )

    with connection() as conn:
        account = conn.execute(
            "SELECT id, email FROM users WHERE email = %s",
            (email,),
        ).fetchone()
    if not account:
        return RECOVERY_RESPONSE

    token = secrets.token_hex(32)
    token_hash = hash_token(token)
    expires_at = datetime.now(timezone.utc) + RESET_TOKEN_TTL
    with connection() as conn:
        conn.execute(
            """
            UPDATE password_reset_tokens
            SET used_at = now()
            WHERE user_id = %s AND used_at IS NULL
            """,
            (account["id"],),
        )
        conn.execute(
            """
            INSERT INTO password_reset_tokens (token_hash, user_id, expires_at)
            VALUES (%s, %s, %s)
            """,
            (token_hash, account["id"], expires_at),
        )

    try:
        send_password_reset_email(account["email"], token)
    except (smtplib.SMTPException, OSError) as error:
        with connection() as conn:
            conn.execute(
                """
                UPDATE password_reset_tokens
                SET used_at = now()
                WHERE token_hash = %s
                """,
                (token_hash,),
            )
        error_code = getattr(error, "smtp_code", None) or type(error).__name__
        print(f"No se pudo enviar el correo de recuperación: {error_code}")
    return RECOVERY_RESPONSE


@router.post("/reset-password")
def reset_password(
    response: Response,
    body: Any = Body(default=None),
):
    errors, value = validate_password_reset(body)
    if errors:
        raise APIError(400, "El token o la contraseña no son válidos.", errors)

    password_errors = get_password_errors(value["password"])
    if password_errors:
        raise APIError(
            400,
            "La contraseña no cumple los requisitos.",
            {"password": password_errors},
        )
    password_hash = hash_password(value["password"])
    token_hash = hash_token(value["token"])

    with connection() as conn:
        with conn.transaction():
            token_row = conn.execute(
                """
                SELECT user_id
                FROM password_reset_tokens
                WHERE token_hash = %s AND used_at IS NULL AND expires_at > now()
                FOR UPDATE
                """,
                (token_hash,),
            ).fetchone()
            if not token_row:
                raise APIError(
                    400,
                    "El enlace de recuperación venció o ya fue utilizado.",
                )

            conn.execute(
                "UPDATE users SET password_hash = %s WHERE id = %s",
                (password_hash, token_row["user_id"]),
            )
            conn.execute(
                """
                UPDATE password_reset_tokens
                SET used_at = now()
                WHERE token_hash = %s
                """,
                (token_hash,),
            )
            conn.execute(
                "DELETE FROM auth_sessions WHERE user_id = %s",
                (token_row["user_id"],),
            )

    if response is not None:
        clear_session_cookie(response)
    return {"message": "La contraseña fue actualizada correctamente."}


@router.get("/account")
def get_account(
    user: dict = Depends(require_permission("account:read")),
):
    return {"user": user}
