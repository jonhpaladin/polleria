# Plan 024 — Impresión de todos los tickets y corte del día

1. Agregar `folioLabel` opcional a `PrintTicket` y el mapeo `toPrintTicketFromHistory` para
   ventas locales o sincronizadas.
2. En `encoder.ts`, agregar `buildDailyCloseBytes(report, tickets)` con el resumen del corte y
   todos los tickets; en `rawbt.ts`, exponer `openRawBtBytes`.
3. En `PrinterService` y `usePrinter`, agregar `printDailyCloseWithRawBt(report, tickets)`.
4. En `ReportsTab`, agregar el botón, el conteo de tickets y el manejo de estado/aviso; pasar la
   función desde `App`.
5. Agregar pruebas de encoder, UI y Mock de impresora; correr la puerta de calidad.

Sin cambios de backend, Dexie ni outbox.
