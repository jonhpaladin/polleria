# Plan 017 — Catálogo y precios actualizados

1. Actualizar `backend/app/seeds/catalog.json` con los 35 productos, precios y unidades de la
   spec; retirar los tres moles anteriores y crear `MOLE`.
2. Generar `frontend/src/data/seedCatalog.json` con `npm run seed:sync`.
3. Renombrar la imagen de mole a `mole.webp`, conservar las imágenes de los SKU que siguen
   activos y declarar los respaldos de los 12 productos nuevos en `productImageMap.json`.
4. Escribir `prompts.md` con el estilo base de 003 y un prompt por cada producto nuevo o con
   imagen a reemplazar.
5. Actualizar pruebas de semilla y de imágenes; correr la puerta de calidad.
6. Aplicar la semilla a Supabase y verificar `GET /catalog`.
7. Actualizar `specs/README.md`, `MEMORY.md` y cerrar tareas.

## Archivos

| Archivo | Cambio |
|---|---|
| `backend/app/seeds/catalog.json` | 35 productos activos, precios y unidades nuevos |
| `frontend/src/data/seedCatalog.json` | Copia generada por `seed:sync` |
| `frontend/src/data/productImageMap.json` | Mapa de 23 imágenes y 12 respaldos |
| `frontend/src/assets/products/mole.webp` | Imagen única de Mole |
| `frontend/src/lib/productImages.test.ts` | Conteos de 35 activos, 23 imágenes y 12 respaldos |
| `backend/tests/test_seed.py` | Timestamp y validaciones del catálogo nuevo |
| `specs/017-catalogo-precios/prompts.md` | Prompts para imágenes nuevas |
| `specs/README.md`, `MEMORY.md` | Estado de la spec y del catálogo |

Sin dependencias nuevas; no hay migraciones de esquema ni cambios de Dexie.
