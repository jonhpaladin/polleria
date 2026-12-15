# Plan 015 — Hotfix de impresora IM.14

- Spec: `specs/015-hotfix-impresora/spec.md`
- Estado: implementación (2026-12-15)

## Cambios

| Archivo | Responsabilidad | RF |
|---|---|---|
| `frontend/src/printer/adapters/ble.ts` | Web Bluetooth genérico + descubrimiento de característica | 01…03, 05 |
| `frontend/src/printer/adapters/usb.ts` | WebUSB genérico clase 7/0xff | 04, 05 |
| `frontend/src/pages/PrinterTestPage.tsx` | Ayuda BLE/SPP y log de mensajes | 06 |
| `frontend/src/components/printer/PrinterDialog.tsx` | Aviso BLE/SPP | 06 |
| `frontend/src/printer/adapters/ble.test.ts` | Pruebas de descubrimiento y fragmentos | 01…03 |
| `frontend/src/printer/adapters/usb.test.ts` | Pruebas de endpoint y fragmentos | 04 |

## BLE genérico

- `navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices })`.
- Lista de servicios comunes: `ff00`, `fff0`, `ffe0`, `ff01`, `18f0`, `ae30`, `e7810a71…`,
  `49535343…`.
- Se recorren los servicios y se elige la primera característica escribible, prefiriendo
  `2af1`, `ff02`, `fff2`, `ae01`, `ffe1`, `8841`.
- Escritura en bloques de 20 bytes con 12 ms de pausa.
- Si no hay característica, se lanza un error que sugiere SPP.

## USB genérico

- Filtros `classCode: 7` y `classCode: 0xff`.
- Se abre el dispositivo, se reclama la primera interfaz con endpoint OUT y se envía en bloques
  de 64 bytes.

## RawBT para SPP

- `window.location.href = "rawbt:base64,<ESC/POS>"` desde un gesto del usuario.
- Requiere RawBT instalado y la impresora configurada en RawBT; no es una API web.
- Se muestra en venta, historial, diálogo y `/printer-test`.
- Es la única forma de usar el Bluetooth clásico de la IM.14 sin una app propia.

## Prueba manual

1. En Android, **olvidar/desvincular** `IM.14` de Ajustes de Bluetooth.
2. Apagar y encender la impresora.
3. Abrir `/printer-test` y pulsar “Conectar BLE”; elegir `IM.14`.
4. Si no aparece, probar “Conectar USB” con cable OTG.
5. Si tampoco aparece y la impresora solo figura en Ajustes, es SPP: instala RawBT,
   configura `IM.14` y usa “Bluetooth clásico (RawBT)” o el `rawbt:base64` del diagnóstico.
