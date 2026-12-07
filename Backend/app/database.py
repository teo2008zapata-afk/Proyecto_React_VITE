from contextlib import contextmanager
from functools import lru_cache
from typing import Iterator

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from app.config import settings


@lru_cache(maxsize=1)
def get_pool() -> ConnectionPool:
    if not settings.database_url:
        raise RuntimeError(
            "Falta DATABASE_URL. Configura Backend/.env con la conexión de Neon."
        )
    return ConnectionPool(
        conninfo=settings.database_url,
        min_size=1,
        max_size=10,
        timeout=10,
        kwargs={"row_factory": dict_row},
        open=False,
    )


@contextmanager
def connection() -> Iterator:
    with get_pool().connection() as conn:
        yield conn
