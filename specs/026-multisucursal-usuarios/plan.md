# Plan 026 — Multi-sucursal con usuarios (en revisión)

> Decisiones cerradas el 2026-12-28 (spec y constitución v1.1). Implementado en la rama
> `feat/026-multisucursal-usuarios`; no fusionar a `master` ni desplegar hasta la aprobación
> final del dueño. Runbook: `docs/multisucursal-026.md`.

## Arquitectura

- **URL única**: la misma PWA en Cloudflare Pages; el login devuelve usuario, rol y sucursal.
- **Sesión**: token opaco `secrets.token_urlsafe(32)`, solo por HTTPS en
  `Authorization: Bearer`; el backend guarda su SHA-256 en `sessions`. Cada login crea una
  sesión independiente con vencimiento fijo de 30 días; logout y reset de contraseña la
  revocan; no hay rotación automática en esta iteración.
- **Contraseñas**: `hashlib.scrypt` (N=2^15, r=8, p=1; sal de 16 bytes, clave de 32 bytes) con
  parámetros guardados en el hash; sin dependencias nuevas. Sin credenciales en repo, logs ni
  respuestas.
- **Rate limit**: tabla `login_throttle` en PostgreSQL con actualización atómica: 5 intentos
  fallidos por usuario normalizado en 15 minutos y bloqueo de 15 minutos; se aplica también a
  usuarios inexistentes para no revelar existencia. Respuesta genérica 401/429.
- **Autorización**: matriz de permisos del plan aplicada con dependencias de ruta; la sucursal
  del usuario sale de la sesión en el backend. Admin usa `branch_id` explícito para catálogo,
  hojas diarias, precios y escrituras; para ventas/reportes puede omitirlo (consolidado).
- **Admin**: rol global de solo consulta y edición de precios. No vende, no sincroniza, no
  anula, no abre Dexie de sucursal, no imprime tickets y no restaura respaldos locales.
- **Datos compartidos**: `products` y `categories` son globales. `product_prices`, `sales` y
  `daily_prices` llevan `branch_id`; `sale_lines` sigue ligado a la venta.
- **`catalog_meta`**: una fila por sucursal (`branch_id` PK, `updated_at`). Un cambio de precio
  actualiza solo la sucursal afectada; un cambio global de producto/categoría actualiza todas.
  El catálogo por sucursal usa su marca de tiempo para refrescar la PWA.
- **Idempotencia**: `client_order_uuid` sigue siendo PK global; el sync de sucursal solo acepta
  UUID nuevos o existentes de su misma sucursal. Un UUID de otra sucursal devuelve 409 genérico
  sin datos ni reasignación.
- **Local-first**: cada venta y entrada del outbox conserva la sucursal de origen inmutable. El
  sincronizador solo envía registros con sesión válida de esa sucursal; si cambia o expira, los
  deja pendientes. Sin red se puede cobrar con la sesión local ya iniciada según D-026-13.
- **Dispositivos**: cada sucursal puede usar un principal y un suplente; cada dispositivo tiene
  su propio IndexedDB/Dexie y su propia sesión. No se implementa coordinación simultánea,
  cortes compartidos ni transferencia automática de pendientes; un suplente restaura un
  respaldo JSON de la misma sucursal si necesita recuperar datos locales.
- **Dexie**: una base por sucursal (`polleria:tere`, `polleria:tlaquepaque`,
  `polleria:zapopan`). Al primer login de Tlaquepaque se copia la base actual `polleria` a
  `polleria:tlaquepaque` conservando tickets, outbox, cortes, precios, historial y trabajos de
  impresión; la base vieja no se borra hasta validar la copia. El acceso debe cerrar y abrir
  explícitamente la base activa (no dejar singleton de `getDb()` apuntando a otra sucursal).
- **Privacidad local**: las bases separadas son aislamiento funcional dentro de la PWA, no
  cifrado ante acceso técnico al dispositivo. Admin nunca abre bases locales de sucursales.
- **Cortes**: siguen siendo locales por dispositivo. Admin solo ve ventas/reportes remotos; no
  se presentan cortes locales como consolidados.
- **Despliegue**: no hay ventana legacy abierta. Antes del corte se sincronizan pendientes y se
  respaldan Supabase y los dispositivos; al desplegar se activa auth en backend y se actualiza
  la PWA, se fuerza recarga y se inicia sesión en cada equipo. El cliente viejo puede seguir
  cobrando offline durante la ventana mínima, pero no sincroniza hasta actualizar; sus tickets
  locales no se pierden.
