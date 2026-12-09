from fastapi import APIRouter, Depends

from app.database import connection
from app.security import require_permission

router = APIRouter()


@router.get("")
def list_orders(
    _user: dict = Depends(require_permission("orders:read")),
):
    with connection() as conn:
        orders = conn.execute(
            """
            SELECT id, reference, status,
                   amount_in_cents AS "amountInCents",
                   currency, customer_name AS "customerName",
                   customer_email AS "customerEmail",
                   created_at AS "createdAt"
            FROM orders
            ORDER BY created_at DESC, id DESC
            LIMIT 500
            """
        ).fetchall()
        if not orders:
            return {"orders": []}

        order_ids = [order["id"] for order in orders]
        items = conn.execute(
            """
            SELECT order_id AS "orderId",
                   product_name AS name,
                   sku,
                   quantity,
                   unit_price::text AS "unitPrice",
                   line_total_in_cents AS "lineTotalInCents"
            FROM order_items
            WHERE order_id = ANY(%s)
            ORDER BY order_id, id
            """,
            (order_ids,),
        ).fetchall()

    items_by_order = {}
    for item in items:
        items_by_order.setdefault(item["orderId"], []).append(
            {
                "name": item["name"],
                "sku": item["sku"],
                "quantity": item["quantity"],
                "unitPrice": item["unitPrice"],
                "lineTotalInCents": item["lineTotalInCents"],
            }
        )

    return {
        "orders": [
            {
                "reference": order["reference"],
                "status": order["status"],
                "amountInCents": order["amountInCents"],
                "currency": order["currency"].strip(),
                "customerName": order["customerName"],
                "customerEmail": order["customerEmail"],
                "createdAt": order["createdAt"],
                "items": items_by_order.get(order["id"], []),
            }
            for order in orders
        ]
    }
