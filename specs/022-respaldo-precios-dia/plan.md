# Plan 022 — Respaldo automático de precios del día

1. Migración `0005_daily_prices` con tabla normalizada, RLS y permisos para `polleria_api`.
2. Backend: modelo `DailyPriceRow`, esquemas de contrato, repositorio y router
   `GET/PUT /daily-prices/{business_date}`; pruebas de contrato y validación.
3. Frontend: cliente `dailyPricesApi`, marca local `dailyPricesEdited:<fecha>` y módulo
   `dailyPriceSync` con fusión local/remota.
4. `useDailyPrices`: sincronización al abrir, guardar, recuperar conexión, enfocar y cada 60 s;
   aplicar la remota solo si no hay ediciones locales pendientes.
5. Actualizar textos de Respaldo/Precios del día, pruebas y documentación; aplicar la
   migración en Supabase y publicar.

Archivos principales: `backend/alembic/versions/0005_daily_prices.py`,
`backend/app/models/daily_price.py`, `backend/app/schemas/daily_prices.py`,
`backend/app/repositories/daily_prices.py`, `backend/app/routers/daily_prices.py`,
`frontend/src/lib/dailyPricesApi.ts`, `frontend/src/lib/dailyPriceSync.ts`,
`frontend/src/lib/dailyPriceRepository.ts`, `frontend/src/hooks/useDailyPrices.ts`.
