# Plan 020 — Historial remoto automático

1. Backend: agregar `GET /sales` con rango inclusivo, límite de 500 y `require_device`; reutilizar
   `SqlSaleRepository` con una consulta que carga líneas y serializa importes como string.
2. Frontend: cliente `fetchRemoteSales` con validación de contrato y manejo de 401/red; tipos de
   venta remota e historial unificado.
3. `useHistory`: cargar locales y remotas en paralelo, fusionar por UUID, buscar y exportar;
   recargar remotas al volver en línea.
4. `HistoryTab`: mostrar ventas sincronizadas, avisos de clave/red y conservar reimpresión solo
   para las locales.
5. Pruebas de endpoint, API frontend, fusión y UI; correr la puerta de calidad.

Archivos principales: `backend/app/routers/sales.py`, `backend/app/repositories/sales.py`,
`backend/app/schemas/sales.py`, `frontend/src/lib/salesHistoryApi.ts`,
`frontend/src/lib/historyRepository.ts`, `frontend/src/hooks/useHistory.ts`,
`frontend/src/components/pos/HistoryTab.tsx`, `frontend/src/types/sale.ts` y tests.
