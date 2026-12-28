# Plan 019 — Sucursales (notas para retomar)

> **Reemplazado por la spec 026 (2026-12-27).** No implementar; conservar solo como
> antecedente de la decisión de sucursales.

1. **Backend**: crear `branches`; agregar `branch_id` a precios, ventas y metadatos; migrar
   datos actuales a la sucursal «Porvenir 275»; claves por sucursal y `require_branch` para
   `/catalog`, `/sync`, `/reports/*` y `/admin/*`.
2. **Semilla/catálogo**: precios por sucursal; inicializar las 3 con la lista actual; permitir
   que cada sucursal edite solo lo suyo.
3. **PWA**: configuración inicial de sucursal con clave; guardar sucursal/dirección en
   `localStorage`; refrescar catálogo por sucursal; flujo de reemplazo de dispositivo.
4. **Operación**: encabezado de ticket con dirección de la sucursal; historial/cortes locales
   sin cambios de esquema; reportes remotos filtrados.
5. **Respaldos**: incluir sucursal en el respaldo; bloquear/avisar restauración cruzada.
6. **Pruebas**: aislamiento entre sucursales, migración, reemplazo de dispositivo y ticket.

Archivos previstos: `backend/app/models/*`, `backend/app/repositories/*`, `backend/app/routers/*`,
migración Alembic nueva, `frontend/src/lib/*`, `frontend/src/components/pos/*`,
`frontend/src/printer/encoder.ts`, `specs/019-sucursales/*`, `docs/*`, `MEMORY.md`.
