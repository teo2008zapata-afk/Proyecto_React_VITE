import json
import re
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from typing import Any
from urllib.parse import urlencode

from fastapi import APIRouter, Body, Depends, Request

from app.config import settings
from app.database import connection
from app.errors import APIError
from app.mercadopago import create_preference, fetch_payment, verify_webhook_signature
from app.security import current_user
from app.validation import UUID_PATTERN

router = APIRouter()
ORDER_RESERVATION_DURATION = timedelta(minutes=30)
ORDER_REFERENCE_PATTERN = re.compile(r"DS-[A-F0-9]{32}")
TRANSACTION_ID_PATTERN = re.compile(r"[A-Za-z0-9._-]{1,128}")
FINAL_ORDER_STATUSES = {
    "approved",
    "declined",
    "voided",
    "error",
    "inventory_conflict",
}
MERCADOPAGO_ORDER_STATUSES = {
    "approved": "approved",
    "pending": "pending",
    "in_process": "pending",
    "authorized": "pending",
    "in_mediation": "pending",
    "rejected": "declined",
    "cancelled": "voided",
    "refunded": "voided",
    "charged_back": "voided",
}


def _validate_checkout_items(body: Any) -> list[tuple[uuid.UUID, int]]:
    source = body if isinstance(body, dict) else {}
    items = source.get("items")
    if not isinstance(items, list) or not items or len(items) > 30:
        raise APIError(400, "El carrito debe contener entre 1 y 30 productos.")

    validated_items = []
    seen_product_ids = set()
    for item in items:
        product_id = item.get("productId") if isinstance(item, dict) else None
        quantity = item.get("quantity") if isinstance(item, dict) else None
        if (
            not isinstance(product_id, str)
            or not UUID_PATTERN.fullmatch(product_id)
            or type(quantity) is not int
            or not 1 <= quantity <= 100
        ):
            raise APIError(
                400,
                "El carrito contiene productos o cantidades no válidas.",
            )

        parsed_product_id = uuid.UUID(product_id)
        if parsed_product_id in seen_product_ids:
            raise APIError(400, "El carrito contiene productos duplicados.")
        seen_product_ids.add(parsed_product_id)
        validated_items.append((parsed_product_id, quantity))

    return validated_items


def _get_order(conn, reference: str, user_id: str, *, lock: bool = False):
    lock_clause = " FOR UPDATE" if lock else ""
    return conn.execute(
        f"""
        SELECT id, reference, status, amount_in_cents, currency,
               payment_id AS "transactionId",
               created_at AS "createdAt", expires_at AS "expiresAt"
        FROM orders
        WHERE reference = %s AND user_id = %s
        {lock_clause}
        """,
        (reference, user_id),
    ).fetchone()


def _serialize_order(conn, order: dict) -> dict:
    items = conn.execute(
        """
        SELECT product_name AS name, sku, quantity,
               unit_price::text AS "unitPrice",
               line_total_in_cents AS "lineTotalInCents"
        FROM order_items
        WHERE order_id = %s
        ORDER BY id
        """,
        (order["id"],),
    ).fetchall()
    return {
        "reference": order["reference"],
        "status": order["status"],
        "amountInCents": order["amount_in_cents"],
        "currency": order["currency"].strip(),
        "transactionId": order["transactionId"],
        "createdAt": order["createdAt"],
        "expiresAt": order["expiresAt"],
        "items": items,
    }


def _validate_mercadopago_payment(payment: dict, order: dict) -> str:
    payment_id = payment.get("id")
    if isinstance(payment_id, bool) or not isinstance(payment_id, (str, int)):
        raise APIError(409, "El pago no tiene un identificador válido.")
    payment_id = str(payment_id)
    amount = payment.get("transaction_amount")
    try:
        parsed_amount = Decimal(str(amount))
    except (InvalidOperation, ValueError):
        parsed_amount = Decimal("NaN")

    if (
        payment.get("external_reference") != order["reference"]
        or not parsed_amount.is_finite()
        or parsed_amount * 100 != order["amount_in_cents"]
        or payment.get("currency_id") != order["currency"].strip()
        or not TRANSACTION_ID_PATTERN.fullmatch(payment_id)
    ):
        raise APIError(409, "Los datos del pago no coinciden con el pedido.")

    status = payment.get("status")
    if status not in MERCADOPAGO_ORDER_STATUSES:
        raise APIError(
            502,
            "Mercado Pago respondió con un estado de pago no reconocido.",
        )
    return status


