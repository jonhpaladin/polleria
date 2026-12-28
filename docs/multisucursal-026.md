# Multi-sucursal y usuarios — spec 026

Implementado en la rama `feat/026-multisucursal-usuarios` (2026-12-28). `master` sigue siendo la
versión de producción hasta que el dueño apruebe y haga el corte.

## Qué cambió

- Una sola PWA con **login por usuario**: `tere`, `tlaquepaque`, `zapopan` y `admin`.
- Cada usuario de sucursal solo ve y edita su sucursal; `admin` ve las tres y **solo consulta /
  edita precios** (no cobra, no imprime tickets, no anula y no usa IndexedDB de sucursales).
- Catálogo de 36 productos compartido; **precios y hojas del día por sucursal**.
- Ventas, historial y reportes aislados por sucursal en el backend.
- **Base Dexie por sucursal** (`polleria:tere`, `polleria:tlaquepaque`, `polleria:zapopan`).
  La base histórica `polleria` se copia a `polleria:tlaquepaque` sin borrar la original.
- Ticket y corte imprimen **nombre corto y dirección** de la sucursal; sin teléfono.
- Respaldo JSON con sucursal; restaurar un respaldo de otra sucursal se bloquea.
- Se retiran las rutas abiertas de la fase A de 021, el formulario de clave del local y
  `DEVICE_KEY`/`ADMIN_KEY`.

## Sucursales

| Usuario | Sucursal | Dirección | Base local |
|---|---|---|---|
| `tere` | Tere | Juan Álvarez 1430A | `polleria:tere` |
| `tlaquepaque` | Tlaquepaque | Porvenir 275 | `polleria:tlaquepaque` |
| `zapopan` | Zapopan | Emiliano Zapata 40 | `polleria:zapopan` |
| `admin` | Administrador global | — | sin Dexie |

Cada sucursal puede operar con un dispositivo principal y un suplente. El suplente no recibe
automáticamente ventas pendientes, cortes ni hojas locales del principal; puede restaurar un
respaldo JSON de la misma sucursal y consultar ventas sincronizadas.

## Backend

### Autenticación

- `POST /auth/login` con `{ "username", "password" }` devuelve `token`, `expires_at` y `user`
  (con `branch` para usuarios de sucursal; `null` para admin).
- `POST /auth/logout` revoca la sesión; `GET /auth/me` devuelve la identidad actual.
- El cliente envía `Authorization: Bearer <token>`.
- Contraseñas con `hashlib.scrypt` (N=2^15, r=8, p=1, sal 16, clave 32; `maxmem=64 MB`).
- Tokens aleatorios de 32 bytes (`secrets.token_urlsafe`); en `sessions` se guarda solo su
  SHA-256. Vencimiento fijo de 30 días; logout y reset de contraseña revocan sesiones.
- Límite de login en PostgreSQL (`login_throttle`): 5 fallos por usuario normalizado en 15
  minutos y bloqueo de 15 minutos; se aplica igual a usuarios inexistentes. El conteo es
  atómico entre procesos (insert con `ON CONFLICT DO NOTHING` + lock de fila).
- `POST /auth/login` responde 401 genérico; 429 cuando está bloqueado.

### Autorización y matriz

| Ruta | Usuario de sucursal | `admin` |
|---|---|---|
| `GET /health`, `POST /auth/login` | público | público |
| `GET /auth/me`, `POST /auth/logout` | sesión propia | sesión propia |
| `GET /catalog` | su sucursal | requiere `branch_id` |
| `GET/PUT /daily-prices/{fecha}` | su sucursal | requiere `branch_id` |
| `POST /sync` | su sucursal | 403 |
| `GET /sales` | su sucursal | todas o `branch_id` opcional |
| `POST /sales/{uuid}/void` | venta de su sucursal | 403 |
| `GET /reports/daily` | su sucursal | todas o `branch_id` opcional |
| `GET /admin/catalog` | su sucursal (incluye inactivos) | requiere `branch_id` |
| `PUT /admin/products/{id}` | solo precios de su sucursal | precios y estado global; `branch_id` obligatorio |

- Un usuario de sucursal que envíe `branch_id` recibe **403**; la sucursal siempre sale de la
  sesión, nunca del cliente.
- Un `client_order_uuid` reenviado a otra sucursal responde **409** genérico y no revela ni
  reasigna la venta original.
- Solo `admin` puede cambiar `active` de un producto (estado global compartido).

### Datos

Migración `0006_multisucursal`:

- Nuevas tablas: `branches`, `users`, `sessions`, `login_throttle`.
- `product_prices.branch_id` obligatorio; unicidad por `(branch_id, product_id, tier)` y un
  default por `(branch_id, product_id)`. Las filas existentes son de Tlaquepaque y se copian a
  Tere y Zapopan.
- `catalog_meta` pasa de fila única a `branch_id` PK + `updated_at`: cambios de precio
  actualizan solo su sucursal; cambios globales actualizan todas.
- `sales.branch_id` obligatorio; filas actuales → Tlaquepaque; índice por
  `(branch_id, business_date)`. `sale_lines` no cambia.
- `daily_prices` con PK `(branch_id, business_date, product_id)`; filas actuales → Tlaquepaque.
- RLS activo en las tablas nuevas; `anon`/`authenticated` sin permisos; `polleria_api` recibe
  permisos y política igual que el resto.

