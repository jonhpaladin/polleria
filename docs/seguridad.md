# Seguridad del POS — estado y pasos operativos

Actualizado: 2026-12-28 (rama `feat/026-multisucursal-usuarios`). No escribas contraseñas,
tokens ni cadenas de conexión en el repo, la PWA ni este documento.

## Estado de producción y de la rama 026

Producción (`master`) sigue con migraciones `0001`…`0005` y el hotfix temporal de 021:
`POST /sync`, `GET /sales`, `GET /reports/daily`, `GET/PUT /daily-prices/*` y `/admin/*`
permanecen abiertos hasta desplegar la spec 026. `DEVICE_KEY` solo protege la anulación en esa
versión.

La rama `feat/026-multisucursal-usuarios` implementa la spec 026:

- Login por usuario (`tere`, `tlaquepaque`, `zapopan`, `admin`) con sesiones Bearer.
- Todas las rutas de negocio exigen sesión; solo `/health` y `/auth/login` son públicas.
- Se retiran `DEVICE_KEY`, `ADMIN_KEY` y las rutas abiertas de 021 una vez desplegada.
- Admin solo consulta y edita precios; no vende, no anula, no sincroniza y no usa Dexie.

El despliegue está documentado en `docs/multisucursal-026.md` y queda pendiente de aprobación
del dueño.

## Autenticación (rama 026)

| Control | Implementación |
|---|---|
| Contraseñas | `hashlib.scrypt` (N=2^15, r=8, p=1, sal 16 B, clave 32 B); formato con parámetros |
| Tokens | `secrets.token_urlsafe(32)`; en `public.sessions` solo se guarda SHA-256 |
| Vencimiento | 30 días fijos; logout y reset de contraseña revocan sesiones |
| Fuerza bruta | `login_throttle` en PostgreSQL: 5 fallos/15 min por usuario normalizado, bloqueo 15 min |
| Enumeración | 401 genérico; el mismo conteo y bloqueo se aplica a usuarios inexistentes |
| Transporte | HTTPS; `Authorization: Bearer`; CORS con orígenes exactos |
| Alta/reset | `python -m app.scripts.manage_users` con `POLLERIA_USER_PASSWORD` o consola |

No hay registro público de usuarios ni cambio de contraseña desde la interfaz en esta
iteración. Un reset revoca las sesiones existentes del usuario.

### Sesión vencida sin red

La PWA permite cobrar sin red con una sesión local ya iniciada aunque el token haya vencido.
Al recuperar conexión, las solicitudes y el outbox se pausan si el token venció o fue revocado
y se pide un login nuevo de la misma sucursal. Los tickets y pendientes locales no se borran ni
se reasignan. Cerrar sesión sin red exige login online para volver a cobrar.

## Aislamiento por sucursal

- La sucursal se deriva de la sesión en el backend; nunca se confía en `branch_id` enviado por
  un usuario de sucursal (responde 403).
- `admin` puede consultar todas o filtrar con `branch_id`; en catálogo, precios del día y
  escrituras el `branch_id` es obligatorio y validado.
- `/sync` y la anulación de admin responden 403. Un `client_order_uuid` de otra sucursal
  responde 409 sin revelar ni reasignar la venta.
- `public.branches`, `users`, `sessions`, `login_throttle`, `product_prices`, `sales`,
  `daily_prices`, `catalog_meta` y las tablas existentes tienen RLS activo y `polleria_api`
  con política propia. `anon` y `authenticated` no tienen permisos.

### Frontera de confianza

El backend usa un rol de base con acceso a todas las sucursales; por tanto **el aislamiento
depende de la API** (matriz de permisos y filtros obligatorios). RLS no sustituye esa
autorización. Las pruebas de contrato cubren acceso cruzado por ruta/método; las pruebas de
integración con PostgreSQL se ejecutan cuando `TEST_DATABASE_URL` está configurada.

## Privacidad local

Cada sucursal usa una base Dexie distinta (`polleria:<slug>`). La base histórica `polleria` se
copia a `polleria:tlaquepaque` sin borrarla hasta validar en campo. Esto evita mezclar ventas
en los flujos normales de la app, pero **no cifra IndexedDB**: una persona con acceso técnico al
dispositivo puede leer los datos. `admin` no abre bases locales de sucursales. Un dispositivo
suplente puede restaurar un respaldo JSON de su misma sucursal; el respaldo de otra sucursal se
bloquea.

## Supabase

### RLS y permisos

La migración `0003_seguridad` dejó RLS activo y sin permisos para `anon`/`authenticated`; la
`0006_multisucursal` agrega RLS, permisos y políticas para las cuatro tablas nuevas. Verificación:

```sql
select relname, relrowsecurity
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relkind = 'r'
 order by relname;

select table_name, grantee, privilege_type
  from information_schema.role_table_grants
 where table_schema = 'public' and grantee in ('anon', 'authenticated');
-- Debe devolver cero filas.
```

La URL de la API viaja en el bundle de la PWA; la seguridad no depende de esconderla.

### Rol mínimo para la API (recomendado)

La migración `0003_seguridad` crea `polleria_api` sin login. Para usarlo, define su contraseña
fuera del repo:

```sql
alter role polleria_api with login password 'LA_CONTRASENA_QUE_ELIJAS';
```

Cambia `DATABASE_URL` en Render a la cadena de `polleria_api` (usa el prefijo del proyecto si
empleas el pooler de Supabase). Las migraciones de Alembic siguen corriendo con la conexión de
administrador. Si algo falla, vuelve temporalmente a la cadena anterior y revisa permisos.

### Cuenta de Supabase

1. Activa MFA y usa una contraseña única.
2. Nunca copies la `service_role` key a la PWA, el repo ni un chat.
3. Si `anon` o `service_role` se filtraron, rótalas en Project Settings → API.
4. En Authentication → Providers desactiva proveedores y registros públicos; este POS no usa
   Supabase Auth.
5. Activa SSL enforcement para conexiones de base.
6. Revisa Security Advisor después de desplegar `0006`.

### Data API y respaldos

- La PWA habla solo con FastAPI; si no usas PostgREST, quita `public` de los esquemas expuestos
  o desactiva la Data API.
- Verifica la retención de backups del plan y programa un `pg_dump` semanal fuera de Supabase:

```bash
pg_dump "$DATABASE_URL_ADMIN" --no-owner --format=custom --file="polleria-$(date +%F).dump"
pg_restore --clean --no-owner --dbname="$DATABASE_URL_ADMIN" polleria-2026-12-28.dump
```

- Prueba una restauración al menos una vez. Los cortes de caja y los tickets pendientes viven
  en IndexedDB; el respaldo de Supabase no los recupera (spec 011).
- Después de la migración 0006, el rollback posterior al corte es restaurar el respaldo previo
  de Supabase; no ejecutes un downgrade destructivo.

## Monitoreo y respuesta a incidentes

- Revisa logs de Render por picos de `401`, `409`, `429` y `500`.
- `GET /health` sigue público y no revela datos internos.
- Si sospechas de una cuenta: restablece su contraseña con `manage_users` (revoca sesiones),
  revisa logs y confirma que no haya sesiones activas.
- Si se compromete la base: rota la contraseña de `polleria_api` y las credenciales de Supabase,
  restaura el respaldo verificado y documenta el incidente.
- Los respaldos JSON locales contienen ventas y cortes; guárdalos en un lugar privado.

## Regla de oro

La seguridad depende de autenticación y autorización en el backend, aislamiento probado entre
sucursales, contraseñas fuera del repo y respaldos restaurables; no de esconder la URL.
