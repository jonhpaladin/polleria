# Plan 025 — Gráfica de ventas por día en el Historial

1. Crear `frontend/src/lib/historyChart.ts` con rango de fechas sin zona horaria, suma de ventas
   activas por día, máximo y formateo de etiquetas.
2. Crear `SalesByDayChart` con barras HTML/CSS, scroll horizontal, resumen de máximo/días con
   ventas y etiquetas accesibles.
3. Insertar la gráfica en `HistoryTab` usando `history.tickets` (locales + remotas) y el rango
   `history.from`/`history.to`.
4. Agregar pruebas unitarias de fechas/agregación y pruebas de la gráfica; correr la puerta.
5. Actualizar spec/README/MEMORY.

Sin backend, Dexie ni dependencias nuevas.
