# Plan 023 — Corte del día con datos del backend

1. Agregar `dailyReportFromRemote` y `resolveDailyReport` en `frontend/src/lib/reports.ts`.
2. Ampliar `useReports` para consultar `GET /sales` junto con `GET /reports/daily`, exponer
   `remoteTickets` y guardar el corte con el reporte efectivo.
3. En `ReportsTab`, usar el reporte efectivo cuando el local esté vacío, mostrar ventas remotas
   de solo lectura, aviso de origen y una conciliación sin diferencias locales falsas.
4. Pasar `remoteTickets` desde `App.tsx`; agregar pruebas de conversión, fallback y UI.
5. Correr la puerta de calidad y actualizar documentación/MEMORY.

Sin cambios de backend, migraciones, Dexie ni outbox.
