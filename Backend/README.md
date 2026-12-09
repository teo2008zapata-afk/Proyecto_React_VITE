# Backend de Devices Store

API REST implementada con Python, FastAPI y PostgreSQL (Neon). La sesión se
mantiene en una cookie `HttpOnly`; las contraseñas y tokens de recuperación se
guardan como hashes.

## Requisitos y configuración

- Python 3.10 o superior.
- PostgreSQL o una base Neon accesible desde el Backend.
- Copia `.env.example` a `.env` y configura `DATABASE_URL`. Mantén
  `sslmode=require` para Neon.
- Configura `FRONTEND_ORIGIN` y `FRONTEND_URL` con el origen real de Vite.
- Añade credenciales SMTP en `SMTP_*` para habilitar correo de recuperación.
- Usa credenciales de prueba de Mercado Pago en sandbox y nunca publiques
  `MERCADOPAGO_ACCESS_TOKEN` ni `MERCADOPAGO_WEBHOOK_SECRET`.

Desde PowerShell, en la carpeta `Backend`:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt -r requirements-dev.txt
python -m app.db.migrate
python -m app.main
```

La API escucha en el puerto `3000` por defecto. El frontend debe tener
`VITE_API_URL=http://localhost:3000/api` en `Frontend/.env`. También puedes
iniciar el servidor con `uvicorn app.main:app --reload --port 3000`.

El esquema está en `app/db/schema.sql`; ejecutar la migración crea las tablas
iniciales y aplica las actualizaciones idempotentes.

## Rutas

- `POST /api/auth/register`: crea una cuenta de cliente y registra la aceptación de tratamiento de datos.
- `POST /api/auth/login`: valida credenciales y establece una cookie de sesión.
- `GET /api/auth/me`: devuelve el usuario y sus permisos para una sesión vigente.
- `POST /api/auth/logout`: revoca la sesión.
- `POST /api/auth/forgot-password`: envía un enlace de un solo uso, válido por 30 minutos.
- `POST /api/auth/reset-password`: actualiza la contraseña y revoca las sesiones anteriores.
- `GET /api/auth/account`: demuestra autorización del lado del servidor; requiere `account:read`.
- `GET /api/products`: catálogo público de productos activos.
- `POST /api/payments/mercadopago/checkout`: crea un pedido con precios y stock
  verificados por el Backend y devuelve la URL de Checkout Pro;
  requiere iniciar sesión.
- `POST /api/payments/mercadopago/verify`: verifica un pago con la API de
  Mercado Pago usando el token privado del Backend; requiere iniciar sesión.
- `GET /api/payments/orders`: lista los pedidos y productos del usuario
  autenticado.
- `GET /api/payments/orders/{reference}`: consulta el estado de un pedido propio.
- `POST /api/payments/mercadopago/webhook`: valida el aviso firmado de Mercado
  Pago y consulta el pago directamente en su API.
- `GET /api/admin/users`: lista usuarios; requiere `users:read`.
- `POST /api/admin/users`: crea un usuario; requiere `users:manage`.
- `PUT /api/admin/users/{user_id}`: actualiza el perfil, rol y estado; requiere `users:manage`.
- `PATCH /api/admin/users/{user_id}/role`: asigna un rol; requiere `users:manage`.
- `DELETE /api/admin/users/{user_id}`: elimina permanentemente un usuario; requiere `users:manage`.
- `GET /api/admin/roles`: lista los tres roles del sistema; requiere `roles:read`.
- `GET /api/admin/roles/permissions`: lista los permisos disponibles; requiere `roles:read`.
- `PUT /api/admin/roles/{role_code}`: actualiza permisos del rol; requiere `roles:manage`.
- `GET /api/admin/products`: lista productos activos e inactivos; requiere `products:read`.
- `GET /api/admin/orders`: lista hasta 500 pedidos recientes con el usuario y
  los productos asociados; requiere `orders:read`.
- `POST /api/admin/products`: crea un producto; requiere `products:manage`.
- `PUT /api/admin/products/{product_id}`: actualiza un producto; requiere `products:manage`.
- `DELETE /api/admin/products/{product_id}`: elimina permanentemente un producto; requiere `products:manage`.
- `GET /api/health`: comprueba que la API responde.

## Checkout de Mercado Pago

El checkout usa Checkout Pro y redirige al sitio seguro de Mercado Pago. Solo
admite clientes con sesión iniciada. El envío es gratis por ahora. El Backend
calcula el total desde los precios almacenados, guarda una copia de los
productos del pedido y no expone el token privado al navegador ni recibe datos
de tarjetas.

Configura estas variables en `Backend/.env`:

- `MERCADOPAGO_ENVIRONMENT`: `sandbox` para pruebas o `production` para pagos
  reales.
- `MERCADOPAGO_ACCESS_TOKEN`: token privado de la aplicación de Mercado Pago.
- `MERCADOPAGO_WEBHOOK_SECRET`: clave secreta de firma configurada para los
  webhooks de pagos.
- `MERCADOPAGO_WEBHOOK_URL`: URL HTTPS pública del endpoint
  `/api/payments/mercadopago/webhook`. Configúrala para recibir actualizaciones
  automáticas de pago.

En la sección de notificaciones Webhooks de Mercado Pago suscribe los eventos
de pagos y registra la misma URL pública indicada en `MERCADOPAGO_WEBHOOK_URL`;
usa HTTPS en producción. Un servidor local no puede recibir webhooks
directamente; el pago también se verifica al regresar a la página de resultado
mediante el Backend y el token privado. Los pedidos pendientes reservan
existencias por 30 minutos; si un pago tardío ya no tiene stock disponible,
queda marcado para revisión en lugar de descontar inventario negativo.

En desarrollo, el registro no aplica el límite horario de intentos para
facilitar las pruebas. En producción se conservan hasta 10 intentos por hora.
El enlace de recuperación abre `Frontend` en
`/restablecer-contrasena?token=...`. Las respuestas de recuperación no revelan
si el correo está registrado.

## Seguridad y permisos

El registro público siempre asigna el rol `customer` (Cliente); el formulario
no permite elegir privilegios. El esquema incluye `employee` (Empleado) y
`admin` (Administrador). El rol `admin` puede gestionar usuarios, roles y
productos. El rol `employee` puede administrar productos y `customer` solo ve
los productos activos. Las cuentas inactivas no pueden iniciar sesión y sus
sesiones vigentes se revocan al desactivarlas. El Backend impide eliminar la
propia cuenta, perder al último administrador activo o eliminar/desactivar
roles asignados.

Para designar administradores, crea primero las cuentas y añade sus correos
separados por comas a `ADMIN_EMAILS`. Al iniciar, las cuentas existentes que
coincidan reciben el rol `admin`; no se crean cuentas nuevas. El registro
público no permite reclamar esos correos.

En producción, usa HTTPS, `COOKIE_SECURE=true` y un `COOKIE_SAME_SITE`
adecuado para los dominios del frontend y API. Si se usan sitios distintos,
configura `COOKIE_SAME_SITE=none` junto con HTTPS y conserva la validación del
origen.

Ejecuta `python -m pytest` para correr las pruebas.
