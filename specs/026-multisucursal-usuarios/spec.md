# Spec 026 — Multi-sucursal con usuarios (tere, tlaquepaque, zapopan y admin)

- Estado: implementada en la rama `feat/026-multisucursal-usuarios` (2026-12-28); pendiente
  aprobación final, despliegue y validación en campo
- Spec activa: no; no fusionar a `master` ni aplicar a producción hasta aprobación del dueño
- Reemplaza a: 019 (sucursales con clave por dispositivo)
- Depende de: 004, 006, 008, 013, 017, 020, 021, 022, 023, 024, 025
- Fecha: 2026-12-27; revisión 2026-12-28

## Contexto y objetivo

El negocio tendrá **3 sucursales** usando **la misma página/PWA**:

| Usuario | Sucursal | Nombre en ticket | Dirección |
|---|---|---|---|
| `tere` | Tere | Tere | Juan Álvarez 1430A |
| `tlaquepaque` | Tlaquepaque | Tlaquepaque | Porvenir 275 (ya existente) |
| `zapopan` | Zapopan | Zapopan | Emiliano Zapata 40 |
| `admin` | Administrador de las 3 | — | — |

Las tres sucursales venden el **mismo catálogo de 36 productos**; solo cambian los precios y
los datos de sucursal del ticket. Las ventas, historiales, precios del día y precios de catálogo
de cada sucursal son **independientes y privados**: `tere` no puede ver ni modificar datos de
`tlaquepaque` o `zapopan`, y viceversa. `admin` puede ver y administrar precios de las tres,
pero no vende.

La spec 019 planteaba un dispositivo fijo con clave por sucursal; esta spec la reemplaza por un
**login de usuario** con sesión, manteniendo la operación sin red después de iniciar sesión.

## Decisiones tomadas por el dueño (2026-12-27/28)

- **D-026-01**: una sola URL/PWA para todas las sucursales; el usuario determina la sucursal.
- **D-026-02**: usuarios iniciales `tere`, `tlaquepaque`, `zapopan` y `admin`; no hay registro
  público ni usuarios adicionales en esta iteración.
- **D-026-03**: direcciones confirmadas (tabla anterior). El ticket imprime el nombre corto de
  la sucursal y su dirección; **no imprime teléfono**.
- **D-026-04**: los 36 productos y sus categorías son compartidos; cada sucursal maneja sus
  precios.
- **D-026-05**: las ventas e historial de cada sucursal son privados; `admin` ve todo.
- **D-026-06**: `admin` es un rol global, no una sucursal.
- **D-026-07**: los datos existentes pasan a `tlaquepaque`; no se borran ventas ni históricos.
- **D-026-08**: `admin` **solo consulta y edita precios**: ve ventas, reportes e historial de
  las 3 sucursales y edita precios de catálogo y del día. No cobra, no imprime tickets de venta,
  no anula ventas y no usa la base local de una sucursal.
- **D-026-09**: cada sucursal opera normalmente con un dispositivo principal y puede tener un
  suplente (hasta dos) para falla o reemplazo. Cada dispositivo inicia sesión con el usuario de
  su sucursal y tiene su propio almacenamiento local; no se implementa operación simultánea
  coordinada entre dispositivos (spec 010). Un suplente puede restaurar un respaldo **de la
  misma sucursal** y consultar ventas sincronizadas; las ventas offline del principal no se
  transfieren automáticamente si el equipo falla.
- **D-026-10**: Tere y Zapopan arrancan con una **copia de los precios vigentes de Tlaquepaque**
  al momento de la migración; después cada sucursal edita los suyos.
- **D-026-11**: restaurar un respaldo de otra sucursal está **bloqueado**; no hay fusión entre
  sucursales. Solo se restaura en su propia sucursal; `admin` no restaura datos locales.
- **D-026-12**: la constitución fue enmendada y ratificada por el dueño (v1.1, 2026-12-28) para
  autorizar multi-sucursal y autenticación con roles de sucursal/admin bajo esta spec.
- **D-026-13** (política técnica de sesión/offline): el login inicial requiere red; la sesión de
  servidor dura 30 días y se crea una por dispositivo/login. Sin red se puede seguir cobrando
  con la sesión local ya iniciada aunque el token haya vencido; al recuperar red, una sesión
  vencida o revocada pausa el envío y pide re-login de la misma sucursal. Cerrar sesión borra el
  token pero no los datos locales; si se cierra sesión sin red, se requiere login online para
  volver a cobrar.
