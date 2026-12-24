# Tareas 025 — Gráfica de ventas por día en el Historial

- Spec: `specs/025-grafica-ventas-historial/spec.md`
- Plan: `specs/025-grafica-ventas-historial/plan.md`
- Estado: implementada; falta validar en campo

## Fase 1 — Datos y gráfica

- [x] **T-025-01 · Agregación por día**
  Generar días inclusivos sin zona local, sumar ventas activas y conservar días en cero.
  Hecho cuando las pruebas cubren cruces de mes/año, anuladas y rangos inválidos.
  RF: RF-025-02, 03, 07

- [x] **T-025-02 · Componente de barras**
  Crear la gráfica accesible con máximo, días con ventas y scroll horizontal.
  Hecho cuando la prueba de UI valida barras, etiquetas y aviso sin ventas.
  RF: RF-025-01, 04, 05, 06

## Fase 2 — Integración y calidad

- [x] **T-025-03 · Integrar en Historial**
  Colocar la gráfica debajo del resumen con el rango y los tickets fusionados.
  Hecho cuando el Historial muestra la gráfica al cargar los tickets.
  RF: RF-025-01, 03

- [x] **T-025-04 · Puerta de calidad**
  Correr lint, typecheck, test, build, seed:check, images:check, pytest y ruff.
  Hecho cuando todo pasa.
  RF: RF-025-01…07

- [ ] **T-025-05 · Validar con el dueño**
  Revisar «Últimos 7 días» en el celular y confirmar que la gráfica refleja los días con más y
  menos venta.
  Hecho cuando el dueño confirma en campo.
