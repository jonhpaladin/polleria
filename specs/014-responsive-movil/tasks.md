# Tareas 014 — Responsive de precios y logo

- Spec: `specs/014-responsive-movil/spec.md`
- Plan: `specs/014-responsive-movil/plan.md`
- Estado: en implementación (2026-11-30)

## Fase 1 — Precios

- [x] **T-014-01 · Rediseñar la hoja para móvil**
  Convertir la tabla en tarjetas apiladas a menos de 768 px, con un solo conjunto de inputs y
  tabla intacta en desktop.
  Hecho cuando no hay scroll horizontal y los tres campos se ven completos.
  RF: RF-014-01, 02, 07

- [x] **T-014-02 · Validar máximo de $300.00**
  Agregar `parseDailyPrice`, error por campo, validación al salir y al guardar, y guardia en el
  repositorio.
  Hecho cuando 300.00 guarda y 300.01/1000 no.
  RF: RF-014-03, 04

- [x] **T-014-03 · Conservar borradores y accesibilidad**
  Mantener errores, borradores sucios, labels y targets de 48 px en ambos layouts.
  Hecho cuando los tests de la hoja pasan.
  RF: RF-014-05

## Fase 2 — Marca

- [x] **T-014-04 · Crear asset de la mascota**
  Recortar la mascota del set visual a 256×256 WebP.
  Hecho cuando el archivo pesa poco y se ve nítido a 40 px.
  RF: RF-014-06

- [x] **T-014-05 · Cambiar el logo de la cabecera**
  Usar la imagen en `BrandMark` con `alt=""` y contenedor circular.
  Hecho cuando la cabecera conserva el nombre y no salta el layout.
  RF: RF-014-06

## Fase 3 — Calidad

- [x] **T-014-06 · Tests de límite y hoja**
  Cubrir parseo, repositorio, error de UI y guardado en el límite.
  Hecho cuando pasan.
  RF: RF-014-03, 04

- [ ] **T-014-07 · Revisión visual móvil y gate**
  Revisar 360/390/768 px en la PWA, confirmar que no hay scroll horizontal y correr
  lint, typecheck, test, build, `seed:check` e `images:check`; actualizar README y MEMORY.
  Hecho cuando el dueño confirma el layout y todo pasa.
  RF: RF-014-01, 02, 07