def _apply_mercadopago_status(conn, order: dict, payment: dict) -> None:
    provider_status = _validate_mercadopago_payment(payment, order)
    payment_id = str(payment["id"])
    stored_payment_id = order.get("transactionId")
    if stored_payment_id and stored_payment_id != payment_id:
        raise APIError(409, "El pedido ya está asociado a otro pago.")
    if order["status"] in FINAL_ORDER_STATUSES:
        return

    order_status = MERCADOPAGO_ORDER_STATUSES[provider_status]
    if provider_status == "approved":
        order_items = conn.execute(
            """
            SELECT product_id AS "productId", quantity
            FROM order_items
            WHERE order_id = %s
            ORDER BY product_id
            """,
            (order["id"],),
        ).fetchall()
        product_ids = [
            item["productId"]
            for item in order_items
            if item["productId"] is not None
        ]
        products = (
            conn.execute(
                """
                SELECT p.id, p.stock,
                       COALESCE((
                         SELECT SUM(oi.quantity)
                         FROM order_items oi
                         JOIN orders pending_order ON pending_order.id = oi.order_id
                         WHERE oi.product_id = p.id
                           AND pending_order.status = 'pending'
                           AND pending_order.expires_at > now()
                           AND pending_order.id <> %s
                       ), 0)::integer AS "reservedStock"
                FROM products p
                WHERE p.id = ANY(%s)
                ORDER BY p.id
                FOR UPDATE OF p
                """,
                (order["id"], product_ids),
            ).fetchall()
            if product_ids
            else []
        )
        stock_by_id = {product["id"]: product for product in products}
        can_fulfill = len(product_ids) == len(order_items) and all(
            item["productId"] in stock_by_id
            and stock_by_id[item["productId"]]["stock"]
            - stock_by_id[item["productId"]]["reservedStock"]
            >= item["quantity"]
            for item in order_items
        )

        if can_fulfill:
            for item in order_items:
                conn.execute(
                    """
                    UPDATE products
                    SET stock = stock - %s
                    WHERE id = %s
                    """,
                    (item["quantity"], item["productId"]),
                )
        else:
            order_status = "inventory_conflict"

    conn.execute(
        """
        UPDATE orders
        SET status = %s,
            payment_id = %s,
            updated_at = now()
        WHERE id = %s
        """,
        (order_status, payment_id, order["id"]),
    )


def _build_back_url(reference: str, status: str) -> str:
    query = urlencode({"reference": reference, "status": status})
    return f"{settings.frontend_url}/pago/resultado?{query}"


