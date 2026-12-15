# Spec 015 — Hotfix de conexión de impresora (IM.14)

- Estado: cerrada por ratificación del dueño (2026-12-15)
- Spec activa: no
- Depende de: 009 (impresión) y `docs/constitution.md` v1.0
- Fecha: 2026-12-15

## Contexto y objetivo

El dueño compró una impresora **Ele-Gate IM.14** (58 mm, USB y Bluetooth 5.0). La impresora
aparece vinculada en los ajustes de Bluetooth de Android, pero la PWA no la detecta: el selector
de Web Bluetooth no la muestra y el diagnóstico termina con “No se seleccionó ninguna impresora.”.

La causa más probable es que el adaptador BLE usaba los filtros fijos de la librería
`@point-of-sale/webbluetooth-receipt-printer` (nombres `TM-P`, `STAR L`, `MPT-II`, servicios
`18f0`/`ae30`/`49535343`). Si el `IM.14` usa otro nombre o el servicio `ff00`/`fff0`, nunca
aparece en el selector. El hotfix cambia el adaptador a descubrimiento BLE genérico y el USB a
WebUSB genérico, sin depender de una lista cerrada de marcas.

Si el `IM.14` solo habla Bluetooth clásico (SPP), Web Bluetooth no puede verlo; el hotfix debe
decirlo con claridad y dejar el USB/OTG como alternativa.

## Requisitos funcionales (EARS)

- **RF-015-01**: CUANDO el cajero toca “Conectar Bluetooth”, EL SISTEMA abre el selector de
  Chrome con **todos los dispositivos BLE** disponibles (`acceptAllDevices`) y servicios comunes
  opcionales, sin limitarse a una lista de nombres.
- **RF-015-02**: DESPUÉS de conectar, EL SISTEMA busca una característica BLE escribible
  (preferentemente `2af1`, `ff02`, `fff2`, `ae01`, `ffe1` o `8841`) y escribe en fragmentos de
  20 bytes.
- **RF-015-03**: SI el dispositivo BLE no expone una característica escribible, ENTONCES EL
  SISTEMA muestra un mensaje que menciona Bluetooth clásico (SPP) y no deja la impresora como
  conectada.
- **RF-015-04**: CUANDO el cajero toca “Conectar USB”, EL SISTEMA acepta impresoras WebUSB clase
  7 o vendor-specific (`0xff`), reclama una interfaz con endpoint de salida y escribe en
  fragmentos de 64 bytes.
- **RF-015-05**: EL SISTEMA conserva la reconexión por id BLE o serial/vendor/product USB.
- **RF-015-06**: `/printer-test` muestra una ayuda explícita si la impresora aparece en Ajustes
  de Bluetooth pero no en el selector, y registra el mensaje de error además del estado.
- **RF-015-07**: CUANDO el cajero elige “Bluetooth clásico (RawBT)”, EL SISTEMA abre
  `rawbt:base64,<bytes ESC/POS>` para que la app RawBT imprima en una impresora SPP ya
  configurada. La app muestra que RawBT es un requisito externo y el enlace de instalación.
- **RF-015-08**: EL SISTEMA deja claro que la IM.14 no es BLE y que Web Bluetooth no puede
  conectarla; ofrece USB/OTG y RawBT como alternativas.

## Casos límite

- Usuario cancela el selector: estado “Sin impresora”, sin error rojo.
- Permiso denegado: mensaje de permiso, no “no seleccionó”.
- `IM.14` con BLE y servicio `ff00`: debe aparecer y conectar.
- `IM.14` solo SPP: no aparece en Web Bluetooth; usar USB/OTG o app del fabricante.
- `IM.14` vinculada en Ajustes de Bluetooth: para BLE hay que desvincularla y encenderla de
  nuevo; si está ocupada por SPP puede no anunciarse.
- WebUSB sin cable OTG: el selector no muestra la impresora.

## Fuera de alcance

- Implementar Bluetooth clásico (SPP) directamente en la PWA: no existe API web en Android
  Chrome. RawBT es una app externa que hace de puente.
- Impresión desde iOS o una app Android propia.
- Cambios de encoder, cola, backend o precios.

## Criterios de finalización

1. El código usa descubrimiento BLE genérico y WebUSB genérico.
2. Los tests de adaptadores cubren conexión, descubrimiento, fragmentos y cancelación.
3. `/printer-test` explica BLE vs SPP y muestra el mensaje de error.
4. `lint`, `typecheck`, `test`, `build`, `seed:check` e `images:check` pasan.
5. El dueño prueba con su `IM.14`; si es SPP, se documenta y se usa USB/OTG o app del fabricante.
