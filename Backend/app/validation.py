import re
from decimal import Decimal
from urllib.parse import urlparse

EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
USER_EMAIL_MAX_LENGTH = 40
PASSWORD_MAX_LENGTH = 15
PRODUCT_NAME_MAX_LENGTH = 20
PRODUCT_SKU_MAX_LENGTH = 20
PRODUCT_CATEGORY_MAX_LENGTH = 20
PRODUCT_DESCRIPTION_MAX_LENGTH = 255
PRODUCT_PRICE_MAX = Decimal("1000000000")
NAME_PATTERN = re.compile(r"^[^\W\d_][\w '\-]{0,19}$", re.UNICODE)
DOCUMENT_PATTERN = re.compile(r"^[A-Za-z0-9.-]{5,20}$")
PHONE_PATTERN = re.compile(r"^[+0-9\s()-]{7,20}$")
PRICE_PATTERN = re.compile(r"^\d{1,10}(?:\.\d{1,2})?$")
ROLE_CODE_PATTERN = re.compile(r"^[a-z][a-z0-9_-]{1,39}$")
UUID_PATTERN = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$",
    re.IGNORECASE,
)
DOCUMENT_TYPES = {"CC", "CE", "TI", "PP"}
SYSTEM_ROLE_CODES = {"admin", "employee", "customer"}


def normalize_email(email: object) -> str:
    return email.strip().lower() if isinstance(email, str) else ""


def is_valid_email(email: str) -> bool:
    return len(email) <= 254 and EMAIL_PATTERN.fullmatch(email) is not None


def get_password_errors(password: object) -> list[str]:
    if not isinstance(password, str):
        return ["La contraseña es obligatoria."]

    errors = []
    if len(password) < 8:
        errors.append("Debe tener al menos 8 caracteres.")
    if len(password) > PASSWORD_MAX_LENGTH:
        errors.append("No debe superar 15 caracteres.")
    try:
        password.encode("utf-8")
    except UnicodeEncodeError:
        errors.append("La contraseña contiene caracteres no válidos.")
    if not re.search(r"[A-Z]", password):
        errors.append("Debe incluir una letra mayúscula.")
    if not re.search(r"[a-z]", password):
        errors.append("Debe incluir una letra minúscula.")
    if not re.search(r"\d", password):
        errors.append("Debe incluir un número.")
    return errors


def validate_user_profile(body: object) -> tuple[dict, dict]:
    value = body if isinstance(body, dict) else {}
    normalized = {
        "firstName": value.get("firstName", "").strip()
        if isinstance(value.get("firstName"), str)
        else "",
        "lastName": value.get("lastName", "").strip()
        if isinstance(value.get("lastName"), str)
        else "",
        "documentType": value.get("documentType")
        if isinstance(value.get("documentType"), str)
        else "",
        "documentNumber": value.get("documentNumber", "").strip()
        if isinstance(value.get("documentNumber"), str)
        else "",
        "address": value.get("address", "").strip()
        if isinstance(value.get("address"), str)
        else "",
        "phone": value.get("phone", "").strip()
        if isinstance(value.get("phone"), str)
        else "",
        "email": normalize_email(value.get("email")),
    }
    errors = {}

    if not NAME_PATTERN.fullmatch(normalized["firstName"]):
        errors["firstName"] = "Ingresa un nombre válido de hasta 20 caracteres."
    if not NAME_PATTERN.fullmatch(normalized["lastName"]):
        errors["lastName"] = "Ingresa un apellido válido de hasta 20 caracteres."
    if normalized["documentType"] not in DOCUMENT_TYPES:
        errors["documentType"] = "El tipo de documento no es válido."
    if not DOCUMENT_PATTERN.fullmatch(normalized["documentNumber"]):
        errors["documentNumber"] = "El número de documento no es válido."
    if not 4 <= len(normalized["address"]) <= 60:
        errors["address"] = "La dirección debe tener entre 4 y 60 caracteres."
    if not PHONE_PATTERN.fullmatch(normalized["phone"]):
        errors["phone"] = "El teléfono no es válido."
    if (
        not is_valid_email(normalized["email"])
        or len(normalized["email"]) > USER_EMAIL_MAX_LENGTH
    ):
        errors["email"] = "Ingresa un correo válido de máximo 40 caracteres."
    return errors, normalized


def validate_registration(body: object) -> tuple[dict, dict]:
    errors, value = validate_user_profile(body)
    source = body if isinstance(body, dict) else {}
    registration = {
        **value,
        "password": source.get("password"),
        "dataTreatmentAccepted": source.get("dataTreatmentAccepted") is True,
    }

    if get_password_errors(registration["password"]):
        errors["password"] = "La contraseña no cumple los requisitos."
    if not registration["dataTreatmentAccepted"]:
        errors["dataTreatmentAccepted"] = "Debes aceptar el tratamiento de datos."
    return errors, registration


def validate_password_reset(body: object) -> tuple[dict, dict]:
    source = body if isinstance(body, dict) else {}
    token = source.get("token") if isinstance(source.get("token"), str) else ""
    password = source.get("password")
    errors = {}

    if not re.fullmatch(r"[a-f0-9]{64}", token, re.IGNORECASE):
        errors["token"] = "El token de recuperación no es válido."
    if get_password_errors(password):
        errors["password"] = "La contraseña no cumple los requisitos."
    return errors, {"token": token, "password": password}