- **D-026-14**: las contraseñas y sesiones se administran con un script seguro fuera de la app
  (alta/reset); cambiar contraseña desde la interfaz queda fuera de alcance. Un reset revoca las
  sesiones del usuario.
- **D-026-15**: al desplegar esta spec se cierran las rutas abiertas temporalmente por 021 y se
  retira el uso de `DEVICE_KEY`; todas las rutas de negocio exigen sesión.

## Requisitos funcionales (EARS)

### Autenticación y sesión

- **RF-026-01**: LA PWA muestra un login con usuario y contraseña; el primer login requiere red,
  guarda la sesión local, permite cerrar sesión y muestra usuario y sucursal activos.
- **RF-026-02**: `tere` queda ligado a `tere`, `tlaquepaque` a `tlaquepaque`, `zapopan` a
  `zapopan` y `admin` al rol global.
- **RF-026-03**: LAS CONTRASEÑAS se guardan con hash scrypt (`hashlib`, sin dependencias nuevas)
  y las sesiones usan tokens opacos aleatorios almacenados como hash en el servidor, con
  vencimiento de 30 días y revocación por logout/reset; nunca se guardan contraseñas ni tokens
  en el repo, el bundle o los logs.
- **RF-026-04**: EL LOGIN limita intentos fallidos de forma compartida entre procesos mediante
  PostgreSQL y responde 401 genérico sin revelar si el usuario existe; todas las rutas de
  negocio exigen sesión válida (solo `/health` y `/auth/login` son públicas; `/docs`, `/redoc` y
  `/openapi.json` no exponen datos de negocio y pueden deshabilitarse en producción).
- **RF-026-05**: AL CERRAR SESIÓN se borra el token del dispositivo, pero no se borran ventas,
  pendientes, cortes, hojas ni respaldos locales.
- **RF-026-18**: CUANDO una sesión venza o sea revocada, la PWA no enviará solicitudes
  autenticadas ni outbox hasta tener una sesión válida de la sucursal correspondiente; los
  tickets locales siguen disponibles y no se reasignan.
- **RF-026-19**: SIN RED, la PWA permite cobrar con una sesión local activa ya iniciada (no
  cerrada) conforme a D-026-13, aunque el token haya vencido; la venta queda en la sucursal
  inmutable del outbox y se sincroniza al volver la red y renovar la sesión de esa misma
  sucursal.

### Aislamiento por sucursal e idempotencia

- **RF-026-06**: EL SERVIDOR deriva la sucursal de la sesión; un usuario de sucursal no puede
  leer, crear ni modificar ventas, precios, precios del día, reportes o historial de otra
  sucursal aunque cambie IDs en la petición. `admin` puede consultar todas o filtrar por una.
- **RF-026-07**: `GET /catalog`, `/daily-prices`, `/sync`, `/sales` y `/reports/daily` quedan
  limitados a la sucursal de la sesión. Para `admin`: `/sales` y `/reports/daily` aceptan
  `branch_id` opcional (ausente = consolidado); `/catalog`, `/admin/catalog`, `/daily-prices` y
  toda escritura exigen `branch_id` explícito y válido.
- **RF-026-08**: LOS PRECIOS de catálogo y las hojas diarias se guardan por sucursal; cada
  sucursal edita solo lo suyo y `admin` puede editar cualquier sucursal con destino explícito.
- **RF-026-09**: LAS VENTAS, precios y hojas diarias existentes se asignan a `tlaquepaque`; Tere
  y Zapopan se inicializan con copia de los precios vigentes de Tlaquepaque en la migración.
- **RF-026-24**: `client_order_uuid` sigue siendo único globalmente; un reenvío de la misma
  sucursal devuelve la venta existente sin duplicar efectos. Un UUID existente de otra sucursal
  se rechaza con error genérico sin revelar ni reasignar la venta.

### Operación local-first y dispositivos

