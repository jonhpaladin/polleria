# Spec 019 — Sucursales (3 locales, un dispositivo por sucursal)

> **Reemplazada por la spec 026 (2026-12-27).** No implementar: el acceso pasa a ser por
> login de usuarios (`tere`, `tlaquepaque`, `zapopan`) y `admin` global.

- Estado: reemplazada por 026; no implementar
- Spec activa: no
- Depende de: 004, 006, 008, 011, 013 y 017
- Fecha propuesta: 2026-12-17

## Contexto y objetivo

El negocio tendrá **3 sucursales** con el mismo nombre comercial «Pollería El Wero» y una
dirección propia cada una. Cada sucursal tiene su propio dispositivo fijo, sus precios y su
historial. Un encargado no debe poder ver ni modificar información de otra sucursal.

El catálogo de productos es el mismo para las tres (35 productos activos). Solo cambian los
precios de venta y la dirección impresa en el ticket.

## Decisiones tomadas por el dueño

- **D-019-01**: cada dispositivo queda fijo a una sucursal; se configura una sola vez.
- **D-019-02**: el dispositivo puede reemplazarse en caso de pérdida o robo; el equipo perdido
  debe quedar bloqueado para sincronizar y editar.
- **D-019-03**: las 3 sucursales venden los mismos productos; solo cambian los precios.
- **D-019-04**: cada encargado ve únicamente las ventas, precios e historial de su sucursal.
- **D-019-05**: las sucursales comparten nombre («Pollería El Wero») y tienen dirección propia.
- **D-019-06**: hay un dispositivo por sucursal (3 dispositivos; no hay varios equipos
  compartiendo una misma sucursal).

## Requisitos funcionales (EARS)

- **RF-019-01**: EL BACKEND modela las sucursales con nombre, dirección y estado activo, y
  asigna las ventas actuales a la sucursal principal «Porvenir 275».
- **RF-019-02**: LOS PRECIOS del catálogo se guardan por sucursal; las 3 sucursales comparten
  productos/categorías y cada una tiene sus propios precios de lista/promoción/mayoreo.
- **RF-019-03**: CADA DISPOSITIVO se configura con una sucursal y su clave; guarda localmente
  la sucursal y su dirección para operar sin red.
- **RF-019-04**: UNA VEZ CONFIGURADO, el dispositivo permanece en su sucursal; no muestra
  ventas, precios, cortes ni historial de otra sucursal.
- **RF-019-05**: EL TICKET imprime el nombre «Pollería El Wero» y la dirección de la sucursal
  configurada, no una dirección fija.
- **RF-019-06**: EL SERVIDOR deriva la sucursal de la clave del dispositivo; `/sync`,
  `/catalog`, reportes y administración quedan limitados a esa sucursal.
- **RF-019-07**: SI un dispositivo se pierde o se roba, EL DUEÑO puede rotar la clave de su
  sucursal para bloquearlo; el dispositivo de reemplazo se configura con la misma sucursal y
  la clave nueva.
- **RF-019-08**: EL RESPALDO identifica la sucursal; restaurar un respaldo de otra sucursal se
  bloquea o exige confirmación explícita.
- **RF-019-09**: LA MIGRACIÓN conserva ventas, cortes y tickets existentes; no borra datos
  locales ni históricos.

## Modelo propuesto

| Tabla / dato | Cambio |
|---|---|
| `branches` | Nueva: `id`, `name`, `address`, `active` |
| `product_prices` | Agregar `branch_id`; unicidad y default por sucursal |
| `catalog_meta` | Versión de catálogo por sucursal (o equivalente) |
| `sales` | Agregar `branch_id` obligatorio; ventas actuales → Porvenir 275 |
| `/sync` | El servidor toma la sucursal de la clave; el payload del outbox no cambia |
| `/reports/daily` | Filtrado por sucursal de la clave |
| `/admin/*` | Protegido y limitado a la sucursal de la clave |
| `localStorage` PWA | Sucursal configurada (id, dirección) y clave de la sucursal |
| `encoder.ts` | Dirección de la sucursal en el encabezado del ticket |

## Seguridad

- Una clave por sucursal (`DEVICE_KEY` por sucursal), guardada solo en Render y en el
  dispositivo.
- Las rutas de administración dejan de estar abiertas; la clave de sucursal protege escritura
  y consulta.
- La rotación de una clave invalida al dispositivo anterior.

## Pendientes antes de implementar

- [ ] Direcciones exactas de las sucursales 2 y 3.
- [ ] Confirmar si el dueño tendrá una vista consolidada o solo acceso por sucursal.
- [ ] Definir el procedimiento exacto para reutilizar un dispositivo en otra sucursal.
- [ ] Definir los nombres/identificadores de las 3 sucursales para reportes.

## Fuera de alcance

- Varios dispositivos compartiendo la misma sucursal (spec 010).
- Cambio de sucursal desde la operación diaria sin reconfiguración.
- Catálogos con productos distintos por sucursal.
- Facturación, inventario o transferencias entre sucursales.
