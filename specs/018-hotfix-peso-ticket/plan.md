# Plan 018 — Hotfix de peso editable y dirección del ticket

1. En `frontend/src/lib/weight.ts`, permitir gramos enteros de 1 a 20,000 y agregar
   `formatKgInput` / `parseKgInput` con aritmética entera.
2. En `WeightControls.tsx`, sustituir el texto fijo por un input de kilos con borrador local,
   validación, atajos y ±250 g; avisar validez a la hoja del producto.
3. En `ProductSheet.tsx`, deshabilitar «Agregar» cuando el peso escrito sea inválido.
4. En `encoder.ts`, agregar `Porvenir 275` debajo del nombre del negocio.
5. Actualizar y agregar pruebas de peso, controles, hoja, carrito y encoder; correr la puerta.

## Archivos

| Archivo | Cambio |
|---|---|
| `frontend/src/lib/weight.ts` | Rango 1–20,000 g y parser/formateador de kilos |
| `frontend/src/components/pos/WeightControls.tsx` | Input editable de kilos y validación |
| `frontend/src/components/pos/ProductSheet.tsx` | Bloquear «Agregar» con peso inválido |
| `frontend/src/printer/encoder.ts` | Línea `Porvenir 275` en el encabezado |
| `frontend/src/lib/weight.test.ts` y tests de UI/encoder | Cobertura del hotfix |
| `specs/README.md`, `MEMORY.md` | Registro de la spec y estado |

Sin dependencias nuevas; no hay cambios de backend, Dexie ni contratos de sync.