**Downgrade seguro:** `alembic downgrade 0005_daily_prices` se niega si existen ventas, precios
u hojas de otra sucursal, o usuarios/sesiones. Después del corte, el rollback es restaurar el
respaldo previo de Supabase; no ejecutes un downgrade destructivo.

## Frontend

### Sesión y operación sin red

- El login se guarda en `localStorage` (`polleria.session`). La PWA exige sesión para montar
  la app de sucursal o la de admin.
- `useCatalog`, sincronización, precios del día, reportes e historial envían Bearer y consultan
  la sesión.
- **Política offline:** sin red se puede cobrar con la sesión local ya iniciada aunque el token
  haya vencido (la venta no espera red). Al volver la red, si el token venció o fue revocado, la
  PWA pausa las solicitudes y el outbox, muestra el aviso «La sesión venció…» y pide iniciar
  sesión de nuevo con la misma sucursal. Los tickets y pendientes no se borran ni se reasignan.
- Cerrar sesión borra el token local, pero no tickets, outbox, cortes, hojas ni respaldos.
  Cerrar sesión sin red obliga a un login online para volver a cobrar.
- `password reset` y alta de usuarios se hacen por script; no hay UI de gestión de usuarios.

### Bases locales y migración

- Al entrar como Tlaquepaque se ejecuta `migrateLegacyDb()`: copia `categories`, `products`,
  `meta`, `dailyPrices`, `tickets`, `outbox`, `cashCuts` y `printJobs` de `polleria` a
  `polleria:tlaquepaque`. Usa `bulkAdd` solo de filas ausentes, marca
  `meta["legacy-migration"]` y **no borra la base vieja**.
- Cada ticket/outbox nuevos guardan `branchId` inmutable si la base tiene nombre de sucursal;
  los registros históricos sin `branchId` se tratan como Tlaquepaque. El sincronizador solo
  drena pendientes de la sucursal de la sesión.
- La separación de Dexie es aislamiento funcional de la app, **no cifrado** ante acceso técnico
  al dispositivo. `admin` no abre ninguna base local.
- Los administradores ven un shell propio: Resumen remoto, Historial remoto, Precios del día
  remotos y Catálogo/precios por sucursal. No hay Venta, Carrito, impresión, anulación, respaldo
  local ni cortes locales.

### Ticket y respaldo

- `encoder.ts` recibe `branchName`/`branchAddress` desde la sesión de sucursal. Los valores por
  defecto («Tlaquepaque», «Porvenir 275») mantienen compatibles los tests y tickets históricos.
- El respaldo incluye `branchId` (los anteriores se consideran Tlaquepaque). `restoreBackup`
  lanza `BackupBranchMismatchError` si el respaldo es de otra sucursal; la restauración de la
  misma sucursal sigue siendo aditiva y no pisa datos existentes.

## Runbook de despliegue (cuando el dueño apruebe)

> No ejecutes esto contra producción desde `master` sin respaldo ni aprobación. Todo el código
> nuevo vive en la rama `feat/026-multisucursal-usuarios`.

1. **Preparación**
   - Sincroniza las ventas pendientes actuales de Tlaquepaque desde las tablets.
   - Respalda Supabase (`pg_dump` o backup del panel) y descarga un respaldo JSON de cada
     dispositivo.
   - Verifica que no haya ventas pendientes en el otro dispositivo/productivo.
2. **Migración y backend**
   - Aplica la migración con la conexión de administrador:
     `cd backend && alembic upgrade head` (en Windows con el venv:
     `.venv/Scripts/python.exe -m alembic upgrade head`).
   - Despliega el backend de la rama (no necesita `DEVICE_KEY` ni `ADMIN_KEY`; puedes retirarlas
     de Render después del corte).
3. **Usuarios** (sin guardar contraseñas en el repo; usa `POLLERIA_USER_PASSWORD` o la consola):
   ```bash
   cd backend
   python -m app.scripts.manage_users --username tere --role branch --branch tere
   python -m app.scripts.manage_users --username tlaquepaque --role branch --branch tlaquepaque
   python -m app.scripts.manage_users --username zapopan --role branch --branch zapopan
   python -m app.scripts.manage_users --username admin --role admin
   ```
   Un reset de contraseña revoca las sesiones del usuario.
4. **PWA**
   - Despliega la PWA de la rama y fuerza recarga/actualización del service worker en cada
     tablet. La PWA vieja puede cobrar offline en la ventana mínima, pero no sincronizar hasta
     actualizar e iniciar sesión.
   - Inicia sesión con los cuatro usuarios. La base histórica de la tablet de Tlaquepaque debe
     abrirse como `polleria:tlaquepaque` con los mismos tickets/pendientes.
5. **Verificación**
   - `tere` no ve ventas/precios de `tlaquepaque` ni `zapopan`; viceversa.
   - `admin` ve las tres y solo edita precios; `/sync` y anular le responden 403.
   - Venta offline en una sucursal, reconectar, verificar sync y que el UUID de otra sucursal
     responde 409.
   - Ticket con nombre corto/dirección correctos; respaldo propio restaura y el ajeno se bloquea.
   - Corte local e historial siguen funcionando; admin no muestra cortes locales.

## Rollback

- Antes del corte: `alembic downgrade 0005_daily_prices` (la guarda impide perder datos
  multisucursal o usuarios/sesiones).
- Después del corte: restaura el respaldo de Supabase previo y vuelve a desplegar la versión
  anterior de backend y PWA. Los tickets pendientes en tablets no se borran; la base
  `polleria:tlaquepaque` queda intacta para reintentar.
