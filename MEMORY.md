# MEMORY.md — Memoria de Arquitectura y Estado del POS
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no te aporte

## Estado actual (2026-12-16)
- Specs 001…013 cerradas; 014, 017 y 018 activas; 015 y 016 cerradas (2026-12-15); 010 condicional.
- 009 cerrada: impresión 58 mm con fallback `window.print()`; en campo se usa RawBT/SPP.
- 003/017: 23 WebP 512×512 precacheadas y 12 respaldos para 35 productos activos; 0.99 MB; sin bebidas.
- 013 validada por el dueño: historial local por rango, búsqueda por folio y CSV con anuladas.
- 008: administración de precios, clave del local y RLS desplegadas; `DEVICE_KEY` en Render; `ADMIN_KEY` eliminada por 016.
- Catálogo real con 35 productos activos y precios de la lista del dueño (2026-12-16); 20 inactivos.
- Desplegado: API `https://polleria-api-homu.onrender.com` y PWA `https://polleria-q84.pages.dev`; CORS exige orígenes exactos.
- Tests: backend 59 passed + 4 skipped; frontend 327 passed en 51 archivos; `ruff`, `lint`, `typecheck`, `build`, `seed:check` e `images:check` verdes.
- Supabase con `0001`…`0004`; RLS activo y `anon`/`authenticated` sin permisos.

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

## Specs activas 014/017/018 y cierres 015/016
- 014: precios móviles, tope $300 y logo; falta validación visual del dueño.
- 015/016 cerradas: la IM.14 imprime por RawBT (SPP); BLE oculto, “Impresora lista (RawBT)”,
  acentos cp858, contador limpio, “Limpiar pendientes” y `/admin/*` sin clave; riesgo en
  `docs/seguridad.md`.
- 017: catálogo de 35 productos con lista del dueño; Salsas $60/kg, papas por kilo, Mole único,
  empanadas de rajas; 23 imágenes y 12 respaldos; prompts en `specs/017-catalogo-precios/prompts.md`;
  Supabase/API actualizados; falta validar y generar imágenes.
- 018: peso editable en kg (1–20 kg, gramos enteros, punto o coma) y dirección «Porvenir 275» en el ticket; falta validar en campo.

## Próximos pasos
1. Validar 014, 017 y 018 en celular; generar las imágenes de los 12 productos nuevos.
2. Verificación de campo: respaldo/restauración y anulación en la tablet.
3. 010 multidispositivo solo con segunda caja.
