# Tareas 017 — Catálogo y precios actualizados

- Spec: `specs/017-catalogo-precios/spec.md`
- Plan: `specs/017-catalogo-precios/plan.md`
- Estado: en implementación (2026-12-16)

## Fase 1 — Datos

- [x] **T-017-01 · Actualizar semilla**
  Aplicar los 36 productos, precios, unidades, renombres, Mole único y Salsas en
  `backend/app/seeds/catalog.json`; sincronizar el frontend.
  Hecho cuando `seed:check` pasa y los conteos coinciden.
  RF: RF-017-01…09

- [x] **T-017-02 · Imágenes y prompts**
  Conservar imágenes de SKU activos, renombrar mole, declarar respaldos de productos nuevos y
  escribir `prompts.md`.
  Hecho cuando `images:check` pasa y cada producto nuevo tiene prompt.
  RF: RF-017-10, 11

## Fase 2 — Verificación y publicación

- [x] **T-017-03 · Tests y gate**
  Actualizar tests de semilla e imágenes; correr lint, typecheck, test, build, seed:check,
  images:check y ruff.
  Hecho cuando todo pasa.
  RF: RF-017-01…11

- [x] **T-017-04 · Aplicar semilla a Supabase**
  Ejecutar el upsert del catálogo en Supabase y verificar los 35 productos activos en la API.
  Hecho cuando `GET /catalog` devuelve el catálogo nuevo.
  RF: RF-017-12

- [x] **T-017-05 · Cerrar documentación**
  Actualizar `specs/README.md` y `MEMORY.md` con el catálogo y la spec nuevos.
  Hecho cuando el estado de la spec y los conteos quedan registrados.

- [x] **T-017-07 · Agrandar el nombre de la tarjeta**
  Subir solo el nombre a `text-lg`/`sm:text-xl`, sin tocar el tamaño de la tarjeta ni los demás
  textos; cubrirlo con test.
  Hecho cuando el test fija las clases del nombre y conserva categoría/precio.
  RF: RF-017-13

- [x] **T-017-08 · Integrar las 12 imágenes nuevas**
  Convertir las imágenes entregadas por el dueño a WebP 512×512 de máximo 60 KB, asociarlas
  a su SKU y quitarlas de `fallbacks`.
  Hecho cuando `images:check` reporta 35 con imagen, 1 respaldo (Momias) y menos de 2 MB.
  RF: RF-017-10, 11

- [ ] **T-017-06 · Validar con el dueño**
  Revisar en el celular los 35 productos, precios y las imágenes del catálogo de la PWA.
  Hecho cuando el dueño confirma el catálogo y las imágenes.
  RF: RF-017-01…11
