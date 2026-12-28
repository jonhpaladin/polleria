# Tareas 026 — Multi-sucursal con usuarios (en revisión)

- Spec: `specs/026-multisucursal-usuarios/spec.md`
- Plan: `specs/026-multisucursal-usuarios/plan.md`
- Estado: implementada en la rama `feat/026-multisucursal-usuarios` (2026-12-28); falta corte/despliegue y validación en campo
- Constitución enmendada y ratificada v1.1 (2026-12-28)

## Fase 0 — Decisiones, gobierno y matriz (cerrada)

- [x] **T-026-00 · Cerrar decisiones y enmendar constitución**
  Decisiones registradas: admin solo consulta y precios; dispositivos principal y suplente;
  precios iniciales copiados de Tlaquepaque; ticket con nombre corto y dirección sin teléfono;
  restauración ajena bloqueada; política de sesión/offline D-026-13; contraseñas por script;
  cierre de rutas abiertas de 021 y retiro de `DEVICE_KEY`. `docs/constitution.md` pasó a v1.1
  y fue ratificada por el dueño el 2026-12-28.
  Hecho cuando las decisiones están en la spec y la enmienda está ratificada.

- [x] **T-026-00A · Inventariar rutas y matriz de permisos**
  Matriz incluida en `plan.md`: `/health`, `/auth/*`, `/catalog`, `/daily-prices`, `/sync`,
  `/sales`, `void`, `/reports/daily`, `/admin/catalog`, `/admin/products` y rutas técnicas de
  documentación. Definidas operaciones de sucursal y admin, incluido `branch_id` explícito.
  Hecho cuando no queda ruta de negocio sin actor/permiso y la matriz está en el plan.

## Fase 1 — Datos, migración y sesiones

- [x] **T-026-01 · Migración de sucursales y usuarios**
  Crear `branches`, `users`, `sessions` y `login_throttle`; agregar `branch_id` a
  `product_prices`, `sales` y `daily_prices`; convertir `catalog_meta` a una fila por sucursal;
  backfill de todo lo existente a Tlaquepaque y copia de precios vigentes a Tere/Zapopan.
  Mantener productos/categorías globales, `sale_lines`, UUID e idempotencia. Constraints:
  branch exige `branch_id`, admin lo exige nulo; índices compuestos por sucursal. Downgrade con
  guarda: falla si ya existen datos fuera de Tlaquepaque o usuarios/sesiones, sin borrar datos.
  Hecho cuando migrar una copia conserva conteos, importes, snapshots y UUID; las constraints
  impiden filas inválidas; el downgrade seguro está probado.
  RF: RF-026-06, 08, 09, 24

- [x] **T-026-02 · Semilla de sucursales y precios**
  Sembrar `tere` (Tere, Juan Álvarez 1430A), `tlaquepaque` (Tlaquepaque, Porvenir 275) y
  `zapopan` (Zapopan, Emiliano Zapata 40), sin teléfono impreso. Crear una copia de los precios
  vigentes de Tlaquepaque para Tere y Zapopan y sus filas de `catalog_meta`; productos y
  categorías siguen compartidos.
  Hecho cuando existen las 3 sucursales, los 36 productos globales y cada sucursal tiene sus
  precios independientes inicializados desde Tlaquepaque.
  RF: RF-026-07, 08, 09, 13

- [x] **T-026-03 · Login, sesiones y rate limit**
  Implementar hash scrypt (`hashlib`, N=2^15, r=8, p=1, sal 16, clave 32), tokens opacos
  `secrets.token_urlsafe(32)` con SHA-256 en `sessions`, vencimiento de 30 días,
  `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`; rate limit atómico en
  `login_throttle` (5 fallos/15 min, bloqueo 15 min) también para usuarios inexistentes;
  script seguro de alta/reset fuera del repo que revoca sesiones y no imprime secretos.
  Hecho cuando los 4 usuarios se autentican, token vencido/revocado falla, los intentos se
  limitan entre procesos y las respuestas no revelan si el usuario existe.
  RF: RF-026-01…05, 18, 19, 22; D-026-14

- [x] **T-026-04 · Aislamiento en API**
  Aplicar la matriz de permisos a todas las rutas: sucursal derivada de sesión; usuario de
  sucursal con `branch_id` recibe 403; admin exige `branch_id` en catálogo/hojas/precios y
  escrituras, y puede omitirlo en ventas/reportes; `/sync` y `void` de admin reciben 403.
  UUID de otra sucursal se rechaza sin datos ni reasignación. Revisar RLS/privilegios de todas
  las tablas con sucursal y documentar la frontera de confianza de la API.
  Hecho cuando pruebas por endpoint, método y payload cubren IDs manipulados, errores, admin,
  ventas repetidas y acceso cruzado sin fugas.
  RF: RF-026-04, 06…08, 15…17, 20, 21, 23, 24

## Fase 2 — PWA, admin y operación local

