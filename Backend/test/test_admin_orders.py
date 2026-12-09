import uuid

from app.api.admin_orders import list_orders


def test_admin_order_list_includes_customer_and_product_details(monkeypatch):
    order_id = uuid.uuid4()
    order = {
        "id": order_id,
        "reference": "DS-0123456789ABCDEF0123456789ABCDEF",
        "status": "approved",
        "amountInCents": 125000,
        "currency": "COP",
        "customerName": "Ana Prueba",
        "customerEmail": "ana@example.test",
        "createdAt": "2026-12-09T12:00:00+00:00",
    }
    item = {
        "orderId": order_id,
        "name": "Producto de prueba",
        "sku": "SKU-1",
        "quantity": 2,
        "unitPrice": "625.00",
        "lineTotalInCents": 125000,
    }

    class FakeResult:
        def __init__(self, rows):
            self.rows = rows

        def fetchall(self):
            return self.rows

    class FakeConnection:
        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return None

        def execute(self, query, parameters=None):
            if "FROM orders" in query:
                assert parameters is None
                return FakeResult([order])
            if "FROM order_items" in query:
                assert parameters == ([order_id],)
                return FakeResult([item])
            raise AssertionError("Unexpected query")

    monkeypatch.setattr("app.api.admin_orders.connection", FakeConnection)

    response = list_orders({"id": "admin-1"})

    assert response == {
        "orders": [
            {
                "reference": order["reference"],
                "status": order["status"],
                "amountInCents": order["amountInCents"],
                "currency": order["currency"],
                "customerName": order["customerName"],
                "customerEmail": order["customerEmail"],
                "createdAt": order["createdAt"],
                "items": [
                    {
                        "name": item["name"],
                        "sku": item["sku"],
                        "quantity": item["quantity"],
                        "unitPrice": item["unitPrice"],
                        "lineTotalInCents": item["lineTotalInCents"],
                    }
                ],
            }
        ]
    }
