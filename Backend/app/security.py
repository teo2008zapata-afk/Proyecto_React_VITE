import hashlib
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
from fastapi import Depends, Request, Response

from app.config import settings
from app.database import connection
from app.errors import APIError

SESSION_COOKIE_NAME = "tech_spot_session"
SESSION_COOKIE_PATH = "/api"
LEGACY_SESSION_COOKIE_PATH = "/api/auth"
SESSION_DURATION = timedelta(hours=12)
REMEMBER_DURATION = timedelta(days=30)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def hash_password(password: str) -> str:
    encoded = password.encode("utf-8")[:72]
    return bcrypt.hashpw(encoded, bcrypt.gensalt(rounds=12)).decode("ascii")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(
            password.encode("utf-8")[:72],
            password_hash.encode("ascii"),
        )
    except (ValueError, TypeError):
        return False


def load_user(conn, user_id: str) -> dict | None:
    row = conn.execute(
        """
        SELECT
          u.id,
          u.first_name AS "firstName",
          u.last_name AS "lastName",
          concat_ws(' ', u.first_name, u.last_name) AS name,
          u.email,
          u.role_code AS role,
          u.is_active AS "isActive",
          COALESCE(
            array_agg(DISTINCT rp.permission_code)
              FILTER (WHERE rp.permission_code IS NOT NULL),
            ARRAY[]::text[]
          ) AS permissions
        FROM users u
        LEFT JOIN role_permissions rp ON rp.role_code = u.role_code
        WHERE u.id = %s
        GROUP BY u.id
        """,
        (user_id,),
    ).fetchone()
    return row


def get_user_for_session(conn, token: str) -> dict | None:
    row = conn.execute(
        """
        SELECT
          u.id,
          u.first_name AS "firstName",
          u.last_name AS "lastName",
          concat_ws(' ', u.first_name, u.last_name) AS name,
          u.email,
          u.role_code AS role,
          u.is_active AS "isActive",
          COALESCE(
            array_agg(DISTINCT rp.permission_code)
              FILTER (WHERE rp.permission_code IS NOT NULL),
            ARRAY[]::text[]
          ) AS permissions,
          s.expires_at AS "sessionExpiresAt"
        FROM auth_sessions s
        JOIN users u ON u.id = s.user_id
        JOIN roles r ON r.role_code = u.role_code
        LEFT JOIN role_permissions rp ON rp.role_code = u.role_code
        WHERE s.token_hash = %s
          AND s.expires_at > now()
          AND u.is_active = true
          AND r.is_active = true
        GROUP BY s.token_hash, u.id, s.expires_at
        """,
        (hash_token(token),),
    ).fetchone()
    return row


def set_session_cookie(
    response: Response,
    token: str,
    remember_me: bool,
    duration: timedelta,
) -> None:
    clear_session_cookie(response)
    options = {
        "key": SESSION_COOKIE_NAME,
        "value": token,
        "httponly": True,
        "secure": settings.cookie_secure,
        "samesite": settings.cookie_same_site,
        "path": SESSION_COOKIE_PATH,
    }
    if remember_me:
        options["max_age"] = int(duration.total_seconds())
    response.set_cookie(**options)


def clear_session_cookie(response: Response) -> None:
    for path in (SESSION_COOKIE_PATH, LEGACY_SESSION_COOKIE_PATH):
        response.delete_cookie(
            key=SESSION_COOKIE_NAME,
            path=path,
            httponly=True,
            secure=settings.cookie_secure,
            samesite=settings.cookie_same_site,
        )


def create_session(conn, user_id: str, remember_me: bool, response: Response) -> None:
    token = secrets.token_hex(32)
    duration = REMEMBER_DURATION if remember_me else SESSION_DURATION
    expires_at = datetime.now(timezone.utc) + duration
    conn.execute(
        """
        INSERT INTO auth_sessions (token_hash, user_id, expires_at)
        VALUES (%s, %s, %s)
        """,
        (hash_token(token), user_id, expires_at),
    )
    set_session_cookie(response, token, remember_me, duration)


def current_user(request: Request, response: Response) -> dict:
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if not token:
        raise APIError(401, "Debes iniciar sesión.")

    with connection() as conn:
        user = get_user_for_session(conn, token)
    if not user:
        clear_session_cookie(response)
        raise APIError(401, "La sesión expiró.")

    user.pop("sessionExpiresAt", None)
    return user


def require_permission(permission: str):
    def dependency(user: dict = Depends(current_user)) -> dict:
        if permission not in user.get("permissions", []):
            raise APIError(403, "No tienes permiso para esta acción.")
        return user

    return dependency
