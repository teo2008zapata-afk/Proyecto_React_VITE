from typing import Any

from fastapi import APIRouter, Body, Depends, Response
from psycopg.errors import ForeignKeyViolation, UniqueViolation

from app.database import connection
from app.errors import APIError
from app.security import require_permission
from app.validation import (
    ROLE_CODE_PATTERN,
    SYSTEM_ROLE_CODES,
    validate_role,
)

router = APIRouter()
ROLE_ASSIGNMENT_LOCK_ID = 428110437
ADMIN_CORE_PERMISSIONS = {
    "account:read",
    "users:read",
    "users:manage",
    "roles:read",
    "roles:manage",
    "orders:read",
}


def validate_permissions(conn, permissions: list[str]) -> bool:
    rows = conn.execute(
        "SELECT permission_code FROM permissions WHERE permission_code = ANY(%s)",
        (permissions,),
    ).fetchall()
    return len(rows) == len(permissions)


@router.get("/permissions")
def list_permissions(
    _user: dict = Depends(require_permission("roles:read")),
):
    with connection() as conn:
        rows = conn.execute(
            """
            SELECT permission_code AS code, description
            FROM permissions
            ORDER BY permission_code
            """
        ).fetchall()
    return {"permissions": rows}


@router.get("")
def list_roles(_user: dict = Depends(require_permission("roles:read"))):
    with connection() as conn:
        rows = conn.execute(
            """
            SELECT
              r.role_code AS "roleCode",
              r.description,
              r.is_active AS "isActive",
              COALESCE(
                array_agg(DISTINCT rp.permission_code)
                  FILTER (WHERE rp.permission_code IS NOT NULL),
                ARRAY[]::text[]
              ) AS permissions,
              count(DISTINCT u.id)::int AS "assignedUsers"
            FROM roles r
            LEFT JOIN role_permissions rp ON rp.role_code = r.role_code
            LEFT JOIN users u ON u.role_code = r.role_code
            WHERE r.role_code = ANY(%s)
            GROUP BY r.role_code
            ORDER BY r.role_code
            """,
            (list(SYSTEM_ROLE_CODES),),
        ).fetchall()
    return {"roles": rows}


@router.post("", status_code=201)
def create_role(
    body: Any = Body(default=None),
    _user: dict = Depends(require_permission("roles:manage")),
):
    errors, value = validate_role(body)
    if errors:
        raise APIError(400, "Revisa los datos del rol.", errors)

    try:
        with connection() as conn:
            if not validate_permissions(conn, value["permissions"]):
                raise APIError(400, "La lista incluye permisos no válidos.")
            with conn.transaction():
                conn.execute(
                    "SELECT pg_advisory_xact_lock(%s)",
                    (ROLE_ASSIGNMENT_LOCK_ID,),
                )
                conn.execute(
                    """
                    INSERT INTO roles (role_code, description, is_active)
                    VALUES (%s, %s, %s)
                    """,
                    (
                        value["roleCode"],
                        value["description"],
                        value["isActive"],
                    ),
                )
                conn.execute(
                    """
                    INSERT INTO role_permissions (role_code, permission_code)
                    SELECT %s, permission_code
                    FROM unnest(%s::text[]) AS p(permission_code)
                    """,
                    (value["roleCode"], value["permissions"]),
                )
    except UniqueViolation as error:
        raise APIError(409, "Ese identificador de rol ya existe.") from error
    return {"roleCode": value["roleCode"]}


@router.put("/{role_code}")
def update_role(
    role_code: str,
    body: Any = Body(default=None),
    _user: dict = Depends(require_permission("roles:manage")),
):
    if not ROLE_CODE_PATTERN.fullmatch(role_code):
        raise APIError(400, "El identificador del rol no es válido.")
    source = body if isinstance(body, dict) else {}
    errors, value = validate_role({**source, "roleCode": role_code})
    if errors:
        raise APIError(400, "Revisa los datos del rol.", errors)

    with connection() as conn:
        if not validate_permissions(conn, value["permissions"]):
            raise APIError(400, "La lista incluye permisos no válidos.")
        if value["roleCode"] == "admin" and not ADMIN_CORE_PERMISSIONS.issubset(
            set(value["permissions"])
        ):
            raise APIError(
                409,
                "No puedes quitar los permisos administrativos esenciales.",
            )
        if value["roleCode"] in SYSTEM_ROLE_CODES and not value["isActive"]:
            raise APIError(409, "Los tres roles del sistema no se pueden desactivar.")

        with conn.transaction():
            conn.execute(
                "SELECT pg_advisory_xact_lock(%s)",
                (ROLE_ASSIGNMENT_LOCK_ID,),
            )
            current = conn.execute(
                "SELECT role_code FROM roles WHERE role_code = %s FOR UPDATE",
                (role_code,),
            ).fetchone()
            if not current:
                raise APIError(404, "No se encontró el rol.")

            if not value["isActive"]:
                assigned = conn.execute(
                    "SELECT count(*)::int AS total FROM users WHERE role_code = %s",
                    (role_code,),
                ).fetchone()
                if assigned["total"] > 0:
                    raise APIError(
                        409,
                        "Reasigna primero a los usuarios que tienen este rol.",
                    )

            conn.execute(
                """
                UPDATE roles
                SET description = %s, is_active = %s
                WHERE role_code = %s
                """,
                (value["description"], value["isActive"], role_code),
            )
            conn.execute(
                "DELETE FROM role_permissions WHERE role_code = %s",
                (role_code,),
            )
            conn.execute(
                """
                INSERT INTO role_permissions (role_code, permission_code)
                SELECT %s, permission_code
                FROM unnest(%s::text[]) AS p(permission_code)
                """,
                (role_code, value["permissions"]),
            )
    return {"roleCode": role_code, "isActive": value["isActive"]}


@router.delete("/{role_code}", status_code=204)
def delete_role(
    role_code: str,
    _user: dict = Depends(require_permission("roles:manage")),
):
    if not ROLE_CODE_PATTERN.fullmatch(role_code):
        raise APIError(400, "El identificador del rol no es válido.")
    if role_code in SYSTEM_ROLE_CODES:
        raise APIError(409, "Los tres roles del sistema no se pueden eliminar.")

    try:
        with connection() as conn:
            with conn.transaction():
                conn.execute(
                    "SELECT pg_advisory_xact_lock(%s)",
                    (ROLE_ASSIGNMENT_LOCK_ID,),
                )
                assigned = conn.execute(
                    "SELECT count(*)::int AS total FROM users WHERE role_code = %s",
                    (role_code,),
                ).fetchone()
                if assigned["total"] > 0:
                    raise APIError(
                        409,
                        "No puedes eliminar un rol asignado a usuarios.",
                    )
                result = conn.execute(
                    "DELETE FROM roles WHERE role_code = %s",
                    (role_code,),
                )
                if result.rowcount == 0:
                    raise APIError(404, "No se encontró el rol.")
    except ForeignKeyViolation as error:
        raise APIError(
            409,
            "No puedes eliminar un rol que aún tiene registros asociados.",
        ) from error
    return Response(status_code=204)