def validate_role_assignment(body: object) -> tuple[dict, dict]:
    source = body if isinstance(body, dict) else {}
    role_code = source.get("role") if isinstance(source.get("role"), str) else ""
    errors = {} if role_code in SYSTEM_ROLE_CODES else {
        "role": "Selecciona un rol válido."
    }
    return errors, {"roleCode": role_code}


def validate_admin_user_update(body: object) -> tuple[dict, dict]:
    errors, value = validate_user_profile(body)
    source = body if isinstance(body, dict) else {}
    role_code = source.get("role") if isinstance(source.get("role"), str) else ""
    is_active = source.get("isActive")

    if role_code not in SYSTEM_ROLE_CODES:
        errors["role"] = "Selecciona un rol válido."
    if not isinstance(is_active, bool):
        errors["isActive"] = "El estado del usuario no es válido."
    return errors, {**value, "roleCode": role_code, "isActive": is_active}


def validate_role(body: object) -> tuple[dict, dict]:
    source = body if isinstance(body, dict) else {}
    role_code = source.get("roleCode", "").strip() if isinstance(
        source.get("roleCode"), str
    ) else ""
    description = source.get("description", "").strip() if isinstance(
        source.get("description"), str
    ) else ""
    permissions = source.get("permissions")
    is_active = source.get("isActive")
    errors = {}

    if role_code not in SYSTEM_ROLE_CODES:
        errors["roleCode"] = "El rol debe ser Administrador, Empleado o Cliente."
    if not 2 <= len(description) <= 100:
        errors["description"] = "La descripción debe tener entre 2 y 100 caracteres."
    if (
        not isinstance(permissions, list)
        or any(not isinstance(permission, str) for permission in permissions)
        or len(set(permissions)) != len(permissions)
    ):
        errors["permissions"] = "La lista de permisos no es válida."
    if not isinstance(is_active, bool):
        errors["isActive"] = "El estado del rol no es válido."
    return errors, {
        "roleCode": role_code,
        "description": description,
        "permissions": permissions,
        "isActive": is_active,
    }


def validate_product(body: object) -> tuple[dict, dict]:
    source = body if isinstance(body, dict) else {}
    name = source.get("name", "").strip() if isinstance(source.get("name"), str) else ""
    sku = source.get("sku", "").strip() if isinstance(source.get("sku"), str) else ""
    description = source.get("description", "").strip() if isinstance(
        source.get("description"), str
    ) else ""
    category = source.get("category", "").strip() if isinstance(
        source.get("category"), str
    ) else ""
    raw_price = source.get("price")
    raw_price = str(raw_price).strip() if isinstance(raw_price, (int, float, str)) else ""
    raw_stock = source.get("stock")
    raw_stock = str(raw_stock).strip() if isinstance(raw_stock, (int, float, str)) else ""
    image_url = source.get("imageUrl", "").strip() if isinstance(
        source.get("imageUrl"), str
    ) else ""
    is_active = source.get("isActive", True)
    errors = {}

    if not 2 <= len(name) <= PRODUCT_NAME_MAX_LENGTH:
        errors["name"] = "El nombre debe tener entre 2 y 20 caracteres."
    if not 1 <= len(sku) <= PRODUCT_SKU_MAX_LENGTH:
        errors["sku"] = "El SKU debe tener entre 1 y 20 caracteres."
    if len(description) > PRODUCT_DESCRIPTION_MAX_LENGTH:
        errors["description"] = "La descripción no puede superar 255 caracteres."
    if len(category) > PRODUCT_CATEGORY_MAX_LENGTH:
        errors["category"] = "La categoría no puede superar 20 caracteres."
    price_is_valid = bool(PRICE_PATTERN.fullmatch(raw_price))
    if price_is_valid:
        price = Decimal(raw_price)
        price_is_valid = 0 < price <= PRODUCT_PRICE_MAX
    if not price_is_valid:
        errors["price"] = (
            "El precio debe ser positivo, no superar 1 000 000 000 "
            "y tener hasta dos decimales."
        )

    stock = int(raw_stock) if re.fullmatch(r"\d+", raw_stock) else None
    if stock is None or stock > 2147483647:
        errors["stock"] = "El stock debe ser un entero no negativo."

    if len(image_url) > 2048:
        errors["imageUrl"] = "La URL de imagen es demasiado larga."
    elif image_url:
        parsed_url = urlparse(image_url)
        if parsed_url.scheme not in {"http", "https"} or not parsed_url.netloc:
            errors["imageUrl"] = "Ingresa una URL de imagen HTTP o HTTPS válida."
    if not isinstance(is_active, bool):
        errors["isActive"] = "El estado del producto no es válido."

    return errors, {
        "name": name,
        "sku": sku,
        "description": description,
        "category": category or None,
        "price": raw_price,
        "stock": stock,
        "imageUrl": image_url or None,
        "isActive": is_active,
    }


def parse_admin_emails(value: object) -> list[str]:
    raw_emails = value.strip() if isinstance(value, str) else ""
    if not raw_emails:
        return []

    emails = [normalize_email(email) for email in raw_emails.split(",")]
    if any(not is_valid_email(email) for email in emails):
        raise ValueError("ADMIN_EMAILS debe contener correos válidos separados por comas.")
    return list(dict.fromkeys(emails))
