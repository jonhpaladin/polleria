# Spec 018 — Hotfix de peso editable y dirección del ticket

- Estado: activa (2026-12-16)
- Spec activa: sí
- Depende de: 002, 005, 007, 009 y 017
- Fecha: 2026-12-16

## Contexto y objetivo

En el mostrador el cajero necesita capturar pesos que no siempre son múltiplos de 250 g, por
ejemplo `1.050` o `2.100` kg. Hoy la hoja del producto y el carrito solo ofrecen atajos y ±250 g.
Además, el ticket debe mostrar la dirección **Porvenir 275** debajo de «Pollería El Wero».

El hotfix agrega un campo editable en kilos que conserva el estado interno en gramos enteros y
añade la dirección al encabezado del ticket, sin cambiar carrito, outbox, esquema ni backend.

## Requisitos funcionales (EARS)

- **RF-018-01**: EL CONTROL de peso de la hoja del producto y del carrito permite escribir kilos
  con punto o coma y hasta tres decimales (`1.050`, `2.100`, `1,05`), convirtiéndolos a gramos
  enteros.
- **RF-018-02**: EL SISTEMA acepta pesos enteros de 1 g a 20,000 g sin exigir múltiplos de
  250 g; los atajos `0.500/1.000/1.500/2.000 kg` y los botones ±250 g siguen funcionando.
- **RF-018-03**: SI el texto escrito no es un peso válido, EL SISTEMA muestra un error y no
  modifica el peso; en la hoja del producto «Agregar» queda deshabilitado hasta corregirlo.
- **RF-018-04**: EL PESO guardado en carrito, ticket y outbox sigue siendo un entero en gramos;
  no se introducen flotantes ni cambios de contrato.
- **RF-018-05**: EL TICKET imprime `Porvenir 275` centrado inmediatamente debajo de
  «POLLERÍA EL WERO», antes de «Pollo y complementos».
- **RF-018-06**: LAS PRUEBAS cubren texto válido e inválido, atajos, integración con hoja y
  carrito, y la dirección del ticket; la puerta de calidad queda verde.

## Fuera de alcance

- Cambiar el esquema de Dexie, `/sync`, el outbox o las migraciones.
- Rediseñar la hoja del producto, el carrito o el ticket.
- Cambiar el máximo de 20 kg o los atajos actuales.

## Decisiones

- **D-018-01**: la captura se hace en kilos y se convierte por aritmética entera a gramos; se
  aceptan punto y coma decimal, hasta tres decimales.
- **D-018-02**: el rango de peso es 1–20,000 g; los botones ±250 g se deshabilitan cuando el
  siguiente paso saldría del rango.
- **D-018-03**: los textos inválidos no se aplican; al salir del campo se muestra la ayuda.
- **D-018-04**: la dirección se imprime como línea propia, sin etiqueta adicional.
