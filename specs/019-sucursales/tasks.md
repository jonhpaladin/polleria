# Tareas 019 — Sucursales

> **Reemplazadas por las tareas de la spec 026 (2026-12-27).** No implementar.

- Spec: `specs/019-sucursales/spec.md`
- Plan: `specs/019-sucursales/plan.md`
- Estado: reemplazada por 026; no implementar

## Fase 1 — Backend y migración

- [ ] **T-019-01 · Modelo de sucursales**
  Crear `branches` y `branch_id` en precios, ventas y versión de catálogo; migrar los datos
  actuales a «Porvenir 275».
  Hecho cuando la migración conserva ventas e históricos y asigna la sucursal principal.
  RF: RF-019-01, 02, 09

- [ ] **T-019-02 · Claves y aislamiento**
  Una clave por sucursal; `/sync`, reportes y administración solo operan sobre la sucursal de
  la clave; devolver 401/403 fuera de ella.
  Hecho cuando una clave no puede leer ni modificar otra sucursal.
  RF: RF-019-06, 07

## Fase 2 — PWA y operación

- [ ] **T-019-03 · Configuración de sucursal**
  Alta inicial con clave, guardar sucursal/dirección localmente, refrescar catálogo/precios de
  la sucursal y permitir reemplazo de dispositivo.
  Hecho cuando un dispositivo nuevo queda fijo a una sucursal y opera offline.
  RF: RF-019-03, 04, 07

- [ ] **T-019-04 · Ticket y respaldo por sucursal**
  Encabezado con nombre y dirección de la sucursal; respaldo con identificador de sucursal y
  restauración cruzada bloqueada/avisada.
  Hecho cuando el ticket y el respaldo usan la sucursal configurada.
  RF: RF-019-05, 08

## Fase 3 — Validación

- [ ] **T-019-05 · Pruebas y puerta de calidad**
  Cubrir aislamiento, migración, configuración, ticket y respaldo; ejecutar todo el gate.
  Hecho cuando todo pasa.

- [ ] **T-019-06 · Validar con el dueño**
  Configurar los 3 dispositivos y confirmar que cada encargado solo ve su sucursal.
  Hecho cuando el dueño valida en campo.
