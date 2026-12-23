# Tareas 021 — Sincronización automática sin clave manual

- Spec: `specs/021-sincronizacion-automatica/spec.md`
- Plan: `specs/021-sincronizacion-automatica/plan.md`
- Estado: fase A implementada; fase B pendiente

## Fase A — Hotfix backend

- [x] **T-021-01 · Abrir `/sync`, `/sales` y `/reports/daily` temporalmente**
  Quitar `require_device` de las tres rutas; mantener protegida la anulación.
  Hecho cuando las rutas responden sin clave y la anulación sigue devolviendo 401.
  RF: RF-021-01, 02

- [x] **T-021-02 · Tests y documentación del hotfix**
  Actualizar tests de auth/historial y documentar la apertura temporal en seguridad, README y
  MEMORY.
  Hecho cuando la puerta de calidad pasa y la documentación refleja el estado.
  RF: RF-021-03, 04

- [ ] **T-021-03 · Confirmar en campo los pendientes del otro dispositivo**
  Verificar en Supabase que las ventas pendientes del dispositivo sin clave ya llegaron y que
  su contador de pendientes bajó a 0.
  Hecho cuando el dueño confirma que los datos están completos.
  RF: RF-021-03, 04

## Fase B — Registro automático

- [ ] **T-021-04 · Respaldo previo de la base**
  Descargar un respaldo de Supabase antes de cambiar la autenticación.
  Hecho cuando existe un respaldo verificado fuera del repo.
  RF: RF-021-07

- [ ] **T-021-05 · API de dispositivos y registro automático**
  Crear tabla `devices` y endpoint de registro; aceptar token nuevo y clave legacy; permitir
  revocación.
  Hecho cuando un dispositivo nuevo se registra solo y puede sincronizar sin clave.
  RF: RF-021-05, 06, 07

- [ ] **T-021-06 · Token invisible en la PWA**
  Registrar el dispositivo al arrancar y enviar el token en las peticiones, guardándolo en
  localStorage sin tocar Dexie ni el outbox.
  Hecho cuando no hay pantallas ni claves manuales y los pendientes se conservan.
  RF: RF-021-05, 06, 08

- [ ] **T-021-07 · Retirar la apertura temporal**
  Cerrar las rutas abiertas en la fase A cuando todos los dispositivos usen token.
  Hecho cuando el backend vuelve a exigir token/clave y los dispositivos siguen sincronizando.
  RF: RF-021-07, 09
