# Spec 016 — Impresora solo RawBT y administración sin clave

- Estado: cerrada por ratificación del dueño (2026-12-15)
- Spec activa: no
- Depende de: 008, 015 y `docs/constitution.md` v1.0
- Fecha: 2026-12-15

## Contexto y objetivo

La Ele-Gate IM.14 usa Bluetooth clásico (SPP). Se confirmó que RawBT imprime cuando la
impresora y sus permisos están configurados. La UI seguía mostrando “Conectar Bluetooth (BLE)”
y “Sin impresora”, lo que confundía. Además, el dueño pidió quitar la clave de administración
para editar precios sin escribirla cada vez.

El cambio deja **RawBT como método principal** de impresión, oculta la conexión BLE y muestra
“Impresora lista (RawBT)” después de usarlo. También elimina la clave de administración de la
UI y de la API.

## Usuarios / actores

- **Cajero/a**: imprime por RawBT y ve si ya se usó en el dispositivo.
- **Dueño/encargado**: abre el engrane y edita precios sin clave.
- **Sistema local**: conserva cola, venta y sincronización.

## Requisitos funcionales (EARS)

- **RF-016-01**: LA UI de Impresora NO muestra “Conectar Bluetooth (BLE)”; RawBT es la acción
  principal.
- **RF-016-02**: DESPUÉS de abrir RawBT para un ticket o prueba, EL SISTEMA recuerda en
  `localStorage` que RawBT ya se usó y muestra “Impresora lista (RawBT)”.
- **RF-016-03**: SI no se ha usado RawBT, EL SISTEMA muestra “RawBT no configurado” y el botón
  “Probar RawBT (SPP)”.
- **RF-016-04**: EL DIAGNÓSTICO `/printer-test` ya no ofrece conectar BLE; conserva RawBT, USB
  opcional y la ayuda de permisos de RawBT.
- **RF-016-05**: CUANDO se abre el engrane de administración, EL SISTEMA carga el catálogo y
  permite editar sin pedir clave de administración.
- **RF-016-06**: LA API `/admin/*` ya no exige `X-Admin-Key`; `DEVICE_KEY` sigue protegiendo
  `/sync` y `/reports/*`.
- **RF-016-07**: EL TICKET RawBT selecciona explícitamente cp858 (`ESC t 19`) para conservar
  acentos y ñ; no debe salir `POLLER?A`.
- **RF-016-08**: CUANDO se imprime por RawBT, EL SISTEMA cierra los trabajos pendientes de ese
  ticket para que el contador de impresión no quede en 1.
- **RF-016-09**: EN la venta e historial, el botón principal es `Imprimir/Reimprimir (RawBT)`;
  “Guardar para impresora USB” queda como opción secundaria.
- **RF-016-10**: EL DIÁLOGO de impresora permite limpiar los tickets pendientes viejos sin
  borrar ventas ni tickets impresos.

## Nota de seguridad

Quitar `ADMIN_KEY` deja `/admin/*` abierto a cualquiera que conozca la URL de la API. El dueño
lo pidió explícitamente; si se necesita protección de nuevo, se restaura la dependencia de
autenticación y la UI de clave. La clave del local (`DEVICE_KEY`) no se toca.

## Fuera de alcance

- RawBT como servicio de impresión de Android.
- Impresión iOS.
- Cambios de cola, encoder, ventas o precios.

## Criterios de finalización

1. El diálogo no muestra BLE y sí “Probar RawBT (SPP)”.
2. Tras usar RawBT, el badge/diálogo muestran “Impresora lista (RawBT)”.
3. El engrane abre el editor sin campo de clave.
4. `/admin/*` responde sin `X-Admin-Key`; `/sync` sigue exigiendo `DEVICE_KEY`.
5. `lint`, `typecheck`, `test`, `build`, `seed:check` e `images:check` pasan.