- **RF-026-10**: DESPUÉS de iniciar sesión, la venta funciona sin red y el ticket guarda una
  identidad de sucursal inmutable; el outbox solo se envía con una sesión válida de esa misma
  sucursal. La sucursal no se toma de un selector mutable ni cambia al iniciar sesión con otro
  usuario.
- **RF-026-11**: LOS DATOS LOCALES de cada sucursal se aíslan en una base Dexie separada por
  sucursal; un usuario de otra sucursal no ve tickets, cortes, hojas, outbox ni historial locales
  ajenos mediante los flujos de la PWA. Es aislamiento funcional, no cifrado frente a acceso
  técnico al dispositivo; `admin` no abre bases locales de sucursales.
- **RF-026-12**: LA ACTUALIZACIÓN de la PWA no borra ventas pendientes, cortes, hojas ni
  historial locales; la base existente se migra a `tlaquepaque` conservando todas las tablas y
  trabajos de impresión, y la base anterior no se elimina hasta validar la copia.
- **RF-026-13**: EL TICKET imprime «Pollería El Wero», el nombre corto y la dirección de la
  sucursal de la venta, sin teléfono; solo usuarios de sucursal emiten tickets de venta.
- **RF-026-14**: EL RESPALDO identifica la sucursal; restaurar un respaldo de otra sucursal se
  bloquea sin fusionar datos. La restauración de la misma sucursal se permite (incluido un
  dispositivo suplente); `admin` no restaura datos locales.
- **RF-026-22**: UNA SUCURSAL puede operar con un dispositivo principal y un suplente; cada
  login crea una sesión independiente del mismo usuario de sucursal. No hay registro de
  dispositivos ni límite duro de sesiones en esta iteración; un reset de contraseña revoca las
  sesiones del usuario. El suplente no comparte Dexie, cortes ni pendientes offline con el
  principal.
- **RF-026-23**: `admin` no crea ventas, no sincroniza outbox, no anula ventas y no usa Dexie ni
  impresión de tickets; su interfaz es solo de consulta y edición de precios contra el backend.

### Administrador

- **RF-026-15**: `admin` tiene una vista general con ventas, tickets, historial y reportes de
  las 3 sucursales y puede filtrar por `tere`, `tlaquepaque`, `zapopan` o ver el consolidado.
- **RF-026-16**: `admin` puede consultar y editar precios de catálogo y precios del día de
  cualquier sucursal; cada escritura exige y registra la sucursal seleccionada.
- **RF-026-17**: UN USUARIO de sucursal no ve el selector global ni datos consolidados; su
  sesión solo muestra su propia sucursal.
- **RF-026-20**: `admin` no puede cobrar bajo ninguna circunstancia; no tiene selector de cobro
  ni acciones de venta en la interfaz, y el backend rechaza sus intentos de vender, sincronizar
  o anular.
- **RF-026-21**: LA VISTA de `admin` no muestra cortes de caja locales no sincronizados; solo
  presenta reportes remotos de ventas. Sincronizar cortes de caja queda fuera de alcance.

## Modelo propuesto

| Tabla / dato | Cambio |
|---|---|
| `branches` | Nueva: `id`/`slug` (`tere`, `tlaquepaque`, `zapopan`), `name` corto, `address`, `active`; `phone` opcional no impreso |
| `users` | Nueva: `id`, `username` único normalizado, `password_hash`, `role` (`branch`/`admin`), `branch_id` nullable, `active`; check: branch exige `branch_id`, admin lo exige nulo |
| `sessions` | Nueva: `id`, `token_hash` único, `user_id`, `created_at`, `expires_at`, `revoked_at` |
| `login_throttle` | Nueva: clave derivada del usuario normalizado, `failed_count`, `window_started_at`, `locked_until`; conteo atómico compartido |
| `products`, `categories` | Permanecen globales y compartidos; no se crean copias por sucursal |
| `product_prices` | Agregar `branch_id` obligatorio; unicidad por `(branch_id, product_id, tier)` y un solo default por `(branch_id, product_id)` |
| `catalog_meta` | Pasar a una fila por sucursal: `branch_id` PK, `updated_at`; cambios de precio actualizan solo su sucursal; cambios globales de producto/categoría actualizan todas |
| `sales` | Agregar `branch_id` obligatorio; ventas actuales → `tlaquepaque`; índice por `(branch_id, business_date)` |
| `sale_lines` | Sin cambio; se accede a ellas a través de la venta y su sucursal |
| `daily_prices` | Agregar `branch_id` obligatorio a la PK; filas actuales → `tlaquepaque`; PK `(branch_id, business_date, product_id)` |
| `/auth/*` | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Rutas de negocio | Filtradas por sucursal de sesión; `admin` solo lectura global/filtrada y edición de precios con `branch_id` explícito |
| PWA | Login, sesión local, base Dexie `polleria:<slug>`, shell de admin sin venta/carrito/impresión/respaldo local |
| `encoder.ts` | Nombre corto y dirección de la sucursal de la venta en el encabezado |

