# Spec 023 — Corte del día con datos del backend en otro dispositivo

- Estado: activa (2026-12-23); implementada, falta validar en campo
- Spec activa: sí
- Depende de: 006, 020, 021 y 022
- Fecha: 2026-12-23

## Contexto y objetivo

`Corte del día` armaba el reporte solo con los tickets locales. En un dispositivo distinto al
que hizo las ventas, el corte aparecía en $0 aunque el backend ya tuviera las ventas
sincronizadas; la sección de conciliación sí consultaba el backend, pero no alimentaba el corte.

Esta spec usa el reporte agregado y las ventas sincronizadas del backend como respaldo del corte
cuando este dispositivo no tiene ventas locales de ese día. No agrega endpoints ni cambia el
esquema de datos.

## Requisitos funcionales (EARS)

- **RF-023-01**: SI el reporte local del día tiene 0 tickets y $0 y el backend devuelve ventas
  sincronizadas para la misma fecha, EL CORTE muestra los totales, tickets, promedio, métodos de
  pago, productos y categorías del backend.
- **RF-023-02**: EN ese caso, EL CORTE muestra las ventas sincronizadas como `Venta <UUID corto>`
  con etiqueta «Sincronizada» y sin botón de anular, porque la anulación local no aplica a otro
  dispositivo.
- **RF-023-03**: EL CORTE avisa que está mostrando datos del backend y no presenta una
  conciliación contra ventas locales inexistentes.
- **RF-023-04**: SI el usuario cierra o recalcula la caja en ese dispositivo, la foto del corte
  se calcula con el reporte efectivo (backend), no con el reporte local vacío.
- **RF-023-05**: SI el dispositivo sí tiene ventas locales, EL CORTE conserva exactamente el
  comportamiento local y la conciliación actual.
- **RF-023-06**: SI el backend no responde, EL CORTE local no se bloquea y mantiene su aviso de
  «sin conciliación».

## Decisiones

- **D-023-01**: solo se usa el backend como respaldo cuando el corte local está completamente
  vacío; si hay ventas locales y remotas distintas, la conciliación sigue mostrando la diferencia.
- **D-023-02**: el detalle de ventas remotas es de solo lectura; no se anula desde el corte de
  otro dispositivo.
- **D-023-03**: se reutilizan `GET /reports/daily` y `GET /sales`; no hay migración ni cambio de
  contrato.

## Criterios de aceptación

1. En la laptop, sin ventas locales, el corte de ayer muestra los totales del celular. ✅
2. El detalle remoto aparece sin opción de anular y con aviso de datos del backend. ✅
3. Cerrar caja desde ese corte usa el total efectivo del backend. ✅
4. El comportamiento local y la conciliación existente se conservan. ✅
5. Tests, lint, typecheck, build, seed:check, images:check, pytest y ruff en verde. ✅
