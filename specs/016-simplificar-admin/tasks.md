# Tareas 016 — RawBT principal y administración abierta

- Spec: `specs/016-simplificar-admin/spec.md`
- Plan: `specs/016-simplificar-admin/plan.md`
- Estado: en implementación (2026-12-15)

## Fase 1 — Impresora

- [x] **T-016-01 · Ocultar BLE**
  Quitar “Conectar Bluetooth (BLE)” del diálogo y del diagnóstico; dejar RawBT como acción
  principal.
  Hecho cuando la UI no ofrece BLE.
  RF: RF-016-01, 04

- [x] **T-016-02 · Recordar RawBT**
  Agregar `rawbtReady` persistido y mostrar “Impresora lista (RawBT)” tras abrir RawBT.
  Hecho cuando el badge y el diálogo cambian después de usarlo.
  RF: RF-016-02, 03

## Fase 2 — Administración

- [x] **T-016-03 · Quitar clave del frontend**
  Cargar catálogo al abrir y eliminar el formulario de clave y el encabezado
  `X-Admin-Key`.
  Hecho cuando el engrane abre el editor directamente.
  RF: RF-016-05, 06

- [x] **T-016-04 · Abrir /admin y conservar DEVICE_KEY**
  Quitar `require_admin` del router de administración y mantener `require_device`.
  Hecho cuando `/admin/catalog` responde sin clave y `/sync` sigue protegido.
  RF: RF-016-06

## Fase 3 — Calidad

- [x] **T-016-05 · Tests y gate**
  Actualizar tests de API/auth/impresora, correr lint, typecheck, tests, build, seed e images.
  Hecho cuando todo pasa.

- [ ] **T-016-06 · Confirmar con el dueño**
  Verificar en el celular que RawBT muestra “listo” y que el engrane abre sin clave.
  Hecho cuando el dueño confirma.
  RF: RF-016-01…06
