# Spec 024 — Impresión de todos los tickets y corte del día

- Estado: activa (2026-12-23); implementada, falta validar en campo
- Spec activa: sí
- Depende de: 006, 009, 015, 020 y 023
- Fecha: 2026-12-23

## Contexto y objetivo

Al final del día, el dueño quiere imprimir en la misma impresora de tickets todos los tickets
del día y las estadísticas del corte: total vendido, número de ventas y total por categoría.

El corte ya tiene el reporte efectivo (local o backend), las ventas locales y las ventas
sincronizadas. Esta spec agrega un botón que arma un solo documento ESC/POS para RawBT con el
resumen del día seguido de todos los tickets.

## Requisitos funcionales (EARS)

- **RF-024-01**: EL CORTE DEL DÍA muestra un botón para imprimir el resumen del día y todos los
  tickets de esa fecha, usando la misma impresora RawBT de los tickets normales.
- **RF-024-02**: EL DOCUMENTO imprime primero el encabezado del negocio y «CORTE DEL DÍA» con
  fecha, ventas, total vendido y desglose por categoría; después imprime todos los tickets del
  día en orden cronológico.
- **RF-024-03**: CADA TICKET conserva el formato actual de 58 mm; los locales llevan su folio y
  los remotos se identifican como `Venta <UUID corto>`. Los anulados se incluyen marcados como
  `*** ANULADO ***`; las estadísticas del corte los excluyen.
- **RF-024-04**: SI el corte está mostrando datos del backend (spec 023), EL BOTÓN imprime el
  resumen y los tickets sincronizados del backend; si el corte es local, imprime los tickets
  locales.
- **RF-024-05**: SI no hay tickets, EL BOTÓN permite imprimir el corte del día con «Sin ventas»;
  después de abrir RawBT muestra confirmación o error sin bloquear la UI.
- **RF-024-06**: LA IMPRESIÓN usa un solo envío `rawbt:base64` con cp858, marca RawBT como listo
  y no modifica Dexie, outbox ni `/sync`.
- **RF-024-07**: LAS PRUEBAS cubren el documento ESC/POS, la etiqueta de venta remota, el botón
  del corte y la puerta de calidad completa.

## Fuera de alcance

- Imprimir un ticket por trabajo separado o agregar corte automático de papel.
- Impresión por AirPrint/sistema desde este botón.
- Cambiar el formato del ticket individual o los datos del corte.
- Enviar esta impresión a la nube.

## Decisiones

- **D-024-01**: un solo documento ESC/POS con resumen + tickets en un solo RawBT para no pedir
  confirmaciones repetidas.
- **D-024-02**: el resumen va primero para que las estadísticas no se pierdan si el papel se
  termina durante los tickets.
- **D-024-03**: se imprimen todos los tickets del día, incluidos los anulados; las métricas
  mantienen la regla del corte de excluir anulados.
- **D-024-04**: las ventas remotas usan etiqueta `Venta <UUID corto>` porque el backend no
  guarda el folio local.
