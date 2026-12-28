# MEMORY.md — Memoria de Arquitectura y Estado del POS
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no te aporte

## Estado actual (2026-12-28)
- Specs 001…013 cerradas; 014, 017, 018, 020, 021, 022, 023, 024 y 025 activas; 019 reemplazada por **026 implementada en rama `feat/026-multisucursal-usuarios`**; 015 y 016 cerradas; 010 condicional.
- 003/017: 36 WebP 512×512 precacheadas para 36 productos activos; 1.69 MB; 0 respaldos; sin bebidas.
- 008: administración de precios y RLS desplegadas; en rama 026 se retiran `DEVICE_KEY`/`ADMIN_KEY` del flujo (pendiente desplegar).
- Catálogo real con 36 productos activos (Momias $100/kg incluido); 20 inactivos.
- Desplegado: API `https://polleria-api-homu.onrender.com` y PWA `https://polleria-q84.pages.dev`; CORS exige orígenes exactos.
- Tests: backend 79 passed + 4 skipped; frontend 375 passed en 60 archivos; `ruff`, `lint`, `typecheck`, `build`, `seed:check` e `images:check` verdes.
- Supabase producción con `0001`…`0005`; la rama 026 agrega `0006_multisucursal` sin aplicar aún; RLS activo y `anon`/`authenticated` sin permisos.

## Decisiones
- **Outbox local-first:** el celular cobra sin red; el mismo UUID no duplica el ticket.
- **Decimal en backend y centavos enteros en el cliente:** los kilos fraccionados desfasan arqueos con IEEE 754.
- **Zona horaria fija `America/Mexico_City`:** un tablet mal configurado no descuadra el corte.
- **Semilla canónica en `backend/app/seeds/catalog.json`:** `seed:check` falla si frontend y backend divergen.
- **Venta como snapshot sin FK a productos:** un cambio de catálogo no altera tickets.
- **Corte local + conciliación remota:** el mostrador manda; el backend solo compara lo sincronizado.
- **Precios base publicados:** las cajas refrescan cada 5 min y reemplazan la hoja del día.
- **Anulación conserva el ticket:** estado `voided`, PIN local y `voidPending` hasta que el backend confirma.

## Specs cerradas
- **002/004:** hoja diaria, carrito, ticket + outbox atómicos, backoff 2 s→5 min y 4xx terminal.
- **005/006:** hoja de producto, carrito en pestaña, corte por día, efectivo contado y conciliación.
- **007:** catálogo real original (25 productos, sin bebidas), identidad rojo/amarillo con mascota.
- **008:** engrane con clave, edición de precios, clave del local, 401 reintentable y RLS.
- **011:** respaldo con tickets, outbox, cortes y precios; restauración que no borra.

## Spec 009 — Impresión (cerrada)
- Ticket ESC/POS de 58 mm desde Android; la vía operativa actual es RawBT (SPP), sin backend.
- Cola Dexie v5 `printJobs` con `pending/printing/printed/failed/uncertain`; incierto no auto.
- `/printer-test` y `docs/impresoras-009.md`; prueba física cubierta por 015.

## Specs activas 014/017/018/020/021/022/023/024/025 y cierres 015/016
- 014: precios móviles, tope $300 y logo; falta validación visual del dueño.
- 015/016 cerradas: IM.14 imprime por RawBT (SPP); BLE oculto, “Impresora lista (RawBT)”, acentos cp858, contador limpio y `/admin/*` sin clave; riesgo en `docs/seguridad.md`.
- 017: catálogo de 36 productos con lista del dueño (Momias $100/kg, Salsas $60/kg, papas por kilo, Mole único, empanadas de rajas), 36 imágenes y 0 respaldos; falta validar.
- 018: peso editable 1–20 kg en gramos enteros y dirección «Porvenir 275» en ticket; falta validar.
- 020: historial consulta `GET /sales` y fusiona ventas remotas por UUID corto; sin cambios de Dexie/outbox; falta validar en laptop.
- 021 fase A: en producción siguen `/sync`, `/sales`, `/reports/daily` y `/daily-prices` abiertos temporalmente; la rama 026 los cerrará con login/sesiones (sustituye fase B).
- 022: precios del día se respaldan automáticamente en `daily_prices` (migración 0005); edición local pendiente gana, si no hay edición remota gana; manual JSON sigue incluyéndolos; falta validar.
- 023: corte muestra datos del backend y ventas sincronizadas solo lectura si el local está vacío; usa reporte efectivo al cerrar caja; falta validar en laptop.
- 024: botón en Corte imprime resumen (ventas, total, categorías) y todos los tickets del día por RawBT; remotos como `Venta <UUID>`; anulados marcados; falta validar en campo.
- 025: Historial muestra gráfica nativa de ventas activas por día según el rango, con días en cero, máximo y días con ventas; mezcla ventas locales y sincronizadas; falta validar.
- 026 (implementada en rama `feat/026-multisucursal-usuarios`, sin desplegar; `master` intacto en `e7b986a`): login Bearer con scrypt, sesiones 30 días y `login_throttle`; usuarios `tere`/`tlaquepaque`/`zapopan`/`admin`; admin solo consulta/edita precios (sin venta, Dexie ni anulaciones); precios, catálogo (`catalog_meta`), ventas y hojas por sucursal; migración `0006` con backfill a Tlaquepaque y downgrade con guarda; PWA con Dexie `polleria:<slug>`, copia de `polleria` a `polleria:tlaquepaque`, ticket con nombre corto+dirección sin teléfono, respaldo con sucursal y bloqueo cruzado; runbook `docs/multisucursal-026.md`, seguridad `docs/seguridad.md`.
## Próximos pasos
1. Revisar/aprobar 026, aplicar `0006`, crear los 4 usuarios con `manage_users` y desplegar desde la rama; después validar en campo y cerrar 021/retirar `DEVICE_KEY`.
2. Confirmar en Supabase las ventas pendientes del otro dispositivo antes del corte; respaldar Supabase y cada tablet.
3. Verificación de campo: respaldo/restauración, anulación en tablet y flujo multi-sucursal; 010 solo con segunda caja.
