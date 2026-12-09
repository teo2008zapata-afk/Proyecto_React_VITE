from contextlib import asynccontextmanager
from typing import AsyncIterator

import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.middleware.cors import CORSMiddleware

from app.api import (
    admin_orders,
    admin_products,
    admin_roles,
    admin_users,
    auth,
    payments,
    products,
)
from app.bootstrap import bootstrap_configured_admins
from app.config import settings
from app.database import get_pool
from app.errors import APIError
from app.rate_limit import rate_limiter

MAX_REQUEST_BYTES = 10 * 1024


def create_app(run_startup_checks: bool = True) -> FastAPI:
    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        pool = None
        try:
            if run_startup_checks:
                pool = get_pool()
                await run_in_threadpool(pool.open, wait=True)
                await run_in_threadpool(bootstrap_configured_admins)
            yield
        finally:
            if pool is not None:
                await run_in_threadpool(pool.close)

    application = FastAPI(
        title="Devices Store API",
        version="1.0.0",
        lifespan=lifespan,
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_origin],
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    @application.middleware("http")
    async def apply_request_policies(request: Request, call_next):
        is_mutation = request.method in {"POST", "PUT", "PATCH", "DELETE"}
        is_mercadopago_webhook = (
            request.url.path == "/api/payments/mercadopago/webhook"
        )
        origin = request.headers.get("origin")
        request_origin = f"{request.url.scheme}://{request.url.netloc}"
        allowed_origins = {settings.frontend_origin, request_origin}
        if is_mutation and not is_mercadopago_webhook and (
            (origin and origin not in allowed_origins)
            or (not origin and settings.node_env == "production")
        ):
            response = JSONResponse(
                status_code=403,
                content={"message": "Origen de solicitud no permitido."},
            )
        elif int(request.headers.get("content-length", "0") or "0") > MAX_REQUEST_BYTES:
            response = JSONResponse(
                status_code=413,
                content={"message": "La solicitud supera el tamaño permitido."},
            )
        else:
            try:
                rate_limiter.check(
                    request,
                    "api",
                    120,
                    60,
                    message="Demasiadas solicitudes. Inténtalo más tarde.",
                )
            except APIError as error:
                response = JSONResponse(
                    status_code=error.status_code,
                    content={"message": error.message},
                )
            else:
                response = await call_next(request)

        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        return response

    @application.exception_handler(APIError)
    async def handle_api_error(_request: Request, error: APIError):
        content = {"message": error.message}
        if error.errors is not None:
            content["errors"] = error.errors
        return JSONResponse(status_code=error.status_code, content=content)

    @application.exception_handler(RequestValidationError)
    async def handle_request_validation(
        _request: Request,
        _error: RequestValidationError,
    ):
        return JSONResponse(
            status_code=400,
            content={"message": "El JSON de la solicitud no es válido."},
        )

    @application.exception_handler(StarletteHTTPException)
    async def handle_http_error(_request: Request, error: StarletteHTTPException):
        if error.status_code == 404:
            return JSONResponse(
                status_code=404,
                content={"message": "Ruta no encontrada."},
            )
        return JSONResponse(
            status_code=error.status_code,
            content={"message": "No se pudo completar la solicitud."},
        )

    @application.exception_handler(Exception)
    async def handle_unexpected_error(_request: Request, error: Exception):
        print(f"Error interno de la API: {error}")
        return JSONResponse(
            status_code=500,
            content={"message": "Ocurrió un error interno. Inténtalo más tarde."},
        )

    @application.get("/api/health")
    def health():
        return {"status": "ok"}

    application.include_router(auth.router, prefix="/api/auth", tags=["auth"])
    application.include_router(
        payments.router,
        prefix="/api/payments",
        tags=["payments"],
    )
    application.include_router(
        products.router,
        prefix="/api/products",
        tags=["products"],
    )
    application.include_router(
        admin_users.router,
        prefix="/api/admin/users",
        tags=["admin-users"],
    )
    application.include_router(
        admin_roles.router,
        prefix="/api/admin/roles",
        tags=["admin-roles"],
    )
    application.include_router(
        admin_products.router,
        prefix="/api/admin/products",
        tags=["admin-products"],
    )
    application.include_router(
        admin_orders.router,
        prefix="/api/admin/orders",
        tags=["admin-orders"],
    )
    return application


app = create_app()


if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=settings.port,
        reload=settings.node_env != "production",
    )
