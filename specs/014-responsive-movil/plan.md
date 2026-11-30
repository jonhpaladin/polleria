# Plan 014 — Responsive de precios y logo

- Spec: `specs/014-responsive-movil/spec.md`
- Constitución: `docs/constitution.md` v1.0
- Estado: implementación (2026-11-30)
- Dependencias: 005, 006 y 009 cerradas

## 1. Archivos

| Archivo | Responsabilidad | RF |
|---|---|---|
| `frontend/src/components/pos/DailyPricesTab.tsx` | Tarjetas móviles, tabla desktop y errores por campo | 01…05 |
| `frontend/src/lib/dailyPrices.ts` | `MAX_DAILY_PRICE_CENTS` y `parseDailyPrice` | 03, 04 |
| `frontend/src/lib/dailyPriceRepository.ts` | Guardia de persistencia | 04 |
| `frontend/src/hooks/useDailyPrices.ts` | Mensaje de límite al guardar | 03 |
| `frontend/src/components/ui/BrandMark.tsx` | Logo raster de la mascota | 06 |
| `frontend/src/assets/brand/mascot-logo.webp` | Asset 256×256 | 06 |
| `frontend/src/App.tsx` | Evitar scroll horizontal de página | 07 |

No se toca backend, API, Dexie ni contratos de sincronización.

## 2. Layout

- Un solo conjunto de inputs.
- En móvil (`<768px`): tabla `block`, `thead` oculto, cada `tr` es una tarjeta con producto y
  tres campos apilados, etiquetas visibles y ancho completo.
- En desktop (`≥768px`): tabla clásica de cuatro columnas, inputs de 32 unidades.
- El contenedor no tiene `min-width` en móvil; el scroll horizontal solo existe en desktop si
  hiciera falta.

## 3. Límite de precio

- `MAX_DAILY_PRICE_CENTS = 30_000`.
- `parseDailyPrice` reutiliza `parseOptionalPrice` y lanza `DailyPriceLimitError` si supera.
- La UI valida al salir del campo y al guardar; muestra “El precio máximo es $300.00.”.
- El repositorio vuelve a validar antes de escribir; un fallo no altera la hoja.
- No se recorta el valor automáticamente.

## 4. Logo

- Recorte cuadrado de la mascota del set visual, 256×256 WebP.
- `BrandMark` renderiza `<img alt="" aria-hidden>`; el nombre “Pollería El Wero” sigue siendo el
  texto accesible.
- Contenedor circular; sin saltos de layout.

## 5. Pruebas

- `parseDailyPrice`: 300.00 válido, 300.01/1000 inválidos, vacío válido.
- Repositorio: no persiste >300 y conserva la fila anterior.
- UI: error de máximo, corrección a 300.00, guardado; borradores y errores existentes.
- `lint`, `typecheck`, `test`, `build`, `seed:check` e `images:check`.
- Revisión manual a 360/390/768 px.

## 6. Riesgos

- La tabla con `display:block` en móvil conserva semántica de tabla; los labels siguen asociados.
- El recorte del logo incluye el fondo del set; se muestra en un círculo pequeño de 40 px.
- Los precios ya guardados >300 se marcan al editar; el usuario debe corregirlos.