@router.post("/mercadopago/checkout")
def create_mercadopago_checkout(
    body: Any = Body(default=None),
    user: dict = Depends(current_user),
):
    if not settings.mercadopago_access_token:
        raise APIError(
            503,
            "Mercado Pago no está configurado. Define MERCADOPAGO_ACCESS_TOKEN.",
        )
    requested_items = _validate_checkout_items(body)
    product_ids = [product_id for product_id, _ in requested_items]

    with connection() as conn:
        customer = conn.execute(
            """
            SELECT first_name AS "firstName", last_name AS "lastName",
                   email, phone, address
            FROM users
            WHERE id = %s AND is_active = true
            """,
            (user["id"],),
        ).fetchone()
        if not customer:
            raise APIError(401, "La cuenta no está disponible para realizar el pago.")

        products = conn.execute(
            """
            SELECT p.id, p.name, p.sku, p.price::text AS price, p.stock,
                   COALESCE((
                     SELECT SUM(oi.quantity)
                     FROM order_items oi
                     JOIN orders pending_order ON pending_order.id = oi.order_id
                     WHERE oi.product_id = p.id
                       AND pending_order.status = 'pending'
                       AND pending_order.expires_at > now()
                   ), 0)::integer AS "reservedStock"
            FROM products p
            WHERE p.id = ANY(%s) AND p.is_active = true
            ORDER BY p.id
            FOR UPDATE OF p
            """,
            (product_ids,),
        ).fetchall()
        product_by_id = {product["id"]: product for product in products}
        if len(product_by_id) != len(requested_items):
            raise APIError(409, "Uno o más productos ya no están disponibles.")

        item_rows = []
        preference_items = []
        amount_in_cents = 0
        for product_id, quantity in requested_items:
            product = product_by_id[product_id]
            available_stock = product["stock"] - product["reservedStock"]
            if quantity > available_stock:
                raise APIError(
                    409,
                    f"Stock insuficiente para {product['name']}. "
                    f"Disponibles: {max(available_stock, 0)}.",
                )

            unit_price = Decimal(product["price"])
            line_total_in_cents = int(unit_price * 100) * quantity
            amount_in_cents += line_total_in_cents
            item_rows.append(
                (
                    product_id,
                    product["name"],
                    product["sku"],
                    quantity,
                    unit_price,
                    line_total_in_cents,
                )
            )
            preference_items.append(
                {
                    "id": product["sku"],
                    "title": product["name"],
                    "quantity": quantity,
                    "currency_id": "COP",
                    "unit_price": float(unit_price),
                }
            )

        if amount_in_cents <= 0:
            raise APIError(400, "El total del pedido debe ser mayor que cero.")

        order_id = uuid.uuid4()
        reference = f"DS-{uuid.uuid4().hex.upper()}"
        expires_at = datetime.now(timezone.utc) + ORDER_RESERVATION_DURATION
        customer_name = f"{customer['firstName']} {customer['lastName']}".strip()
        conn.execute(
            """
            INSERT INTO orders (
              id, reference, user_id, amount_in_cents, currency,
              customer_name, customer_email, customer_phone, shipping_address,
              expires_at
            )
            VALUES (%s, %s, %s, %s, 'COP', %s, %s, %s, %s, %s)
            """,
            (
                order_id,
                reference,
                user["id"],
                amount_in_cents,
                customer_name,
                customer["email"],
                customer["phone"],
                customer["address"],
                expires_at,
            ),
        )
        for product_id, name, sku, quantity, unit_price, line_total in item_rows:
            conn.execute(
                """
                INSERT INTO order_items (
                  order_id, product_id, product_name, sku, quantity,
                  unit_price, line_total_in_cents
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    order_id,
                    product_id,
                    name,
                    sku,
                    quantity,
                    unit_price,
                    line_total,
                ),
            )

        preference_payload = {
            "items": preference_items,
            "external_reference": reference,
            "payer": {
                "email": customer["email"],
                "name": customer["firstName"],
                "surname": customer["lastName"],
            },
            "back_urls": {
                "success": _build_back_url(reference, "success"),
                "pending": _build_back_url(reference, "pending"),
                "failure": _build_back_url(reference, "failure"),
            },
            "auto_return": "approved",
            "expires": True,
            "expiration_date_from": datetime.now(timezone.utc).isoformat(),
            "expiration_date_to": expires_at.isoformat(),
            "metadata": {"order_reference": reference},
        }
        if settings.mercadopago_webhook_url:
            preference_payload["notification_url"] = (
                settings.mercadopago_webhook_url
            )

    try:
        checkout_url = create_preference(
            preference_payload,
            settings.mercadopago_access_token,
            str(order_id),
            settings.mercadopago_environment,
        )
    except APIError:
        with connection() as conn:
            conn.execute(
                """
                UPDATE orders
                SET status = 'error', updated_at = now()
                WHERE id = %s AND status = 'pending'
                """,
                (order_id,),
            )
        raise

    return {
        "checkoutUrl": checkout_url,
        "reference": reference,
        "amountInCents": amount_in_cents,
        "currency": "COP",
        "expiresAt": expires_at,
    }


@router.get("/orders")
def get_order_history(
    user: dict = Depends(current_user),
):
    with connection() as conn:
        orders = conn.execute(
            """
            SELECT id, reference, status, amount_in_cents, currency,
                   payment_id AS "transactionId",
                   created_at AS "createdAt", expires_at AS "expiresAt"
            FROM orders
            WHERE user_id = %s
            ORDER BY created_at DESC, id DESC
            """,
            (user["id"],),
        ).fetchall()
        return {
            "orders": [_serialize_order(conn, order) for order in orders]
        }


@router.get("/orders/{reference}")
def get_order_status(
    reference: str,
    user: dict = Depends(current_user),
):
    if not ORDER_REFERENCE_PATTERN.fullmatch(reference):
        raise APIError(400, "La referencia del pedido no es válida.")
    with connection() as conn:
        order = _get_order(conn, reference, user["id"])
        if not order:
            raise APIError(404, "No se encontró el pedido.")
        return _serialize_order(conn, order)


@router.post("/mercadopago/verify")
def verify_mercadopago_payment(
    body: Any = Body(default=None),
    user: dict = Depends(current_user),
):
    source = body if isinstance(body, dict) else {}
    reference = source.get("reference")
    payment_id = source.get("paymentId")
    if (
        not isinstance(reference, str)
        or not ORDER_REFERENCE_PATTERN.fullmatch(reference)
        or not isinstance(payment_id, (str, int))
        or isinstance(payment_id, bool)
        or not TRANSACTION_ID_PATTERN.fullmatch(str(payment_id))
    ):
        raise APIError(400, "La referencia o el pago no son válidos.")
    if not settings.mercadopago_access_token:
        raise APIError(
            503,
            "Falta MERCADOPAGO_ACCESS_TOKEN para verificar el pago.",
        )

    payment_id = str(payment_id)
    with connection() as conn:
        order = _get_order(conn, reference, user["id"])
        if not order:
            raise APIError(404, "No se encontró el pedido.")

    payment = fetch_payment(payment_id, settings.mercadopago_access_token)
    if str(payment.get("id")) != payment_id:
        raise APIError(409, "El pago consultado no coincide.")

    with connection() as conn:
        order = _get_order(conn, reference, user["id"], lock=True)
        if not order:
            raise APIError(404, "No se encontró el pedido.")
        _apply_mercadopago_status(conn, order, payment)
        updated_order = _get_order(conn, reference, user["id"])
        return _serialize_order(conn, updated_order)


@router.post("/mercadopago/webhook")
async def receive_mercadopago_webhook(request: Request):
    if not settings.mercadopago_webhook_secret:
        raise APIError(503, "Falta configurar MERCADOPAGO_WEBHOOK_SECRET.")

    try:
        event = await request.json()
    except json.JSONDecodeError as error:
        raise APIError(400, "Mercado Pago envió un evento JSON no válido.") from error
    if not isinstance(event, dict):
        raise APIError(400, "Mercado Pago envió un evento no válido.")

    event_type = (
        request.query_params.get("type")
        or request.query_params.get("topic")
        or event.get("type")
    )
    if event_type != "payment":
        return {"received": True}

    query_payment_id = request.query_params.get("data.id")
    data = event.get("data")
    body_payment_id = data.get("id") if isinstance(data, dict) else None
    payment_id = query_payment_id or body_payment_id
    if (
        isinstance(payment_id, bool)
        or not isinstance(payment_id, (str, int))
        or not TRANSACTION_ID_PATTERN.fullmatch(str(payment_id))
        or (
            query_payment_id is not None
            and body_payment_id is not None
            and str(query_payment_id) != str(body_payment_id)
        )
    ):
        raise APIError(400, "El evento no contiene un identificador de pago válido.")
    payment_id = str(payment_id)

    if not verify_webhook_signature(
        payment_id,
        request.headers.get("x-request-id"),
        request.headers.get("x-signature"),
        settings.mercadopago_webhook_secret,
    ):
        raise APIError(401, "La firma del evento de Mercado Pago no es válida.")
    if not settings.mercadopago_access_token:
        raise APIError(
            503,
            "Falta MERCADOPAGO_ACCESS_TOKEN para consultar el pago.",
        )

    payment = fetch_payment(payment_id, settings.mercadopago_access_token)
    if str(payment.get("id")) != payment_id:
        raise APIError(409, "El pago consultado no coincide.")
    reference = payment.get("external_reference")
    if not isinstance(reference, str) or not ORDER_REFERENCE_PATTERN.fullmatch(reference):
        raise APIError(400, "La referencia del pago no es válida.")

    with connection() as conn:
        order = conn.execute(
            """
            SELECT id, reference, status, amount_in_cents, currency,
                   payment_id AS "transactionId",
                   created_at AS "createdAt", expires_at AS "expiresAt"
            FROM orders
            WHERE reference = %s
            FOR UPDATE
            """,
            (reference,),
        ).fetchone()
        if not order:
            return {"received": True}
        _apply_mercadopago_status(conn, order, payment)

    return {"received": True}
