# Devices Store

Aplicación de comercio electrónico para consultar productos, administrar el
catálogo y realizar compras con checkout alojado de Mercado Pago.

## Funcionalidades

- Catálogo de productos y búsqueda.
- Registro, inicio de sesión y recuperación de contraseña.
- Carrito de compras asociado a la cuenta.
- Panel administrativo para gestionar productos, usuarios, roles y permisos.
- Checkout Pro de Mercado Pago con verificación de pagos y notificaciones
  (webhooks).
- Reservas de inventario para pedidos pendientes.

## Tecnologías

- **Frontend:** React, Vite, React Router y Tailwind CSS.
- **Backend:** Python, FastAPI y Psycopg.
- **Base de datos:** PostgreSQL (compatible con Neon).
- **Pagos:** Mercado Pago Checkout Pro.

## Estructura

```text
Backend/
  app/
    api/             Rutas de autenticación, pagos, productos y administración
    db/              Esquema y migración de la base de datos
  test/              Pruebas del Backend
Frontend/
  src/
    components/      Componentes de interfaz
    contexts/        Estado de sesión y carrito
    pages/           Páginas de la tienda
    services/        Comunicación con la API
```

## Requisitos

- Python 3.10 o superior.
- Node.js y npm.
- PostgreSQL o una base Neon accesible desde el Backend.
- Una aplicación de Mercado Pago para habilitar los pagos.

## Ejecución local

### 1. Configurar el Backend

Desde PowerShell, en la carpeta `Backend`:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt -r requirements-dev.txt
```

Crea `Backend/.env` con la conexión a la base de datos y la configuración
necesaria. Ejemplo:

```env
DATABASE_URL=postgresql://USUARIO:CONTRASENA@HOST/BASE_DE_DATOS?sslmode=require
NODE_ENV=development
PORT=3000
FRONTEND_ORIGIN=http://localhost:5173
FRONTEND_URL=http://localhost:5173
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax

MERCADOPAGO_ENVIRONMENT=sandbox
MERCADOPAGO_ACCESS_TOKEN=TOKEN_DE_PRUEBA
MERCADOPAGO_WEBHOOK_SECRET=SECRETO_DE_FIRMA
MERCADOPAGO_WEBHOOK_URL=
```

Reemplaza los valores de ejemplo por los de tu entorno. No publiques tokens,
contraseñas ni archivos `.env`.

Aplica el esquema y arranca la API:

```powershell
python -m app.db.migrate
python -m app.main
```

La API local queda disponible en `http://localhost:3000`. La migración crea o
actualiza el esquema de forma idempotente. Si usas Neon, verifica que
`DATABASE_URL` apunte a la misma base que utiliza el Backend desplegado.

### 2. Configurar y arrancar el Frontend

Crea `Frontend/.env`:

```env
VITE_API_URL=http://localhost:3000/api
```

Desde otra terminal:

```powershell
cd Frontend
npm install
npm run dev
```

Vite muestra la dirección local del Frontend, normalmente
`http://localhost:5173`.

## Mercado Pago

Configura las variables de Mercado Pago **solo en el Backend**:

- `MERCADOPAGO_ENVIRONMENT`: `sandbox` o `production`.
- `MERCADOPAGO_ACCESS_TOKEN`: token privado correspondiente al entorno.
- `MERCADOPAGO_WEBHOOK_SECRET`: secreto de firma configurado para los webhooks.
- `MERCADOPAGO_WEBHOOK_URL`: URL HTTPS pública del endpoint de notificaciones.

Usa credenciales de prueba con `sandbox` y credenciales de producción con
`production`. No mezcles credenciales de ambos entornos. En las notificaciones
de Mercado Pago configura el evento de pagos y esta ruta:

```text
https://TU_BACKEND/api/payments/mercadopago/webhook
```

El checkout redirige al sitio seguro de Mercado Pago. Los medios de pago
disponibles dependen del país, la cuenta, el importe y el entorno de Mercado
Pago.

## Despliegue en Render

### Backend (Web Service)

- **Root Directory:** `Backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `python -m app.main`

Configura en el entorno del servicio `DATABASE_URL`, `NODE_ENV=production`,
`FRONTEND_ORIGIN`, `FRONTEND_URL`, `COOKIE_SECURE=true`,
`COOKIE_SAME_SITE=none` y las variables de Mercado Pago. Los valores de
`FRONTEND_ORIGIN` y `FRONTEND_URL` deben ser el origen público exacto del
Frontend, sin una barra final.

### Frontend (Static Site)

- **Root Directory:** `Frontend`
- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `dist`
- **Environment Variable Key:** `VITE_API_URL`
- **Environment Variable Value:** `https://TU_BACKEND/api`

`VITE_API_URL` se incorpora durante la compilación del Frontend. Después de
cambiarla en Render, vuelve a desplegar el sitio. En el campo **Value** ingresa
solo la URL, sin escribir `VITE_API_URL=` delante.

Si el Backend está en el plan gratuito y Render no ofrece Shell, ejecuta
`python -m app.db.migrate` desde un entorno local configurado con el mismo
`DATABASE_URL` de Neon.

## Pruebas y validación

Desde `Backend`:

```powershell
python -m pytest
```

Desde `Frontend`:

```powershell
npm run lint
npm run build
```

## Seguridad

- No subas `.env`, credenciales de Mercado Pago, contraseñas de base de datos ni
  tokens al repositorio.
- Mantén el token privado de Mercado Pago únicamente en el Backend.
- Usa HTTPS y cookies seguras en producción.
- Si una credencial se expone, revócala y genera una nueva.