- [x] **T-026-05 · Login, sesión local y política offline**
  Agregar login online, sesión persistida, logout online/offline, usuario/sucursal visibles y
  mensajes genéricos. Implementar D-026-13: sin red se puede cobrar con la sesión local ya
  iniciada; token vencido/revocado pausa el sync y pide re-login de la misma sucursal sin
  borrar tickets/outbox; logout sin red exige login online para volver a cobrar. Retirar la
  captura manual de `DEVICE_KEY`.
  Hecho cuando endpoints rechazan sesión vencida y los tickets/outbox se conservan; sin red se
  puede vender y al reconectar se reanuda solo con la sucursal correcta.
  RF: RF-026-01…05, 18, 19, 23

- [x] **T-026-06 · Base Dexie por sucursal y migración**
  Usar `polleria:tere`, `polleria:tlaquepaque` y `polleria:zapopan`; cerrar y abrir la base
  activa al cambiar de contexto (sin singleton obsoleto). Copiar la base actual `polleria` a
  `polleria:tlaquepaque` conservando tickets, outbox, cortes, precios, historial y trabajos de
  impresión; verificar conteos; no borrar la base vieja hasta validar en campo. Guardar
  sucursal de origen inmutable en ticket/outbox; no drenar outbox con otra sucursal; admin no
  abre ninguna base local. Documentar que no hay cifrado local.
  Hecho cuando pruebas muestran aislamiento funcional, migración sin pérdida y que pendientes
  no se reasignan al cambiar de usuario.
  RF: RF-026-10…12, 18, 19, 22, 23

- [x] **T-026-07 · Ticket, precios y respaldo por sucursal**
  Encabezado con «Pollería El Wero», nombre corto y dirección de la sucursal de la venta, sin
  teléfono. Precios de catálogo y hojas diarias por sucursal con `catalog_meta` propio.
  Respaldo con `branch_id`; bloquear restauración de otra sucursal sin fusionar; permitir la
  misma sucursal, incluido suplente; admin no restaura datos locales.
  Hecho cuando cada sucursal imprime su nombre/dirección correctos, los precios refrescan por
  sucursal y las pruebas de restauración bloquean lo ajeno sin borrar filas.
  RF: RF-026-08, 12…14, 22

- [x] **T-026-08 · Shell de administrador**
  Vista remota para `admin` con resumen, ventas, reportes, historial y edición de precios por
  sucursal o consolidado donde aplique; cada escritura exige y registra `branch_id`. Ocultar
  Venta, Carrito, impresión de tickets, anulación, respaldo local y cortes locales; sin selector
  global para usuarios de sucursal.
  Hecho cuando admin ve las 3 sucursales y solo puede consultar/editar precios; cada encargado
  ve solo su sucursal.
  RF: RF-026-15…17, 20, 21, 23

## Fase 3 — Corte, calidad y validación

- [ ] **T-026-09 · Corte y migración operativa**
  Antes del despliegue: sincronizar pendientes actuales de Tlaquepaque, respaldar Supabase y
  exportar respaldo local de cada dispositivo. Desplegar migración/backend con auth activa y
  PWA nueva; forzar recarga en cada equipo; iniciar sesión con los 4 usuarios; verificar cierre
  de rutas de 021 y retiro de `DEVICE_KEY`, sin ventana legacy abierta. Rollback por respaldo
  previo, nunca downgrade destructivo.
  Hecho cuando las ventas existentes conservan datos, las cuatro cuentas funcionan, las rutas
  de negocio exigen sesión y cada dispositivo sincroniza con su sucursal.

- [x] **T-026-10 · Tests y puerta de calidad**
  Cubrir login, scrypt, rate limit entre procesos, permisos por ruta, RLS, migración/backfill,
  downgrade con guarda, unicidad de `catalog_meta` por sucursal, idempotencia cruzada entre
  sucursales, copia/migración de Dexie, cambio de usuario con outbox pendiente, expiración
  offline, sesión sin red, logout offline, ticket con nombre/dirección, respaldo/restauración,
  admin y regresiones de corte/historial/gráfica. Correr todo el gate.
  Hecho cuando lint, typecheck, test, build, seed:check, images:check, pytest y ruff pasan.

- [ ] **T-026-11 · Validación con el dueño**
  Configurar los 4 usuarios por script seguro; validar en campo las 3 sucursales, tickets con
  nombre/dirección, privacidad entre sucursales, admin sin acciones de venta, sesión offline,
  restauración de respaldo propio/ajeno y, si aplica, dispositivo suplente.
  Hecho cuando el dueño valida en campo y confirma la puesta en marcha.


## Notas de implementación (2026-12-28)

- Puerta local verde: backend 79 passed + 4 skipped (integración PostgreSQL omitida sin
  `TEST_DATABASE_URL`); frontend 375 tests en 60 archivos; `ruff`, `lint`, `typecheck`,
  `build`, `seed:check` e `images:check` verdes.
- La migración `0006_multisucursal` no se aplicó a producción; `master` no se tocó.
- T-026-09 (corte/despliegue) y T-026-11 (validación en campo) quedan pendientes del dueño.
- Runbook completo en `docs/multisucursal-026.md`; seguridad en `docs/seguridad.md`.
