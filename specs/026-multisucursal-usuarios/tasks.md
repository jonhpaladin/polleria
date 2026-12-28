# Tareas 026 — Multi-sucursal con usuarios (en revisión)

- Spec: `specs/026-multisucursal-usuarios/spec.md`
- Plan: `specs/026-multisucursal-usuarios/plan.md`
- Estado: **en revisión**; no iniciar hasta aprobación del dueño

## Fase 1 — Datos, migración y sesiones

- [ ] **T-026-01 · Migración de sucursales y usuarios**
  Crear `branches`, `users`, `sessions`; agregar `branch_id` a precios, catálogo, ventas y
  precios del día; backfill de datos actuales a `tlaquepaque`; índices por sucursal.
  Hecho cuando la migración es reversible/idempotente y conserva ventas, precios y hojas.
  RF: RF-026-06, 09

- [ ] **T-026-02 · Semilla de sucursales y precios**
  Sembrar `tere` (Juan Álvarez 1430A), `tlaquepaque` (Porvenir 275) y `zapopan` (Emiliano
  Zapata 40); copiar los precios vigentes a las nuevas sucursales.
  Hecho cuando las 3 sucursales existen con los 36 productos y precios independientes.
  RF: RF-026-07, 08, 09

- [ ] **T-026-03 · Login y sesiones**
  Implementar hash de contraseña, login/logout/me, token con vencimiento/revocación, rate limit
  y script seguro de alta/cambio de usuarios fuera del repo.
  Hecho cuando los 4 usuarios pueden iniciar sesión y las rutas protegidas rechazan sin sesión.
  RF: RF-026-01…05

- [ ] **T-026-04 · Aislamiento en API**
  Aplicar la sucursal de la sesión a catálogo, precios, precios del día, sync, ventas y
  reportes; permitir a `admin` consultar todas/filtrar, sin aceptar `branch_id` de usuarios de
  sucursal.
  Hecho cuando las pruebas de acceso cruzado devuelven 403/404 sin filtrar datos.
  RF: RF-026-06…08, 15, 16

## Fase 2 — PWA, admin y offline

- [ ] **T-026-05 · Pantalla de login y sesión local**
  Agregar login, sesión persistida, cierre de sesión, usuario/sucursal visible y cierre de la
  captura manual de `DEVICE_KEY`.
  Hecho cuando la PWA muestra login y opera con la sucursal de la sesión.
  RF: RF-026-01…05

- [ ] **T-026-06 · Base local por sucursal y migración**
  Separar la base local por sucursal (o aprobar alternativa), migrar la base actual a
  `tlaquepaque` sin borrar pendientes, y demostrar que un usuario no ve datos locales ajenos.
  Hecho cuando la venta offline y el outbox siguen funcionando tras la migración.
  RF: RF-026-10…12

- [ ] **T-026-07 · Ticket, precios y respaldo por sucursal**
  Encabezado con dirección de sucursal; precios del día/catálogo de la sucursal; respaldo con
  sucursal y restauración controlada.
  Hecho cuando cada sucursal imprime su dirección y no restaura respaldos de otra sin aviso.
  RF: RF-026-08, 13, 14

- [ ] **T-026-08 · Vista de administrador**
  Selector de sucursal/consolidado para `admin` con ventas, reportes, historial y edición de
  precios; sin selector global para usuarios de sucursal.
  Hecho cuando `admin` ve las 3 y cada encargado solo la suya.
  RF: RF-026-15…17

## Fase 3 — Migración operativa y calidad

- [ ] **T-026-09 · Respaldar y migrar datos actuales**
  Confirmar pendientes de `tlaquepaque` sincronizados, respaldar Supabase, aplicar migración y
  verificar datos antes de cerrar las rutas abiertas de 021.
  Hecho cuando Supabase y las 3 sesiones operan con datos correctos.

- [ ] **T-026-10 · Tests y puerta de calidad**
  Cubrir login, aislamiento, migración, venta offline, ticket, respaldo y admin; correr todo el
  gate.
  Hecho cuando lint, typecheck, test, build, seed:check, images:check, pytest y ruff pasan.

- [ ] **T-026-11 · Validar con el dueño**
  Configurar los 4 usuarios, validar las direcciones en los tickets y confirmar privacidad
  entre sucursales y la vista global de `admin`.
  Hecho cuando el dueño valida en campo.
