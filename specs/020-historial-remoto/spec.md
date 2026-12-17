# Spec 020 — Historial remoto automático

- Estado: activa (2026-12-17)
- Spec activa: sí
- Depende de: 004, 008, 013 y 017
- Fecha: 2026-12-17

## Contexto y objetivo

Las ventas del celular sí se sincronizan con Supabase, pero el «Historial» de la laptop solo lee
la base local de ese dispositivo; por eso ayer no aparecían las ventas cobradas en el celular.
El respaldo JSON existente es manual y no es un respaldo automático en la nube.

Esta iteración hace que el historial consulte automáticamente las ventas ya sincronizadas del
backend y las una con las locales, sin descargar ni restaurar archivos. El respaldo local de
cortes, pendientes y precios del día sigue siendo manual.

## Requisitos funcionales (EARS)

- **RF-020-01**: EL BACKEND expone `GET /sales?from=AAAA-MM-DD&to=AAAA-MM-DD`, protegido con la
  clave del local, y devuelve las ventas sincronizadas del rango inclusivo con sus líneas,
  importes como string de dos decimales, estado y datos de anulación.
- **RF-020-02**: EL HISTORIAL consulta automáticamente ese endpoint al abrir, cambiar el rango,
  recuperar conexión o pulsar «Actualizar», y muestra las ventas sincronizadas aunque se hayan
  cobrado en otro dispositivo.
- **RF-020-03**: EL HISTORIAL fusiona ventas locales y remotas por `client_order_uuid` sin
  duplicar; la copia local tiene prioridad para conservar folio y estado local de anulación.
- **RF-020-04**: LAS VENTAS remotas se muestran como `Venta <8 caracteres del UUID>` con la
  etiqueta «Sincronizada», su hora, pago, total y líneas; no se reimprimen desde el historial
  remoto.
- **RF-020-05**: SI falta la clave del local (401/403), EL HISTORIAL muestra un aviso y conserva
  las ventas locales; si la API falla por red, muestra las locales y avisa que no pudo consultar
  las sincronizadas.
- **RF-020-06**: LA BÚSQUEDA acepta folio local o prefijo del UUID; el resumen y el CSV usan el
  conjunto fusionado. El backend devuelve como máximo 500 ventas por rango.
- **RF-020-07**: NO SE MODIFICAN Dexie, el outbox ni el contrato de `/sync`; la nueva consulta es
  de solo lectura y las ventas antiguas sin folio remoto se muestran con su UUID corto.

## Fuera de alcance

- Respaldo automático completo de cortes, pendientes o precios del día.
- Enviar el folio local en `/sync` o agregar columnas de folio al backend.
- Reimprimir, anular o editar ventas remotas desde otro dispositivo.
- Sincronización en tiempo real por WebSocket o notificaciones push.

## Decisiones

- **D-020-01**: se reutiliza la tabla `sales` y la autenticación `require_device`; no hay tabla
  de respaldos ni cambios de esquema.
- **D-020-02**: las ventas remotas se identifican por UUID corto porque el backend no guarda el
  folio local; no se toca `/sync` en este cambio.
- **D-020-03**: la consulta remota es tolerante a fallos: el historial local nunca se bloquea.

## Criterios de aceptación

1. `GET /sales` exige clave y devuelve ventas del rango con importes y líneas correctos. ✅
2. La laptop muestra una venta cobrada en el celular sin descargar archivos. ✅
3. Una venta local y la misma sincronizada no se duplican. ✅
4. Sin red o sin clave, el historial local sigue visible con un aviso. ✅
5. Tests, lint, typecheck, build, seed:check, images:check, pytest y ruff en verde. ✅