## Reglas de seguridad

- Toda consulta y escritura se autoriza en el backend; nunca se confía en `branch_id` de un
  usuario de sucursal. Si un usuario de sucursal envía `branch_id`, se rechaza con 403.
- La matriz de permisos del plan cubre todas las rutas actuales; no basta proteger solo las
  rutas enumeradas aquí.
- Para cada escritura de `admin`, el servidor valida rol, `branch_id` objetivo y existencia de
  la sucursal; nunca acepta un destino implícito.
- Contraseñas: scrypt de `hashlib` con parámetros concretos definidos en el plan; tokens:
  `secrets.token_urlsafe(32)` y hash SHA-256 en `sessions`; solo HTTPS.
- El rate limit de login se guarda en PostgreSQL para funcionar entre procesos/instancias; se
  aplica igual a usuarios existentes e inexistentes y responde genérico.
- El backend usa un rol de servicio de base de datos; la frontera de confianza es la API. RLS y
  privilegios se revisan para todas las tablas con `branch_id`, manteniendo `anon` y
  `authenticated` sin permisos; cada consulta lleva filtro obligatorio y pruebas cruzadas.
- `client_order_uuid` conserva idempotencia y no permite leer ni reasignar ventas de otra
  sucursal.
- Cada venta/outbox local conserva su sucursal de origen; el sincronizador pausa registros que
  no coincidan con la sesión válida de esa sucursal.
- Las bases Dexie separadas evitan cruces accidentales en la app, pero no cifran los datos ante
  acceso técnico al dispositivo; la spec no promete protección criptográfica local.
- Las rutas abiertas de 021 y `DEVICE_KEY` se retiran al finalizar el despliegue de esta spec;
  021 fase B se sustituye por las sesiones de usuario.
- Los datos de una sucursal no aparecen en respuestas de error, reportes ni búsquedas de otra.
- Las contraseñas iniciales y resets se configuran fuera del repo (script/entorno seguro); no
  hay registro público ni UI de gestión de usuarios/contraseñas en esta iteración.

## Decisiones cerradas en la revisión (2026-12-28)

- [x] Direcciones: Tere en Juan Álvarez 1430A, Tlaquepaque en Porvenir 275, Zapopan en Emiliano
  Zapata 40. Nombres de ticket: Tere, Tlaquepaque, Zapopan; sin teléfono.
- [x] `admin` solo consulta y edita precios; no cobra ni imprime tickets.
- [x] Dispositivos: principal y suplente por sucursal (hasta dos), sin operación simultánea
  coordinada; el suplente se usa para falla o reemplazo.
- [x] Precios iniciales de Tere y Zapopan: copia de los actuales de Tlaquepaque.
- [x] Restauración entre sucursales: bloqueada; solo misma sucursal.
- [x] Política de sesión/offline: D-026-13; gestión de contraseñas por script seguro (D-026-14).
- [x] Enmienda constitucional ratificada (v1.1, 2026-12-28).
- [x] Cierre de rutas abiertas de 021 y retiro de `DEVICE_KEY` al desplegar la versión
  autenticada.

## Fuera de alcance

- Operación simultánea coordinada de dos dispositivos de la misma sucursal en tiempo real,
  cortes compartidos o transferencia automática de datos locales entre dispositivos (spec 010).
- Catálogos con productos distintos por sucursal.
- Inventario, transferencias entre sucursales, facturación o nómina.
- Registro público de usuarios, recuperación de contraseña por correo o UI de gestión de
  usuarios/contraseñas.
- Sincronizar cortes de caja locales al backend.
- Cifrado de la base local frente a acceso técnico al dispositivo.
