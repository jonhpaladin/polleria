# Spec 021 — Sincronización automática sin clave manual

- Estado: activa (2026-12-23); fase A (hotfix) implementada, fase B pendiente
- Spec activa: sí
- Depende de: 004, 008, 019 (planificada) y 020
- Fecha: 2026-12-23

## Contexto y objetivo

Un solo local usa dos dispositivos. El segundo dispositivo no tiene la clave del local, por lo
que sus ventas pendientes no suben: `/sync` responde 401 y el outbox queda en `pending`. El dueño
quiere que la sincronización sea automática, sin que la otra persona escriba claves ni haga algo.

Para no depender de una actualización de la PWA instalada, se hace primero un **hotfix de
backend**: las rutas de sincronización, ventas e reportes dejan de exigir la clave durante la
transición. Después, cuando el dueño confirme que las ventas pendientes ya están en Supabase y
exista un respaldo de la base, se implementa la **fase B** de esta misma spec: registro
automático de dispositivo con token invisible y retiro de la apertura temporal.

## Fase A — Hotfix temporal (implementada)

- **RF-021-01**: `POST /sync`, `GET /sales` y `GET /reports/daily` aceptan peticiones sin
  `X-Device-Key` mientras dure el hotfix; una clave válida o incorrecta no bloquea la petición.
- **RF-021-02**: `POST /sales/{uuid}/void` sigue exigiendo `DEVICE_KEY`; no se abre la anulación.
- **RF-021-03**: NO SE MODIFICAN Dexie, el outbox, el payload de `/sync` ni el frontend; los
  pendientes del dispositivo viejo se drenan solos al abrir la app o en la siguiente pasada de
  30 segundos, respetando el backoff de hasta 5 minutos.
- **RF-021-04**: la actualización de la PWA o la recarga no borran ventas pendientes; el outbox
  sigue en IndexedDB.

## Fase B — Registro automático de dispositivo (pendiente)

- **RF-021-05**: AL ABRIR la PWA nueva, genera un identificador de dispositivo y se registra
  automáticamente contra el backend; guarda el token sin mostrar pantallas ni pedir claves.
- **RF-021-06**: LAS PETICIONES a `/sync`, `/sales`, `/reports/daily` y anulaciones usan el token
  del dispositivo; el backend lo asocia a un dispositivo activo y permite revocarlo.
- **RF-021-07**: LA CLAVE manual anterior se acepta como compatibilidad durante la transición;
  después de confirmar que todos los dispositivos usan token, la apertura temporal de la fase A
  se retira.
- **RF-021-08**: EL TOKEN se guarda fuera de Dexie (localStorage) y no cambia el esquema ni la
  cola de ventas pendientes.
- **RF-021-09**: LA especificación 019 de sucursales podrá asociar el dispositivo a una sucursal
  mediante login con contraseña por sucursal, sin romper este registro automático.

## Fuera de alcance

- Login con 3 contraseñas por sucursal (spec 019).
- Cambiar el payload de `/sync` o el esquema de Dexie.
- Forzar la actualización de una PWA ya instalada en modo «prompt».
- Reimprimir o anular ventas de otro dispositivo.

## Decisiones

- **D-021-01**: para lograr cero acción en el dispositivo actual, la fase A abre `/sync`,
  `/sales` y `/reports/daily` temporalmente; se acepta el riesgo de API abierta hasta la fase B.
- **D-021-02**: la fase B no se implementa hasta que el dueño confirme que las ventas pendientes
  ya llegaron a Supabase y se haya respaldado la base.
- **D-021-03**: la frecuencia de sincronización sigue en 30 segundos con la app abierta.

## Criterios de aceptación

1. Fase A: un dispositivo sin clave sincroniza sus ventas pendientes sin actualizar la PWA. ✅
2. Fase A: `/sales`, `/reports/daily` y `/sync` responden sin clave; la anulación sigue protegida. ✅
3. Fase B: un dispositivo nuevo obtiene token automáticamente y sincroniza sin clave manual. ⏳
4. Fase B: se retira la apertura temporal después del respaldo y la confirmación del dueño. ⏳
