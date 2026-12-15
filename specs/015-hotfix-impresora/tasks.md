# Tareas 015 — Hotfix de impresora IM.14

- Spec: `specs/015-hotfix-impresora/spec.md`
- Plan: `specs/015-hotfix-impresora/plan.md`
- Estado: en implementación (2026-12-15)

## Fase 1 — Adaptadores

- [x] **T-015-01 · BLE genérico**
  Reemplazar los filtros fijos por `acceptAllDevices`, servicios comunes y búsqueda de
  característica escribible; escribir en bloques de 20 bytes.
  Hecho cuando el selector muestra cualquier BLE y el test del adaptador pasa.
  RF: RF-015-01, 02, 05

- [x] **T-015-02 · USB genérico**
  Aceptar clase 7 y 0xff, reclamar interfaz con endpoint OUT y escribir en bloques de 64.
  Hecho cuando el test del adaptador pasa.
  RF: RF-015-04, 05

- [x] **T-015-03 · Mensaje SPP y ayuda**
  Si no hay característica escribible, explicar que puede ser SPP; agregar aviso en diálogo y
  en `/printer-test`, y registrar el mensaje en el log.
  Hecho cuando el diagnóstico muestra la causa y la alternativa USB/OTG.
  RF: RF-015-03, 06

## Fase 2 — Calidad

- [x] **T-015-04 · Tests y gate**
  Cubrir BLE/USB, fragmentos, cancelación y gate completo.
  Hecho cuando `lint`, `typecheck`, `test`, `build`, `seed:check` e `images:check` pasan.

- [x] **T-015-05 · RawBT para Bluetooth clásico**
  Generar `rawbt:base64,<ESC/POS>` y ofrecer el botón en venta, historial, diálogo y
  `/printer-test`, con enlace de instalación.
  Hecho cuando el ticket de prueba y los botones compilan y los tests de base64 pasan.
  RF: RF-015-07, 08

- [x] **T-015-06 · Probar con la IM.14 física**
  Desvincular de Ajustes, reiniciar la impresora, abrir `/printer-test`, conectar por BLE o
  USB/OTG e imprimir el ticket de prueba. Si es SPP, configurar RawBT y probar el botón.
  Hecho cuando el dueño confirma que imprime o confirma que el modelo es SPP.
  RF: RF-015-01…08
  Cierre: el dueño confirmó que la IM.14 imprime por RawBT (Bluetooth clásico SPP).
