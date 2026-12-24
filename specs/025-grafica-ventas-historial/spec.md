# Spec 025 — Gráfica de ventas por día en el Historial

- Estado: activa (2026-12-24); implementada, falta validar en campo
- Spec activa: sí
- Depende de: 013, 020 y 023
- Fecha: 2026-12-24

## Contexto y objetivo

El Historial ya muestra los tickets locales y sincronizados de un rango, pero no permite ver de
un vistazo qué días vendieron más y cuáles menos. Se agrega una gráfica de barras por día,
calculada con las ventas activas del mismo rango seleccionado.

## Requisitos funcionales (EARS)

- **RF-025-01**: EL HISTORIAL muestra una gráfica «Ventas por día» debajo del resumen y antes de
  la lista de tickets.
- **RF-025-02**: CADA DÍA del rango seleccionado tiene una barra con la suma de ventas activas
  (sin anuladas); los días sin ventas aparecen en cero para identificar los días flojos.
- **RF-025-03**: LA GRÁFICA usa el conjunto fusionado de ventas locales y sincronizadas del
  mismo filtro de fechas; no depende de la búsqueda por folio.
- **RF-025-04**: LA GRÁFICA muestra el máximo del rango con su fecha, cuántos días tuvieron
  ventas y una etiqueta accesible por barra con fecha, total y número de ventas.
- **RF-025-05**: LOS RANGOS largos se desplazan horizontalmente sin romper la pantalla móvil; no
  se agregan dependencias de gráficas.
- **RF-025-06**: SI no hay ventas en el rango, la gráfica muestra «Sin ventas en el rango
  seleccionado»; si el rango es inválido, no se dibuja.
- **RF-025-07**: LAS FECHAS se generan con aritmética de calendario sin zona horaria del
  dispositivo y sin `new Date("AAAA-MM-DD")` ni `toISOString()` para claves de día.

## Decisiones

- **D-025-01**: gráfica nativa con barras HTML/CSS; no se instala una librería de gráficas.
- **D-025-02**: se grafican ventas activas (mismo criterio que «Ventas activas» del resumen),
  no el total de tickets anulados.
- **D-025-03**: se muestran todos los días del rango; la barra cero es útil para comparar.

## Criterios de aceptación

1. Al elegir «Últimos 7 días» se ven 7 barras con ventas por día. ✅
2. Las ventas del celular y la laptop se suman por día en el mismo rango. ✅
3. Un día sin ventas aparece en cero y el máximo se identifica. ✅
4. La gráfica es accesible y no desborda la pantalla. ✅
5. Tests, lint, typecheck, build, seed:check, images:check, pytest y ruff en verde. ✅
