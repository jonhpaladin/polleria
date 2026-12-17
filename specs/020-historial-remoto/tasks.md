# Tareas 020 — Historial remoto automático

- Spec: `specs/020-historial-remoto/spec.md`
- Plan: `specs/020-historial-remoto/plan.md`
- Estado: en implementación (2026-12-17)

## Fase 1 — Backend

- [x] **T-020-01 · Endpoint `GET /sales`**
  Listar ventas sincronizadas por rango inclusivo con líneas, importes, anulación y clave del
  local; límite de 500.
  Hecho cuando los tests cubren clave, rango, anulación y contrato.
  RF: RF-020-01, 06

## Fase 2 — PWA

- [x] **T-020-02 · Cliente y fusión del historial**
  Consultar ventas remotas, validar el payload y fusionar con las locales sin duplicar.
  Hecho cuando una venta remota se muestra junto a las locales y respeta la copia local.
  RF: RF-020-02, 03, 04

- [x] **T-020-03 · Historial y avisos**
  Consultar al abrir/cambiar rango/volver en línea; mostrar avisos de clave/red; buscar por
  folio o ID; exportar CSV fusionado.
  Hecho cuando la UI muestra ventas sincronizadas, avisos y conserva reimpresión local.
  RF: RF-020-02, 04, 05, 06

## Fase 3 — Calidad

- [x] **T-020-04 · Tests y gate**
  Cubrir backend, API, fusión y UI; ejecutar lint, typecheck, test, build, seed:check,
  images:check, pytest y ruff.
  Hecho cuando todo pasa.
  RF: RF-020-01…07

- [ ] **T-020-05 · Validar con el dueño**
  Abrir el historial en la laptop con la clave del local y confirmar que aparecen las ventas
  del celular; probar el aviso sin clave.
  Hecho cuando el dueño confirma en campo.
  RF: RF-020-02…05
