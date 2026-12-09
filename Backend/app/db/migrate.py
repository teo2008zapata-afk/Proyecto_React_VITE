from pathlib import Path

from app.database import get_pool

SCHEMA_PATH = Path(__file__).resolve().with_name("schema.sql")


def main() -> None:
    pool = get_pool()
    try:
        pool.open(wait=True)
        schema = SCHEMA_PATH.read_text(encoding="utf-8")
        with pool.connection() as conn:
            conn.execute(schema, prepare=False)
        print("Esquema de Devices Store creado o actualizado correctamente.")
    except Exception as error:
        print(f"No se pudo aplicar el esquema de base de datos: {error}")
        raise
    finally:
        pool.close()


if __name__ == "__main__":
    main()
