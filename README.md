# Devices Store

Tienda en línea para explorar productos, gestionar una cuenta y comprar con
Mercado Pago. Incluye una API para autenticación, catálogo, pagos e
administración.

## Funcionalidades

- Catálogo de productos y carrito de compras.
- Registro, inicio de sesión y recuperación de contraseña.
- Checkout Pro de Mercado Pago y consulta del estado de los pagos.
- Historial de pedidos del cliente con sus productos.
- Panel administrativo para usuarios, roles, productos y pedidos.
- API protegida por sesión y permisos.

## Tecnologías

- **Frontend:** React, Vite y Tailwind CSS.
- **Backend:** Python, FastAPI y Psycopg.
- **Base de datos:** PostgreSQL (compatible con Neon).
- **Pagos:** Mercado Pago Checkout Pro.

## Estructura

```text
Backend/
  app/
    api/                 Rutas de la API
    db/schema.sql        Esquema y permisos iniciales
    db/migrate.py        Aplicación del esquema
  test/                  Pruebas del Backend
Frontend/
  src/
    components/          Componentes de la tienda y del panel
    pages/               Páginas de la aplicación
    services/             Comunicación con la API
```

## Requisitos

- Python 3.10 o superior.
- Node.js y npm.
- Una base de datos PostgreSQL accesible. Neon es una opción recomendada.
- Una cuenta de Mercado Pago para habilitar los pagos.

## Ejecución local en Windows

### 1. Configurar el Backend

Desde PowerShell, en la carpeta del proyecto:

```powershell
Set-Location .\Backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt -r requirements-dev.txt
```

Crea `Backend/.env` y configura, como mínimo, la conexión a la base de datos.
Por ejemplo:

```dotenv
DATABASE_URL=postgresql://USUARIO:CONTRASENA@HOST/BASE_DE_DATOS?sslmode=require
FRONTEND_ORIGIN=http://localhost:5173
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
PORT=3000
```

`DATABASE_URL` debe apuntar a la base que utilizará la aplicación. Mantén
`sslmode=require` al conectar con Neon. No publiques ni compartas el archivo
`.env`.

Aplica el esquema y arranca la API:

```powershell
python -m app.db.migrate
python -m app.main
```

La API estará disponible en `http://localhost:3000`. Su endpoint de salud es
`http://localhost:3000/api/health`.

### 2. Configurar el Frontend

En otra terminal de PowerShell:

```powershell
Set-Location .\Frontend
npm install
```

Crea `Frontend/.env` con la URL local del Backend:

```dotenv
VITE_API_URL=http://localhost:3000/api
```

Inicia Vite:

```powershell
npm run dev
```

Abre la dirección que Vite indique en la terminal, normalmente
`http://localhost:5173`.

## Configuración de Mercado Pago

Configura estas variables en `Backend/.env` para habilitar el checkout:

| Variable | Descripción |
| --- | --- |
| `MERCADOPAGO_ENVIRONMENT` | `sandbox` para pruebas o `production` para pagos reales. |
| `MERCADOPAGO_ACCESS_TOKEN` | Token privado de la aplicación de Mercado Pago. |
| `MERCADOPAGO_WEBHOOK_SECRET` | Secreto de firma configurado para validar notificaciones. |
| `MERCADOPAGO_WEBHOOK_URL` | URL pública HTTPS del webhook, terminada en `/api/payments/mercadopago/webhook`. |

El Backend calcula el precio y verifica el inventario; el navegador no recibe el
token privado ni procesa los datos de la tarjeta. Para las pruebas usa las
credenciales y cuentas de prueba de Mercado Pago. En producción, configura los
webhooks de pagos con la URL y el secreto correspondientes.

## Usuarios administradores

Para asignar administradores, añade los correos correspondientes a
`ADMIN_EMAILS` en el entorno del Backend, separados por comas. Las cuentas
deben existir previamente. El registro público siempre crea cuentas de cliente
y no permite elegir un rol administrativo.

El rol `admin` puede gestionar usuarios, roles y productos, además de consultar
pedidos. El rol `employee` puede gestionar productos según sus permisos. Los
permisos iniciales se definen en `Backend/app/db/schema.sql`.

## Pedidos administrativos

La pestaña **Pedidos** del panel lista hasta 500 pedidos recientes con el
cliente, correo, fecha, estado, total y productos comprados. La API
`GET /api/admin/orders` requiere el permiso `orders:read`, incluido para el rol
`admin` en el esquema.

Después de actualizar el Backend, aplica cualquier cambio de esquema contra la
misma base de datos que usa la aplicación:

```powershell
Set-Location .\Backend
python -m app.db.migrate
```

Al desplegar, asegúrate de que `DATABASE_URL` apunte a la base de producción.
Después de otorgar permisos nuevos, cierra y vuelve a iniciar sesión para que
el panel cargue los permisos actualizados.

## Despliegue en Render

Despliega el Backend y el Frontend como servicios separados.

### Backend

- **Root Directory:** `Backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Configura las variables de entorno necesarias, especialmente `DATABASE_URL`,
  `FRONTEND_ORIGIN` y `FRONTEND_URL`.
- Para dominios separados con cookies de sesión, usa HTTPS y configura
  `COOKIE_SECURE=true` y `COOKIE_SAME_SITE=none`.

### Frontend

- **Root Directory:** `Frontend`
- **Build Command:** `npm ci && npm run build`
- **Publish Directory:** `dist`
- Define `VITE_API_URL` con la URL pública del Backend seguida de `/api`.
- Agrega una regla de Rewrite de `/*` a `/index.html` para que las rutas de la
  aplicación funcionen al recargar la página.

Ejecuta `python -m app.db.migrate` contra la base de producción cuando haya
cambios de esquema o permisos. No incluyas credenciales en el código ni en el
repositorio.

## Pruebas y validación

Backend:

```powershell
Set-Location .\Backend
python -m pytest
```

Frontend:

```powershell
Set-Location .\Frontend
npm run lint
npm run build
```

## Documentación de la API

La guía de rutas y configuración del Backend está en
[`Backend/README.md`](./Backend/README.md).
