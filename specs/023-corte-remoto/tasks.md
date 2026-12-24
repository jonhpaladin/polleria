# Tareas 023 — Corte del día con datos del backend

- Spec: `specs/023-corte-remoto/spec.md`
- Plan: `specs/023-corte-remoto/plan.md`
- Estado: implementada; falta validar en campo

## Fase 1 — Reporte efectivo

- [x] **T-023-01 · Conversión y fallback del reporte**
  Convertir `RemoteDailyReport` a `DailyReport` y resolver el reporte efectivo solo si el local
  está vacío y el backend tiene ventas del mismo día.
  Hecho cuando las pruebas unitarias cubren conversión, fallback y corte local con datos.
  RF: RF-023-01, 05

- [x] **T-023-02 · Detalle remoto y guardado del corte**
  Consultar `/sales` en `useReports`, exponer ventas remotas y calcular el corte con el reporte
  efectivo.
  Hecho cuando la laptop puede ver el detalle y cerrar caja con los totales del backend.
  RF: RF-023-02, 04

## Fase 2 — UI y calidad

- [x] **T-023-03 · Corte y aviso en ReportsTab**
  Mostrar totales/productos/categorías del backend, aviso de origen, ventas remotas sin anular y
  conciliación sin comparación falsa.
  Hecho cuando la prueba de UI muestra el corte remoto completo.
  RF: RF-023-01, 02, 03, 05, 06

- [x] **T-023-04 · Puerta de calidad**
  Correr lint, typecheck, test, build, seed:check, images:check, pytest y ruff.
  Hecho cuando todo pasa.
  RF: RF-023-01…06

- [ ] **T-023-05 · Validar con el dueño**
  Abrir Corte del día en la laptop para una fecha con ventas solo en el celular y confirmar que
  aparecen los totales y el detalle.
  Hecho cuando el dueño confirma en campo.
