from fastapi import APIRouter

from app.database import connection

router = APIRouter()


@router.get("")
def list_public_products():
    with connection() as conn:
        rows = conn.execute(
            """
            SELECT
              id,
              name,
              sku,
              description,
              category,
              price::text AS price,
              stock,
              image_url AS "imageUrl"
            FROM products
            WHERE is_active = true
            ORDER BY created_at DESC
            """
        ).fetchall()
    return {"products": rows}
