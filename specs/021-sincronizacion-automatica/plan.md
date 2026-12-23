# Plan 021 — Sincronización automática sin clave manual

## Fase A — Hotfix (hecha)

1. Quitar `Depends(require_device)` de `/sync`, `/sales` (GET) y `/reports/daily`; conservar la
   dependencia en `POST /sales/{uuid}/void`.
2. Actualizar tests de auth/sales history: sin clave, con clave y con clave incorrecta aceptan;
   la anulación sigue rechazando sin clave.
3. Documentar la apertura temporal en `docs/seguridad.md`, `specs/README.md` y `MEMORY.md`.
4. Publicar backend; el frontend no necesita cambios.

## Fase B — Registro automático (pendiente)

1. Migración `devices`: `id`, `token_hash`, `name`, `active`, `created_at`, `last_seen_at`
   (y `branch_id` cuando exista la 019).
2. Backend: `POST /devices/register` sin credenciales que crea un dispositivo y devuelve el token
   una sola vez; `require_device` acepta token nuevo o `DEVICE_KEY` legacy; agrega revocación.
3. Frontend: al arrancar, si no hay token, registrarse en segundo plano y guardar token en
   `localStorage`; enviar `X-Device-Token` en sync, sales, reports y void; reintentar el registro
   sin bloquear la venta.
4. Después de que el dueño confirme las ventas pendientes y respalde la base, retirar la
   apertura temporal de la fase A y dejar solo token/clave legacy controlada.
5. Tests de aislamiento, revocación, compatibilidad de outbox y frecuencia de 30 s.
