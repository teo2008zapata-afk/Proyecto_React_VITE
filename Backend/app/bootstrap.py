from app.config import settings
from app.database import connection

ROLE_ASSIGNMENT_LOCK_ID = 428110437


def bootstrap_configured_admins() -> None:
    admin_emails = settings.admin_emails
    if not admin_emails:
        return

    with connection() as conn:
        with conn.transaction():
            conn.execute("SELECT pg_advisory_xact_lock(%s)", (ROLE_ASSIGNMENT_LOCK_ID,))
            admin_role = conn.execute(
                "SELECT is_active FROM roles WHERE role_code = 'admin' FOR UPDATE"
            ).fetchone()
            if not admin_role or not admin_role["is_active"]:
                raise RuntimeError(
                    "El rol admin no existe o está inactivo. Ejecuta "
                    "python -m app.db.migrate."
                )

            match_count = conn.execute(
                """
                SELECT count(DISTINCT lower(email))::int AS total
                FROM users
                WHERE lower(email) = ANY(%s)
                """,
                (admin_emails,),
            ).fetchone()["total"]
            result = conn.execute(
                """
                UPDATE users
                SET role_code = 'admin'
                WHERE lower(email) = ANY(%s)
                RETURNING id
                """,
                (admin_emails,),
            )
            promoted = len(result.fetchall())

    print(
        "Bootstrap de administradores: "
        f"{promoted} cuenta(s) promovida(s); "
        f"{len(admin_emails) - match_count} correo(s) sin cuenta."
    )
