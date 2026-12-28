# Plan 026 — Multi-sucursal con usuarios (en revisión)

> No implementar hasta que el dueño revise y apruebe la spec 026.

## Arquitectura

- **URL única**: la misma PWA en Cloudflare Pages; el login devuelve usuario, rol y sucursal.
- **Sesión**: token opaco en `Authorization: Bearer`; el backend lo hashea y lo busca en
  `sessions`; `branch_id` del usuario de sucursal se aplica en todos los repositorios.
- **Admin**: rol global con `branch_id` seleccionable; el servidor valida el parámetro solo
  para `admin`.
- **Local-first**: después del login, la PWA opera offline con la sucursal de la sesión. La
  base local se separa por sucursal (propuesta: `polleria:<sucursal>`) o se migra la actual a
  `tlaquepaque`; Dexie no cambia de esquema, solo el nombre de la base.
- **Compatibilidad**: durante la migración se permite que los pendientes actuales de
  `tlaquepaque` terminen de sincronizar; después se cierran las rutas abiertas de la fase A de
  021 y se retira `DEVICE_KEY`.

## Fases

### Fase 1 — Backend, datos y migración

1. Migración `0006_multisucursal`: tablas `branches`, `users`, `sessions`; agregar `branch_id`
   a `product_prices`, `catalog_meta`, `sales`, `daily_prices`; backfill a `tlaquepaque`;
   índices únicos por sucursal; RLS/permisos para `polleria_api`; no borrar datos.
2. Semilla de sucursales: `tere`, `tlaquepaque` (Porvenir 275), `zapopan`; precios iniciales
   por sucursal copiados de `tlaquepaque`.
3. Autenticación: hash de contraseñas (stdlib: scrypt/PBKDF2), login/logout/me, manejo de
   sesión y rate limit; script de alta/reset de usuarios fuera del repo (sin credenciales en
   Git).
4. Repositorios y rutas: `/catalog`, `/daily-prices`, `/sync`, `/sales`, `/reports/daily`,
   `/admin/*` reciben la sucursal de la sesión; `admin` puede consultar todas o filtrar; tests
   de aislamiento y 403.

### Fase 2 — PWA y operación local

1. Pantalla de login y sesión persistida; cerrar sesión; mensajes de credenciales inválidas.
2. Contexto de sucursal: base local separada/migrada, catálogo y precios de la sucursal;
   outbox y tickets con la sucursal correcta; no perder pendientes existentes.
3. Encabezado de ticket con dirección de la sucursal; respaldo con sucursal y restauración
   controlada.
4. Vista `admin`: selector de sucursal/consolidado, reportes, historial y edición de precios
   por sucursal; ocultar selector global a usuarios de sucursal.

### Fase 3 — Cierre y migración operativa

1. Verificar que las ventas pendientes actuales de `tlaquepaque` estén sincronizadas y hacer
   respaldo de Supabase.
2. Publicar backend y PWA; iniciar sesión en los 3 dispositivos; comprobar que `tere` y
   `zapopan` no ven datos ajenos.
3. Cerrar rutas abiertas de 021 y retirar `DEVICE_KEY`; actualizar 021/019/README/MEMORY.
4. Pruebas de regresión de venta offline, corte, impresión, respaldo, historial y gráfica.

## Archivos previstos

- `backend/alembic/versions/0006_multisucursal.py`
- `backend/app/models/{branch,user,session,catalog,sale,daily_price}.py`
- `backend/app/auth.py`, `backend/app/routers/{auth,catalog,sync,sales,reports,daily_prices,admin}.py`
- `backend/app/repositories/{catalog,sales,reports,daily_prices}.py`
- `frontend/src/hooks/{useAuth,useCatalog,useSync,useDailyPrices,useReports,useHistory}.ts`
- `frontend/src/lib/{authApi,db,deviceKey,backup}.ts`
- `frontend/src/components/pos/*` y `frontend/src/App.tsx`
- `frontend/src/printer/encoder.ts`
- `specs/026-multisucursal-usuarios/*`, `docs/*`, `MEMORY.md`

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Mezclar datos locales al cambiar de usuario | Base local separada por sucursal; migrar la actual a `tlaquepaque`; no borrar datos |
| Pendientes actuales sin sincronizar | Sincronizar antes de cerrar 021 y respaldar Supabase |
| Fuga entre sucursales | `branch_id` derivado de sesión en backend; pruebas de acceso cruzado |
| Contraseñas en el repo | Hash en BD, alta por script/entorno; nunca en seed/bundle |
| Admin sin cortes locales | Definir si los cortes se quedan locales o se sincronizan antes de implementar |
