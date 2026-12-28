# Spec 026 — Multi-sucursal con usuarios (tere, tlaquepaque, zapopan y admin)

- Estado: en revisión (2026-12-27); no implementar hasta aprobación del dueño
- Spec activa: no
- Reemplaza a: 019 (sucursales con clave por dispositivo)
- Depende de: 004, 006, 008, 013, 017, 020, 021, 022, 023, 024, 025
- Fecha: 2026-12-27

## Contexto y objetivo

El negocio tendrá **3 sucursales** usando **la misma página/PWA**:

| Usuario | Sucursal | Dirección |
|---|---|---|
| `tere` | Tere (Santa Tere) | Juan Álvarez 1430A |
| `tlaquepaque` | Tlaquepaque | Porvenir 275 (ya existente) |
| `zapopan` | Zapopan | Emiliano Zapata 40 |
| `admin` | Administrador de las 3 | — |

Las tres sucursales venden el **mismo catálogo de 36 productos**; solo cambian los precios y
la dirección del ticket. Las ventas, historiales, precios del día y precios de catálogo de cada
sucursal deben ser **independientes y privados**: `tere` no puede ver ni modificar datos de
`tlaquepaque` o `zapopan`, y viceversa. `admin` puede ver y administrar las tres.

La spec 019 planteaba un dispositivo fijo con clave por sucursal; esta spec la reemplaza por un
**login de usuario** con sesión, manteniendo el requisito de operar sin red después de iniciar
sesión.

## Decisiones tomadas por el dueño

- **D-026-01**: una sola URL/PWA para todas las sucursales; el usuario determina la sucursal.
- **D-026-02**: usuarios iniciales `tere`, `tlaquepaque`, `zapopan` y `admin`.
- **D-026-03**: `tlaquepaque` ya existe y conserva la dirección «Porvenir 275»; `tere` usa
  «Juan Álvarez 1430A» y `zapopan` usa «Emiliano Zapata 40».
- **D-026-04**: los 36 productos son compartidos; cada sucursal maneja sus precios.
- **D-026-05**: las ventas e historial de cada sucursal son privados; `admin` ve todo.
- **D-026-06**: `admin` es un rol global, no una sucursal.
- **D-026-07**: los datos existentes pasan a `tlaquepaque`; no se borran ventas ni históricos.

## Requisitos funcionales (EARS)

### Autenticación y sesión

- **RF-026-01**: LA PWA muestra un login con usuario y contraseña; al autenticar guarda una
  sesión local, permite cerrar sesión y muestra el usuario/sucursal activos.
- **RF-026-02**: `tere` queda ligado a la sucursal `tere`, `tlaquepaque` a `tlaquepaque`,
  `zapopan` a `zapopan` y `admin` al rol global.
- **RF-026-03**: LAS CONTRASEÑAS se almacenan hasheadas (scrypt/PBKDF2) y las sesiones usan
  tokens aleatorios con vencimiento y revocación; nunca se guardan contraseñas ni tokens en el
  repo, el bundle o los logs.
- **RF-026-04**: EL LOGIN limita intentos fallidos y responde 401 sin revelar si el usuario
  existe; todas las rutas de negocio exigen sesión (excepto `/health` y `/auth/login`).
- **RF-026-05**: AL CERRAR SESIÓN se borra el token del dispositivo, pero no se borran ventas,
  pendientes ni respaldos locales.

### Aislamiento por sucursal

- **RF-026-06**: EL SERVIDOR deriva la sucursal de la sesión; un usuario de sucursal no puede
  leer, crear ni modificar ventas, precios, precios del día, reportes o historial de otra
  sucursal aunque cambie IDs en la petición. `admin` puede consultar todas o filtrar por una.
- **RF-026-07**: `GET /catalog`, `/daily-prices`, `/sync`, `/sales` y `/reports/daily` quedan
  limitados a la sucursal de la sesión; `admin` recibe un selector de sucursal o el parámetro
  `branch_id` para ver el consolidado.
- **RF-026-08**: LOS PRECIOS de catálogo y las hojas diarias se guardan por sucursal; cada
  sucursal edita solo lo suyo y `admin` puede editar cualquier sucursal.
- **RF-026-09**: LAS VENTAS actuales, precios y hojas diarias existentes se asignan a
  `tlaquepaque`; las sucursales nuevas arrancan con copia de los precios vigentes de
  `tlaquepaque` (o de la semilla si el dueño lo decide).

### Operación local-first

- **RF-026-10**: DESPUÉS de iniciar sesión una vez, la venta funciona sin red y el ticket se
  guarda localmente con la sucursal activa; al recuperar conexión el outbox se envía con la
  sesión de esa sucursal.
- **RF-026-11**: LOS DATOS LOCALES de cada sucursal quedan aislados en el dispositivo: un
  usuario de otra sucursal no ve tickets, cortes, hojas de precios, outbox ni historial local
  ajenos.
