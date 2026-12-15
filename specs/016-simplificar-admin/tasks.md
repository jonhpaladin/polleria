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

- [x] **T-016-07 · Corregir acentos del ticket**
  Llamar `codepage("auto")`/cp858 en el encoder y probar que POLLERÍA no salga con `?`.
  Hecho cuando el test verifica `ESC t 19` y no `POLLER?A`.
  RF: RF-016-07

- [x] **T-016-08 · Limpiar pendientes al usar RawBT**
  Cerrar los trabajos de impresión del ticket cuando se manda a RawBT.
  Hecho cuando el contador de impresión queda en 0.
  RF: RF-016-08

- [x] **T-016-09 · RawBT como botón principal**
  Poner `Imprimir/Reimprimir (RawBT)` como acción principal y la cola USB como secundaria.
  Hecho cuando venta e historial usan RawBT primero.
  RF: RF-016-09

- [x] **T-016-10 · Limpiar pendientes viejos**
  Botón “Limpiar pendientes” en el diálogo; descarta solo trabajos `pending` y refresca el contador.
  Hecho cuando el contador de impresión queda en 0 sin tocar ventas.
  RF: RF-016-10

- [x] **T-016-06 · Confirmar con el dueño**
  Verificar en el celular que RawBT imprime con acentos, que el contador baja a 0, que RawBT
  es el botón principal y que el engrane abre sin clave.
  Hecho cuando el dueño confirma.
  RF: RF-016-01…10
  Cierre: el dueño confirmó en el celular la impresión con acentos, el contador en 0,
  RawBT como botón principal y la administración sin clave.
