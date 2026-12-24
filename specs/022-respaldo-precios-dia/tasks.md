# Tareas 022 — Respaldo automático de precios del día

- Spec: `specs/022-respaldo-precios-dia/spec.md`
- Plan: `specs/022-respaldo-precios-dia/plan.md`
- Estado: implementada; falta validación en campo

## Fase 1 — Backend

- [x] **T-022-01 · Migración y modelo**
  Crear `daily_prices` con PK compuesta, checks, RLS y permisos de `polleria_api`.
  Hecho cuando la migración está en el repo y aplicada en Supabase.
  RF: RF-022-01

- [x] **T-022-02 · Endpoints y pruebas**
  Agregar `GET/PUT /daily-prices/{fecha}`, validación de dinero/duplicados y pruebas.
  Hecho cuando los tests de contrato pasan.
  RF: RF-022-01, 05, 06

## Fase 2 — PWA

- [x] **T-022-03 · Cliente y sincronización**
  Subir la hoja al abrir/guardar, aplicar la remota cuando no hay edición pendiente y conservar
  la local sin red; reintentar al volver en línea, enfocar o cada minuto.
  Hecho cuando las pruebas cubren subida, descarga, edición local y fallo de red.
  RF: RF-022-02, 03, 04, 07

- [x] **T-022-04 · Textos y documentación**
  Aclarar que precios del día se respaldan automáticamente y actualizar spec/README/MEMORY y
  seguridad.
  Hecho cuando la documentación refleja el respaldo automático.
  RF: RF-022-07

## Fase 3 — Calidad

- [x] **T-022-05 · Puerta de calidad**
  Correr lint, typecheck, test, build, seed:check, images:check, pytest y ruff.
  Hecho cuando todo pasa.

- [ ] **T-022-06 · Validar con el dueño**
  Editar precios del día en un dispositivo y confirmar que aparecen en el otro y en Supabase.
  Hecho cuando el dueño lo verifica en campo.
  RF: RF-022-02, 03
