# Tareas 018 — Hotfix de peso editable y dirección del ticket

- Spec: `specs/018-hotfix-peso-ticket/spec.md`
- Plan: `specs/018-hotfix-peso-ticket/plan.md`
- Estado: en implementación (2026-12-16)

## Fase 1 — Peso

- [x] **T-018-01 · Parser y rango de gramos**
  Aceptar gramos enteros de 1 a 20,000 y convertir texto en kilos con punto o coma a gramos.
  Hecho cuando `parseKgInput("1.050")` y `parseKgInput("2,100")` devuelven enteros y los
  inválidos `null`.
  RF: RF-018-01, 02, 04

- [x] **T-018-02 · Input editable en WeightControls**
  Agregar campo de kilos con borrador local, errores, atajos y ±250 g; avisar validez.
  Hecho cuando escribir `1.050` emite 1050 g y un texto inválido no emite cambio.
  RF: RF-018-01, 02, 03

- [x] **T-018-03 · Bloquear Agregar con peso inválido**
  Deshabilitar «Agregar» en la hoja mientras el peso escrito no sea válido.
  Hecho cuando el test de hoja no agrega con `2.1000` y sí con `1.050`.
  RF: RF-018-03

## Fase 2 — Ticket y calidad

- [x] **T-018-04 · Dirección en el ticket**
  Imprimir `Porvenir 275` debajo de `POLLERÍA EL WERO` y antes de `Pollo y complementos`.
  Hecho cuando el test verifica el orden en los bytes.
  RF: RF-018-05

- [x] **T-018-05 · Tests y gate**
  Cubrir parser, controles, hoja, carrito y encoder; correr lint, typecheck, test, build,
  seed:check, images:check y ruff.
  Hecho cuando todo pasa.
  RF: RF-018-06

- [ ] **T-018-06 · Validar con el dueño**
  Confirmar en el celular que se puede escribir `1.050`/`2.100` y que el ticket muestra
  `Porvenir 275`.
  Hecho cuando el dueño lo verifica en campo.
  RF: RF-018-01…05
