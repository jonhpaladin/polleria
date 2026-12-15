# Plan 016 — RawBT principal y administración abierta

- Spec: `specs/016-simplificar-admin/spec.md`
- Estado: implementación (2026-12-15)

## Cambios

| Archivo | Responsabilidad | RF |
|---|---|---|
| `frontend/src/types/print.ts` | `rawbtReady` en el estado | 02, 03 |
| `frontend/src/printer/PrinterService.ts` | Recordar RawBT usado en localStorage | 02, 03 |
| `frontend/src/components/printer/PrinterDialog.tsx` | Ocultar BLE, mostrar RawBT listo | 01…03 |
| `frontend/src/pages/PrinterTestPage.tsx` | Diagnóstico sin BLE | 04 |
| `frontend/src/components/pos/AdminDialog.tsx` | Editor sin clave | 05 |
| `frontend/src/lib/adminApi.ts` | Requests sin `X-Admin-Key` | 06 |
| `backend/app/routers/admin.py` | Quitar dependencia `require_admin` | 06 |
| `backend/app/auth.py` | Dejar solo `require_device` | 06 |

## RawBT

- La app no puede consultar el estado real de RawBT; `rawbtReady` significa “ya se usó en este
  dispositivo”, no una conexión Bluetooth viva.
- Se guarda en `localStorage` (`polleria:rawbt-ready`).
- USB/OTG queda como opción secundaria; “Imprimir con el sistema” sigue como fallback.

## Administración

- `AdminDialog` carga `GET /admin/catalog` al abrir y guarda sin encabezado de clave.
- La API deja de aplicar `require_admin`; el rate limit de intentos de admin se elimina.
- `DEVICE_KEY` y `require_device` permanecen intactos para `/sync` y reportes.

## Pruebas

- `adminApi.test`: catálogo/PUT sin `X-Admin-Key`.
- `test_auth.py`: admin abierto; sync/reportes siguen protegidos.
- `PrinterDialog.test`: no hay botón BLE, sí RawBT.
- Gate completo.
