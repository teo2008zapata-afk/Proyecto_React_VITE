from typing import Any

from fastapi import APIRouter, Body, Depends, Response
from psycopg.errors import UniqueViolation

from app.database import connection
from app.errors import APIError
from app.security import hash_password, require_permission
from app.validation import (
    UUID_PATTERN,
    validate_admin_user_update,
    validate_registration,
    validate_role_assignment,
)

router = APIRouter()
ROLE_ASSIGNMENT_LOCK_ID = 428110437


@router.get("")
def list_users(_user: dict = Depends(require_permission("users:read"))):
    with connection() as conn:
        rows = conn.execute(
            """
            SELECT
              id,
              first_name AS "firstName",
              last_name AS "lastName",
              document_type AS "documentType",
              document_number AS "documentNumber",
              address,
              phone,
              email,
              role_code AS role,
              is_active AS "isActive",
              data_treatment_accepted_at AS "dataTreatmentAcceptedAt",
              created_at AS "createdAt"
            FROM users
            ORDER BY created_at DESC
            LIMIT 500
            """
        ).fetchall()
    return {"users": rows}


@router.post("", status_code=201)
def create_user(
    body: Any = Body(default=None),
    _user: dict = Depends(require_permission("users:manage")),
):
    errors, value = validate_registration(body)
    source = body if isinstance(body, dict) else {}
    role_errors, role_value = validate_role_assignment(
        {"role": source.get("role") or "customer"}
    )
    is_active = source.get("isActive", True)
    if errors or role_errors:
        raise APIError(
            400,
            "Revisa los datos del usuario.",
            {**errors, **role_errors},
        )
    if not isinstance(is_active, bool):
        raise APIError(400, "El estado del usuario no es válido.")

    password_hash = hash_password(value["password"])
    try:
        with connection() as conn:
            with conn.transaction():
                conn.execute(
                    "SELECT pg_advisory_xact_lock(%s)",
                    (ROLE_ASSIGNMENT_LOCK_ID,),
                )
                role = conn.execute(
                    "SELECT is_active FROM roles WHERE role_code = %s FOR UPDATE",
                    (role_value["roleCode"],),
                ).fetchone()
                if not role or not role["is_active"]:
                    raise APIError(400, "El rol no existe o está inactivo.")

                row = conn.execute(
                    """
                    INSERT INTO users (
                      first_name, last_name, document_type, document_number,
                      address, phone, email, password_hash,
                      data_treatment_accepted_at, role_code, is_active
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, now(), %s, %s)
                    RETURNING id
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
                        role_value["roleCode"],
                        is_active,
                    ),
                ).fetchone()
    except UniqueViolation as error:
        raise APIError(
            409,
            "Ya existe una cuenta con ese correo o documento.",
        ) from error
    return {"userId": row["id"]}


@router.put("/{user_id}")
def update_user(
    user_id: str,
    body: Any = Body(default=None),
    _user: dict = Depends(require_permission("users:manage")),
):
    if not UUID_PATTERN.fullmatch(user_id):
        raise APIError(400, "El identificador de usuario no es válido.")
    errors, value = validate_admin_user_update(body)
    if errors:
        raise APIError(400, "Revisa los datos del usuario.", errors)

    try:
        with connection() as conn:
            with conn.transaction():
                conn.execute(
                    "SELECT pg_advisory_xact_lock(%s)",
                    (ROLE_ASSIGNMENT_LOCK_ID,),
                )
                role = conn.execute(
                    "SELECT is_active FROM roles WHERE role_code = %s FOR UPDATE",
                    (value["roleCode"],),
                ).fetchone()
                if not role or not role["is_active"]:
                    raise APIError(400, "El rol no existe o está inactivo.")

                current = conn.execute(
                    """
                    SELECT id, role_code, is_active
                    FROM users WHERE id = %s FOR UPDATE
                    """,
                    (user_id,),
                ).fetchone()
                if not current:
                    raise APIError(404, "No se encontró el usuario.")
                if str(current["id"]) == str(_user["id"]) and (
                    value["roleCode"] != current["role_code"] or not value["isActive"]
                ):
                    raise APIError(
                        409,
                        "No puedes cambiar tu propio rol ni desactivar tu cuenta.",
                    )

                removes_active_admin = (
                    current["role_code"] == "admin"
                    and current["is_active"]
                    and (value["roleCode"] != "admin" or not value["isActive"])
                )
                if removes_active_admin:
                    admins = conn.execute(
                        """
                        SELECT count(*)::int AS total
                        FROM users WHERE role_code = 'admin' AND is_active = true
                        """
                    ).fetchone()
                    if admins["total"] <= 1:
                        raise APIError(
                            409,
                            "Debe permanecer al menos un administrador activo.",
                        )

                conn.execute(
                    """
                    UPDATE users
                    SET first_name = %s, last_name = %s, document_type = %s,
                        document_number = %s, address = %s, phone = %s, email = %s,
                        role_code = %s, is_active = %s
                    WHERE id = %s
                    """,
                    (
                        value["firstName"],
                        value["lastName"],
                        value["documentType"],
                        value["documentNumber"],
                        value["address"],
                        value["phone"],
                        value["email"],
                        value["roleCode"],
                        value["isActive"],
                        user_id,
                    ),
                )
                if not value["isActive"]:
                    conn.execute(
                        "DELETE FROM auth_sessions WHERE user_id = %s",
                        (user_id,),
                    )
    except UniqueViolation as error:
        raise APIError(
            409,
            "Ya existe una cuenta con ese correo o documento.",
        ) from error
    return {
        "userId": user_id,
        "role": value["roleCode"],
        "isActive": value["isActive"],
    }


@router.patch("/{user_id}/role")
def update_user_role(
    user_id: str,
    body: Any = Body(default=None),
    _user: dict = Depends(require_permission("users:manage")),
):
    if not UUID_PATTERN.fullmatch(user_id):
        raise APIError(400, "El identificador de usuario no es válido.")
    errors, value = validate_role_assignment(body)
    if errors:
        raise APIError(400, "Selecciona un rol válido.", errors)

    with connection() as conn:
        with conn.transaction():
            conn.execute(
                "SELECT pg_advisory_xact_lock(%s)",
                (ROLE_ASSIGNMENT_LOCK_ID,),
            )
            role = conn.execute(
                "SELECT is_active FROM roles WHERE role_code = %s FOR UPDATE",
                (value["roleCode"],),
            ).fetchone()
            if not role or not role["is_active"]:
                raise APIError(400, "El rol no existe o está inactivo.")

            current = conn.execute(
                """
                SELECT id, role_code, is_active
                FROM users WHERE id = %s FOR UPDATE
                """,
                (user_id,),
            ).fetchone()
            if not current:
                raise APIError(404, "No se encontró el usuario.")
            if str(current["id"]) == str(_user["id"]) and (
                value["roleCode"] != current["role_code"]
            ):
                raise APIError(409, "No puedes cambiar tu propio rol.")

            if (
                current["role_code"] == "admin"
                and current["is_active"]
                and value["roleCode"] != "admin"
            ):
                admins = conn.execute(
                    """
                    SELECT count(*)::int AS total
                    FROM users WHERE role_code = 'admin' AND is_active = true
                    """
                ).fetchone()
                if admins["total"] <= 1:
                    raise APIError(
                        409,
                        "Debe permanecer al menos un administrador activo.",
                    )

            conn.execute(
                "UPDATE users SET role_code = %s WHERE id = %s",
                (value["roleCode"], user_id),
            )
    return {"userId": user_id, "role": value["roleCode"]}


@router.delete("/{user_id}", status_code=204)
def delete_user(
    user_id: str,
    _user: dict = Depends(require_permission("users:manage")),
):
    if not UUID_PATTERN.fullmatch(user_id):
        raise APIError(400, "El identificador de usuario no es válido.")

    with connection() as conn:
        with conn.transaction():
            conn.execute(
                "SELECT pg_advisory_xact_lock(%s)",
                (ROLE_ASSIGNMENT_LOCK_ID,),
            )
            current = conn.execute(
                """
                SELECT id, role_code, is_active
                FROM users WHERE id = %s FOR UPDATE
                """,
                (user_id,),
            ).fetchone()
            if not current:
                raise APIError(404, "No se encontró el usuario.")
            if str(current["id"]) == str(_user["id"]):
                raise APIError(409, "No puedes eliminar tu propia cuenta.")
            if current["role_code"] == "admin" and current["is_active"]:
                admins = conn.execute(
                    """
                    SELECT count(*)::int AS total
                    FROM users WHERE role_code = 'admin' AND is_active = true
                    """
                ).fetchone()
                if admins["total"] <= 1:
                    raise APIError(
                        409,
                        "No puedes eliminar al último administrador activo.",
                    )
            conn.execute("DELETE FROM users WHERE id = %s", (user_id,))
    return Response(status_code=204)