- **Rollback**: la migración `0006` solo permite downgrade antes del corte o cuando no existan
  datos de más de una sucursal; después del corte el rollback es restaurar el respaldo previo
  de Supabase. Nunca se ejecuta un downgrade destructivo silencioso.

## Matriz de permisos

| Ruta | Público | Usuario de sucursal | `admin` |
|---|---|---|---|
| `GET /health` | Sí | Sí | Sí |
| `POST /auth/login` | Sí | — | — |
| `POST /auth/logout`, `GET /auth/me` | No | Sesión propia | Sesión propia |
| `GET /catalog` | No | Solo su sucursal; sin `branch_id` | `branch_id` obligatorio |
| `GET/PUT /daily-prices/{fecha}` | No | Solo su sucursal | `branch_id` explícito obligatorio |
| `POST /sync` | No | Solo su sucursal | 403 |
| `GET /sales` | No | Solo su sucursal | Todas o `branch_id` opcional |
| `POST /sales/{uuid}/void` | No | Solo venta de su sucursal | 403 |
| `GET /reports/daily` | No | Solo su sucursal | Todas o `branch_id` opcional |
| `GET /admin/catalog` | No | Solo su sucursal (incluye inactivos) | `branch_id` obligatorio |
| `PUT /admin/products/{id}` | No | Solo precios de su sucursal | `branch_id` explícito obligatorio |
| `/docs`, `/redoc`, `/openapi.json` | Técnicas, deshabilitables en producción | Sin datos de negocio | Sin datos de negocio |

Cualquier usuario de sucursal que envíe `branch_id` recibe 403. Un endpoint no listado se
clasifica antes de implementar; solo las rutas públicas de la tabla quedan sin sesión.

## Fases

### Fase 0 — Decisiones y gobierno (cerrada 2026-12-28)

1. Decisiones de negocio registradas en la spec (admin, dispositivos, precios iniciales,
   ticket, restauración, cierre de 021).
2. `docs/constitution.md` enmendada a v1.1 y ratificada por el dueño (multi-sucursal y auth de
   sucursal/admin permitidas bajo spec 026).
3. Inventario de rutas actuales y matriz de permisos incluidos arriba.

### Fase 1 — Backend, datos y migración

1. Migración `0006_multisucursal`: crear `branches`, `users`, `sessions`, `login_throttle`;
   agregar `branch_id` a `product_prices`, `sales`, `daily_prices`; convertir `catalog_meta` a
   una fila por sucursal; backfill de todo lo existente a `tlaquepaque`; crear filas de Tere y
   Zapopan copiando precios vigentes; constraints e índices compuestos. Downgrade con guarda:
   falla explícitamente si ya hay datos fuera de Tlaquepaque o usuarios/sesiones, en vez de
   borrar información; rollback posterior por respaldo.
2. Mantener `products`/`categories` globales y `sale_lines` ligado a la venta; conservar
   conteos, importes, snapshots, UUID y unicidad de idempotencia.
3. Autenticación: hash scrypt con parámetros acordados, `POST /auth/login`, `POST /auth/logout`,
   `GET /auth/me`, sesiones de 30 días, `login_throttle` compartido y script seguro de
   alta/reset fuera del repo; reset revoca sesiones y nunca imprime secretos.
4. Repositorios y rutas: aplicar la matriz de permisos; filtros obligatorios por sucursal; para
   admin, validar `branch_id` destino en lecturas que lo exigen y en todas las escrituras;
   `/sync` de admin y `void` de admin rechazados; UUID de otra sucursal rechazado sin fuga.
5. Revisar RLS/privilegios de todas las tablas con `branch_id` y documentar la frontera de
   confianza de la API; mantener `anon`/`authenticated` sin permisos.
6. Tests de aislamiento por endpoint, método y payload: IDs manipulados, `branch_id` enviado
   por usuario de sucursal, sync/void de admin, idempotencia cruzada, ventas inactivas,
   reportes y catálogo por sucursal.

### Fase 2 — PWA, admin y operación local

1. Login y sesión local (`useAuth`, `authApi`): login online, logout online/offline, sesión
   persistida, usuario/sucursal visibles, mensajes genéricos. Sin red se permite vender con la
   sesión local ya iniciada; al reconectar, token vencido/revocado pausa sync y pide re-login de
   la misma sucursal sin borrar datos.
