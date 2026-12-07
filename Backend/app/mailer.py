import smtplib
import ssl
from email.message import EmailMessage
from urllib.parse import urlencode

from app.config import settings


def is_mailer_configured() -> bool:
    return bool(
        settings.smtp_host
        and settings.smtp_port
        and settings.smtp_user
        and settings.smtp_password
        and settings.smtp_from
    )


def send_password_reset_email(email: str, token: str) -> None:
    if not is_mailer_configured():
        raise RuntimeError("SMTP no está configurado.")

    reset_url = (
        f"{settings.frontend_url}/restablecer-contrasena?"
        f"{urlencode({'token': token})}"
    )
    message = EmailMessage()
    message["From"] = settings.smtp_from
    message["To"] = email
    message["Subject"] = "Recupera tu contraseña de Devices Store"
    message.set_content(
        "\n\n".join(
            [
                "Recibimos una solicitud para restablecer la contraseña de tu cuenta.",
                f"Usa este enlace dentro de los próximos 30 minutos: {reset_url}",
                "Si no solicitaste este cambio, puedes ignorar este mensaje.",
            ]
        )
    )
    message.add_alternative(
        "<p>Recibimos una solicitud para restablecer tu contraseña.</p>"
        f'<p><a href="{reset_url}">Crear una contraseña nueva</a></p>'
        "<p>El enlace vence en 30 minutos. Si no solicitaste el cambio, "
        "ignora este mensaje.</p>",
        subtype="html",
    )

    context = ssl.create_default_context()
    if settings.smtp_secure:
        with smtplib.SMTP_SSL(
            settings.smtp_host,
            settings.smtp_port,
            context=context,
            timeout=15,
        ) as server:
            server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(message)
    else:
        with smtplib.SMTP(
            settings.smtp_host,
            settings.smtp_port,
            timeout=15,
        ) as server:
            server.starttls(context=context)
            server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(message)
