# Spec 022 — Respaldo automático de precios del día

- Estado: activa (2026-12-23); implementada, falta validar en campo
- Spec activa: sí
- Depende de: 002, 008, 014, 017 y 021
- Fecha: 2026-12-23

## Contexto y objetivo

El respaldo manual JSON ya incluye las hojas de precios del día (`dailyPrices`), pero —a
diferencia de las ventas— esas hojas solo vivían en el IndexedDB de cada dispositivo. Si se
perdía el dispositivo o se borraban los datos, los precios del día no se recuperaban de la nube.

Esta spec agrega un respaldo automático de la hoja diaria en Supabase. Además, si la hoja local
no tiene ediciones pendientes y existe una hoja remota más reciente, la app la aplica; así los
dos dispositivos del mismo local comparten los precios del día sin que nadie capture una clave.

## Requisitos funcionales (EARS)

- **RF-022-01**: `PUT /daily-prices/{AAAA-MM-DD}` reemplaza la hoja completa de esa fecha en
  Supabase; `GET /daily-prices/{AAAA-MM-DD}` devuelve la hoja respaldada o una hoja vacía.
- **RF-022-02**: LA PWA sube automáticamente la hoja al abrirla y al guardar cambios; no
  requiere que el usuario pulse un botón de respaldo.
- **RF-022-03**: SI no hay ediciones locales pendientes y existe hoja remota, EL SISTEMA aplica
  la remota; si hay una edición local pendiente o no hay hoja remota, sube la local.
- **RF-022-04**: SI la red o la API fallan, LA HOJA LOCAL se conserva y queda marcada para
  reintentar automáticamente al volver la conexión, cada minuto o al enfocar la app.
- **RF-022-05**: LOS PRECIOS se guardan como `Decimal`/string de dos decimales en el backend y
  como centavos enteros en el frontend; se rechazan precios mayores a $300.00 y productos
  duplicados.
- **RF-022-06**: LAS HOJAS remotas abiertas durante el hotfix de 021 siguen el mismo criterio:
  las rutas de precios del día no exigen clave hasta la fase B de 021.
- **RF-022-07**: EL RESPALDO manual JSON sigue incluyendo `dailyPrices`; no se cambia Dexie, el
  outbox ni el payload de `/sync`.

## Modelo

| Tabla | Columnas |
|---|---|
| `daily_prices` | `business_date`, `product_id`, `unit`, `normal_price`, `promotion_price`, `wholesale_price`, `updated_at_utc`; PK `(business_date, product_id)` |

La tabla tiene RLS activo, permisos para `polleria_api` y ningún permiso para
`anon`/`authenticated`. La migración es `0005_daily_prices`.

## Decisiones

- **D-022-01**: última escritura gana. Una edición local pendiente (guardada sin respaldar) se
  sube antes que la remota para no perder cambios del dispositivo.
- **D-022-02**: si no hay edición local pendiente, la hoja remota es la fuente de verdad.
- **D-022-03**: la hoja remota se fusiona conservando productos locales que aún no estén en la
  nube; nunca se eliminan productos activos por una hoja remota incompleta.
- **D-022-04**: el respaldo automático sube la hoja abierta de cada día; los cortes, pendientes
  y el historial local siguen usando el respaldo manual JSON.

## Criterios de aceptación

1. Guardar precios del día los sube solos y se pueden consultar en otro dispositivo. ✅
2. Una hoja remota se aplica en la laptop sin borrar borradores locales sin guardar. ✅
3. Sin red, la hoja local sigue funcionando y se reintenta el respaldo. ✅
4. La migración existe en Supabase y la API responde sin clave durante el hotfix de 021. ✅
5. Tests, lint, typecheck, build, seed:check, images:check, pytest y ruff en verde. ✅