2. Base Dexie por sucursal: copiar `polleria` a `polleria:tlaquepaque` con todas las tablas y
   verificar conteos antes de continuar; cerrar/abrir base al cambiar de contexto; guardar
   sucursal de origen en ticket/outbox; impedir que una sesión de otra sucursal drene el
   outbox. La base vieja queda como respaldo hasta validación en campo.
3. Ticket con nombre corto y dirección de la sucursal de la venta, sin teléfono. Precios de
   catálogo/hojas por sucursal; respaldo con `branch_id`; restauración de otra sucursal
   bloqueada; restauración de la misma sucursal permitida (incluido suplente).
4. Shell de `admin`: resumen, historial y reportes remotos con filtro por sucursal/consolidado
   y edición de precios por sucursal; sin Venta, Carrito, impresión de tickets, anulación,
   respaldo local ni cortes locales. Ocultar selector global a usuarios de sucursal.
5. Actualizar/eliminar la captura manual de `DEVICE_KEY` en la PWA; todas las llamadas usan
   sesión.

### Fase 3 — Corte y migración operativa

1. Antes del despliegue: verificar que las ventas pendientes actuales de Tlaquepaque estén
   sincronizadas; respaldar Supabase y exportar respaldo JSON de cada dispositivo; registrar
   el estado de las 3 sucursales.
2. Desplegar migración y backend con auth activa; desplegar PWA nueva; forzar recarga de la
   PWA en cada dispositivo (el service worker no debe dejar el bundle viejo). Iniciar sesión en
   cada equipo con `tere`, `tlaquepaque`, `zapopan` y `admin`.
3. Verificar que las rutas de 021 estén cerradas, que `DEVICE_KEY` ya no sea necesaria, que los
   tickets pendientes sigan locales y que al hacer login de la misma sucursal se sincronicen.
   Si algo falla, restaurar el respaldo previo; no ejecutar downgrade destructivo.
4. Regresión manual: venta offline, cierre de sesión sin red, token vencido, cambio de
   usuario/sucursal en un equipo, restauración de respaldo propio/ajeno, ticket con dirección,
   corte local, historial, gráfica, admin global y dispositivo suplente.

## Archivos previstos

- `backend/alembic/versions/0006_multisucursal.py`
- `backend/app/models/{branch,user,session,login_throttle,catalog,sale,daily_price}.py`
- `backend/app/auth.py`, `backend/app/routers/{auth,catalog,sync,sales,reports,daily_prices,admin}.py`
- `backend/app/repositories/{catalog,sales,reports,daily_prices}.py`
- `backend/app/scripts/` (alta/reset de usuarios, sin secretos)
- `frontend/src/lib/{authApi,db,deviceKey,backup}.ts`
- `frontend/src/hooks/{useAuth,useCatalog,useSync,useDailyPrices,useReports,useHistory}.ts`
- `frontend/src/components/pos/*`, `frontend/src/App.tsx`
- `frontend/src/printer/encoder.ts`
- `specs/026-multisucursal-usuarios/*`, `docs/constitution.md`, `docs/seguridad.md`,
  `MEMORY.md`

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Mezclar datos locales al cambiar de usuario | Base Dexie por sucursal, migración con verificación de conteos y base vieja conservada hasta validar |
| Pérdida de pendientes actuales o del cliente viejo | Sincronizar y respaldar antes del corte; el cliente viejo conserva tickets locales; actualización forzada y login de la misma sucursal |
| Downgrade destructivo | Guarda en migración: negar downgrade con datos multi-sucursal; rollback por respaldo de Supabase |
| Fuga entre sucursales | Matriz de permisos, filtros obligatorios, pruebas de acceso cruzado por ruta/método/error y UUID cruzado |
| Brute force / rate limit inconsistente | Tabla `login_throttle` atómica en PostgreSQL, conteo también para usuarios inexistentes y respuesta genérica |
| Sesión expirada sin red | Cobro offline permitido con sesión local; sync pausado y re-login de la misma sucursal sin borrar datos |
| Dispositivo suplente sin datos del principal | Documentar que no hay transferencia automática; restaurar respaldo JSON de la misma sucursal; las ventas sincronizadas se consultan del backend |
| Datos locales legibles con acceso técnico | Documentar que Dexie separada no cifra; admin no abre bases locales; privacidad funcional acordada |
| Admin sin cortes locales | Mantener cortes fuera del consolidado y mostrar solo reportes remotos |
| Cambios de precio no refrescan una sucursal | `catalog_meta` por sucursal; cambios globales actualizan todas las filas |