- **RF-026-12**: LA ACTUALIZACIÓN de la PWA no borra ventas pendientes, cortes, hojas ni
  historial locales; el dispositivo existente conserva sus datos como `tlaquepaque`.
- **RF-026-13**: EL TICKET imprime el nombre «Pollería El Wero» y la dirección de la sucursal
  de la sesión; `admin` no imprime tickets de venta.
- **RF-026-14**: EL RESPALDO identifica la sucursal; restaurar un respaldo de otra sucursal se
  bloquea o exige confirmación explícita de `admin`.

### Administrador

- **RF-026-15**: `admin` tiene una vista general con ventas, tickets, historial y reportes de
  las 3 sucursales y puede filtrar por `tere`, `tlaquepaque`, `zapopan` o ver el consolidado.
- **RF-026-16**: `admin` puede consultar y editar precios de catálogo y precios del día de
  cualquier sucursal; los cambios quedan asociados a la sucursal seleccionada.
- **RF-026-17**: UN USUARIO de sucursal no ve el selector global ni datos consolidados; su
  sesión solo muestra su propia sucursal.

## Modelo propuesto

| Tabla / dato | Cambio |
|---|---|
| `branches` | Nueva: `id`/`slug` (`tere`, `tlaquepaque`, `zapopan`), `name`, `address`, `phone`, `active` |
| `users` | Nueva: `id`, `username` único, `password_hash`, `role` (`branch`/`admin`), `branch_id` nullable, `active` |
| `sessions` | Nueva: hash del token, `user_id`, `expires_at`, `revoked_at`, `created_at` |
| `product_prices` | Agregar `branch_id` obligatorio; unicidad y default por sucursal |
| `catalog_meta` | Versión de catálogo por sucursal |
| `sales` | Agregar `branch_id` obligatorio; ventas actuales → `tlaquepaque`; índice por sucursal y fecha |
| `daily_prices` | Agregar `branch_id` obligatorio; las filas actuales → `tlaquepaque` |
| `/auth/*` | Login, logout y sesión actual |
| `/sync`, `/sales`, `/reports/daily`, `/daily-prices`, `/catalog`, `/admin/*` | Filtrados por sucursal de la sesión; `admin` con selector/parámetro |
| PWA | Pantalla de login, sesión local, selector de sucursal para admin, base local por sucursal |
| `encoder.ts` | Dirección de la sucursal activa en el encabezado |

## Reglas de seguridad

- Toda consulta y escritura se autoriza en el backend; nunca se confía en un `branch_id`
  enviado por el cliente para usuarios de sucursal.
- `admin` puede usar `branch_id` solo porque su rol lo permite; se registra la sucursal
  objetivo en cada escritura.
- Las claves `DEVICE_KEY` y la apertura temporal de la fase A de 021 se retiran al terminar la
  migración; 021 fase B se sustituye por las sesiones de usuario de esta spec.
- Los datos de una sucursal no aparecen en respuestas de error, reportes ni búsquedas de otra.
- Las contraseñas iniciales se configuran fuera del repo (script/entorno seguro) y se recomienda
  cambiarlas; no habrá usuarios adicionales ni registro público en esta iteración.

## Preguntas para revisar antes de implementar

- [x] Direcciones confirmadas: Tere en **Juan Álvarez 1430A**, Tlaquepaque en **Porvenir 275**
  y Zapopan en **Emiliano Zapata 40**.
- [ ] ¿Se imprime algún teléfono en el ticket? ¿Los nombres visibles son «Tere»,
  «Tlaquepaque» y «Zapopan», o «Santa Tere» para la primera?
- [ ] ¿Cada dispositivo queda fijo a una sucursal o cualquier usuario puede entrar desde
  cualquier dispositivo? Si un mismo dispositivo puede cambiar de usuario, ¿aprobamos bases
  locales separadas por sucursal (recomendado) y migrar la base actual a `tlaquepaque`?
- [ ] ¿Las sucursales nuevas arrancan con los precios actuales de `tlaquepaque` o con la lista
  base de la semilla?
- [ ] `admin`: ¿solo consulta y edita precios, o también puede vender/cobrar? ¿Necesita ver los
  cortes de caja de las sucursales, sabiendo que hoy los cortes viven solo en cada dispositivo?
- [ ] ¿Las contraseñas las defines tú en un script/entorno seguro y quieres que se puedan
  cambiar desde la app, o basta con definirlas al desplegar?
- [ ] ¿Confirmas que al activar login se cierran las rutas abiertas del hotfix 021 y se retira
  el uso de `DEVICE_KEY`?

## Fuera de alcance

- Varios usuarios o dispositivos compartiendo la misma sucursal en tiempo real (spec 010).
- Catálogos con productos distintos por sucursal.
- Inventario, transferencias entre sucursales, facturación o nómina.
- Registro público de usuarios o recuperación automática de contraseña por correo.
- Sincronizar cortes de caja locales al backend (se decide en la revisión).
