from typing import Any

from fastapi import APIRouter, Body, Depends, Response
from psycopg.errors import ForeignKeyViolation, UniqueViolation

from app.database import connection
from app.errors import APIError
from app.security import require_permission
from app.validation import UUID_PATTERN, validate_product

router = APIRouter()
PRODUCT_COLUMNS = """
  id, name, sku, description, category, price::text AS price,
  stock, image_url AS "imageUrl", is_active AS "isActive",
  created_at AS "createdAt", updated_at AS "updatedAt"
"""


@router.get("")
def list_admin_products(
    _user: dict = Depends(require_permission("products:read")),
):
    with connection() as conn:
        rows = conn.execute(
            f"""
            SELECT {PRODUCT_COLUMNS}
            FROM products
            ORDER BY created_at DESC
            """
        ).fetchall()
    return {"products": rows}


@router.post("", status_code=201)
def create_product(
    body: Any = Body(default=None),
    _user: dict = Depends(require_permission("products:manage")),
):
    errors, value = validate_product(body)
    if errors:
        raise APIError(400, "Revisa los datos del producto.", errors)

    try:
        with connection() as conn:
            row = conn.execute(
                """
                INSERT INTO products (
                  name, sku, description, category, price, stock, image_url, is_active
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id
                """,
                (
                    value["name"],
                    value["sku"],
                    value["description"],
                    value["category"],
                    value["price"],
                    value["stock"],
                    value["imageUrl"],
                    value["isActive"],
                ),
            ).fetchone()
    except UniqueViolation as error:
        raise APIError(409, "Ya existe un producto con ese SKU.") from error
    return {"productId": row["id"]}


@router.put("/{product_id}")
def update_product(
    product_id: str,
    body: Any = Body(default=None),
    _user: dict = Depends(require_permission("products:manage")),
):
    if not UUID_PATTERN.fullmatch(product_id):
        raise APIError(400, "El identificador del producto no es válido.")
    errors, value = validate_product(body)
    if errors:
        raise APIError(400, "Revisa los datos del producto.", errors)

    try:
        with connection() as conn:
            row = conn.execute(
                """
                UPDATE products
                SET name = %s, sku = %s, description = %s, category = %s,
                    price = %s, stock = %s, image_url = %s, is_active = %s
                WHERE id = %s
                RETURNING id
                """,
                (
                    value["name"],
                    value["sku"],
                    value["description"],
                    value["category"],
                    value["price"],
                    value["stock"],
                    value["imageUrl"],
                    value["isActive"],
                    product_id,
                ),
            ).fetchone()
    except UniqueViolation as error:
        raise APIError(409, "Ya existe un producto con ese SKU.") from error
    if not row:
        raise APIError(404, "No se encontró el producto.")
    return {"productId": row["id"]}


@router.delete("/{product_id}", status_code=204)
def delete_product(
    product_id: str,
    _user: dict = Depends(require_permission("products:manage")),
):
    if not UUID_PATTERN.fullmatch(product_id):
        raise APIError(400, "El identificador del producto no es válido.")
    try:
        with connection() as conn:
            row = conn.execute(
                "DELETE FROM products WHERE id = %s RETURNING id",
                (product_id,),
            ).fetchone()
    except ForeignKeyViolation as error:
        raise APIError(
            409,
            "No puedes eliminar un producto asociado a otros registros.",
        ) from error
    if not row:
        raise APIError(404, "No se encontró el producto.")
    return Response(status_code=204)
