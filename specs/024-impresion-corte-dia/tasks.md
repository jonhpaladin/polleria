# Tareas 024 — Impresión de todos los tickets y corte del día

- Spec: `specs/024-impresion-corte-dia/spec.md`
- Plan: `specs/024-impresion-corte-dia/plan.md`
- Estado: implementada; falta validar en campo

## Fase 1 — Documento ESC/POS

- [x] **T-024-01 · Snapshot y etiquetas de ticket**
  Agregar `folioLabel` para ventas remotas y mapear `HistoryTicket` a `PrintTicket`.
  Hecho cuando una venta remota imprime `Venta <UUID corto>` sin romper folios locales.
  RF: RF-024-03, 04

- [x] **T-024-02 · Documento del corte**
  Armar resumen (ventas, total, categorías) + todos los tickets y abrirlo por RawBT.
  Hecho cuando el test ESC/POS verifica el resumen antes de los tickets y el documento completo.
  RF: RF-024-01, 02, 06

## Fase 2 — UI y calidad

- [x] **T-024-03 · Botón en Corte del día**
  Agregar botón con conteo, estado y aviso; conectarlo a `PrinterService` desde `App`.
  Hecho cuando la prueba de UI llama a `onPrintDailyClose` con reporte y tickets efectivos.
  RF: RF-024-01, 04, 05

- [x] **T-024-04 · Puerta de calidad**
  Correr lint, typecheck, test, build, seed:check, images:check, pytest y ruff.
  Hecho cuando todo pasa.
  RF: RF-024-07

- [ ] **T-024-05 · Validar con el dueño**
  Imprimir en la IM.14 el corte de un día de prueba y confirmar que salen el resumen y todos
  los tickets.
  Hecho cuando el dueño confirma en campo.
