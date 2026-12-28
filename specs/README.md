# Specs — hoja de ruta

Una spec a la vez (constitución, P5). Ninguna carpeta se crea hasta que su turno llegue y
sus dudas estén resueltas; aquí solo se fija el orden y el porqué.

| Orden | Spec | Objetivo | Depende de | Estado |
|---|---|---|---|---|
| 001 | `001-fundamentos-catalogo` | Andamiaje + catálogo de solo lectura, offline | constitución | cerrada por ratificación del dueño |
| 002 | `002-venta-offline` | Carrito, venta offline y ticket local persistido en <50 ms | 001 | cerrada por ratificación del dueño (2026-11-13) |
| 003 | `003-catalogo-visual` | Catálogo táctil con imagen de producto y estilo uniforme | 002 (+007 para el catálogo real) | cerrada por ratificación del dueño (2026-11-25) |
| 004 | `004-sincronizacion` | Outbox con backoff e idempotencia por `client_order_uuid` | 002 | cerrada por ratificación del dueño (2026-11-22) |
| 005 | `005-venta-tactil` | Modal de producto y carrito en pestaña con icono flotante | 002 | cerrada por ratificación del dueño (2026-11-22) |
| 006 | `006-corte-reportes` | Corte de caja y reportes agrupados por día local | 002 (+004 para consolidar) | cerrada por ratificación del dueño (2026-11-22) |
| 007 | `007-catalogo-real` | Catálogo real del local y diseño de la marca | 002, 005, 006 | cerrada por ratificación del dueño (2026-11-23) |
| 008 | `008-precios-admin` | Edición de precios, publicación y seguridad de la API | 001 (+004 para propagar) | cerrada por ratificación del dueño (2026-11-23); claves de Render como paso operativo |
| 009 | `009-impresion` | Ticket ESC/POS de 58 mm desde Chrome Android (BLE/USB) | 002, 005, 012, 013 | cerrada por ratificación del dueño (2026-11-26); prueba física de campo pendiente |
| 010 | `010-multidispositivo` | Concurrencia entre cajas y roles con PIN | 004 | condicional |
| 011 | `011-respaldo` | Respaldo y restauración de los datos locales | 002, 004, 006 | cerrada por ratificación del dueño (2026-11-23); verificación de campo pendiente |
| 012 | `012-anulaciones` | Anulación y devolución de tickets con auditoría | 002, 004 | cerrada por ratificación del dueño (2026-11-23) |
| 013 | `013-historial-ventas` | Historial de ventas y exportación CSV | 006 | cerrada por ratificación del dueño (2026-11-23) |
| 014 | `014-responsive-movil` | Precios del día en celular, máximo $300 y logo de la mascota | 005, 006 | activa (2026-11-30) |
| 015 | `015-hotfix-impresora` | Descubrimiento BLE/USB genérico para la Ele-Gate IM.14 | 009 | cerrada por ratificación del dueño (2026-12-15) |
| 016 | `016-simplificar-admin` | RawBT como método principal y administración sin clave | 008, 015 | cerrada por ratificación del dueño (2026-12-15) |
| 017 | `017-catalogo-precios` | Catálogo de 36 productos con precios, unidades y prompts actualizados | 003, 007, 008 | activa (2026-12-16); falta validación e imágenes |
| 018 | `018-hotfix-peso-ticket` | Peso editable en kilos y dirección Porvenir 275 en el ticket | 002, 005, 007, 009, 017 | activa (2026-12-16); falta validación en campo |
| 019 | `019-sucursales` | 3 sucursales con dispositivo fijo, precios y ventas aisladas | 004, 006, 008, 011, 013, 017 | reemplazada por 026 (2026-12-27) |
| 020 | `020-historial-remoto` | Historial que consulta automáticamente ventas sincronizadas | 004, 008, 013, 017 | activa (2026-12-17); falta validación en campo |
| 021 | `021-sincronizacion-automatica` | Hotfix de sync sin clave y registro automático de dispositivo | 004, 008, 019, 020 | activa (2026-12-23); fase A hecha, fase B pendiente |
| 022 | `022-respaldo-precios-dia` | Respaldo automático de precios del día en Supabase | 002, 008, 014, 017, 021 | activa (2026-12-23); falta validar en campo |
| 023 | `023-corte-remoto` | Corte del día con datos sincronizados del backend en otro dispositivo | 006, 020, 021, 022 | activa (2026-12-23); falta validar en campo |
| 024 | `024-impresion-corte-dia` | Imprimir resumen del corte y todos los tickets del día en RawBT | 006, 009, 015, 020, 023 | activa (2026-12-23); falta validar en campo |
| 025 | `025-grafica-ventas-historial` | Gráfica de ventas por día según el rango del Historial | 013, 020, 023 | activa (2026-12-24); falta validar en campo |
| 026 | `026-multisucursal-usuarios` | Multi-sucursal con login (`tere`, `tlaquepaque`, `zapopan`) y `admin` global | 017, 020, 021, 022, 023, 024, 025 | implementada en rama `feat/026-multisucursal-usuarios` (2026-12-28); falta aprobación, despliegue y validación |

Orden de trabajo: **003 imágenes y 009 impresión cerradas (2026-11-26)**; **014 responsive, 017
catálogo, 018 hotfix de peso/ticket, 020 historial remoto, 021 sincronización y 022 respaldo de
precios en curso**; **015 y 016 cerradas (2026-12-15)**; 019 reemplazada por **026 implementada
en rama, pendiente de aprobación/despliegue**; 010 multidispositivo queda condicional.

## 002 — Venta offline

**Objetivo**: registrar una venta sin red. Carrito táctil, venta por pieza y por kilo con
atajos `0.500/1.000/1.500/2.000` kg y ajustes de ±250 g, **elección de precio al agregar**
(lista, promoción, mayoreo o manual), métodos de pago informativos (efectivo por defecto,
tarjeta o transferencia), totales en centavos y ticket persistido en IndexedDB con
`client_order_uuid`. La línea del ticket congela el precio elegido, aunque el catálogo cambie
después.

**Fuera de alcance**: sincronizar (004), imprimir (009), anular con auditoría, descuentos,
propinas, redondeo, procesamiento bancario, PIN/roles y precios ligados a un cliente
registrado (008).

**Decisión**: el precio manual se captura sin autorización (D-002-06); PIN, roles y
autenticación se revisan en una spec posterior.

## 003 — Catálogo visual

**Estado**: cerrada por ratificación del dueño (2026-11-25). Las 25 imágenes están integradas en
WebP 512×512 y precacheadas; el catálogo ya no incluye bebidas.

**Objetivo**: que el cajero reconozca cada producto por su imagen. Cada tarjeta activa lleva una
foto de estudio como fondo, con estilo uniforme en todo el set, servida desde el precache y con
respaldo por inicial si falta el archivo. La imagen se resuelve por SKU, sin cambios de backend
ni de Dexie.

**Fuera de alcance**: subir o editar imágenes desde la app, fotos reales del local, iconos de
categoría, búsqueda, favoritos, sincronización (004) e impresión (009).

**Decisiones**: fotografía de estudio cálida con paleta rojo/amarillo del letrero, fondo crema,
madera clara y mascota como sello; 25 SKU con imagen; WebP 512×512, ≤60 KB cada una; 2/3/4
columnas.

**Duda abierta**: ninguna bloqueante. Si la IA no mantiene la mascota, se superpone el SVG real.

## 004 — Sincronización e idempotencia

**Estado**: cerrada por ratificación del dueño (2026-11-22). Migración `0002_sales` aplicada a
Supabase y API desplegada en Render; el dueño validó el flujo offline→online en la PWA y el
smoke test de `/sync` pasó contra la API real.

**Objetivo**: drenar el outbox en segundo plano con backoff exponencial, reintentos
seguros y `POST /sync` idempotente. Un fallo de red no pierde ni duplica tickets.

**Fuera de alcance**: resolución de conflictos de catálogo, multi-sucursal.

**Dudas abiertas**: ninguna. Resueltas el 2026-11-22: un 4xx de validación deja el ticket en
`failed` con reintento manual; el backend guarda el ticket como snapshot; el catálogo sigue
por `GET /catalog` y `/sync` solo transporta ventas.

## 005 — Venta táctil

**Estado**: cerrada por ratificación del dueño (2026-11-22). El dueño validó la hoja de
producto, la pestaña Carrito y el icono flotante en celular/tablet.

**Objetivo**: que el cajero configure el producto en una hoja de detalle (peso o cantidad y
precio) y revise la venta en una pestaña de carrito, sin que ningún panel tape la rejilla.

**Fuera de alcance**: imágenes (003), pago por línea, reportes (006), impresión (009),
multidispositivo (010).

**Decisiones**: un método de pago por venta en el carrito (D-005-01); icono flotante con
contador y pestaña Carrito (D-005-02); hoja inferior en celular y diálogo centrado en laptop
(D-005-03); precio manual y quitar línea en el carrito (D-005-04).

**Dudas abiertas**: ninguna.

## 006 — Corte de caja y reportes

**Estado**: cerrada por ratificación del dueño (2026-11-22). El endpoint se verificó con ventas
reales y el dueño validó la pestaña Corte, el menú desplazable y el cierre del día.

**Objetivo**: corte por turno/día y reportes de ventas agrupados por fecha local
`America/Mexico_City`, calculados desde datos locales y conciliados con el backend.

**Fuera de alcance**: contabilidad, exportación fiscal, gráficas elaboradas.

**Dudas abiertas**: ninguna. Resueltas el 2026-11-22: cierre manual por día, corte completo con
conteo de efectivo, foto recalculable y conciliación remota.

## 007 — Catálogo real y diseño

**Estado**: cerrada (2026-11-23); actualizada 2026-11-25 con 25 productos activos (sin bebidas).
14 llevan $100.00 temporal hasta que el dueño los ajuste.

**Objetivo**: sustituir el catálogo provisional por los productos reales de la pollería de pollo
crudo (cortes, congelados, moles, preparados y complementos) y alinear la identidad visual con el
letrero: rojo, amarillo y blanco, nombre «El Wero».

**Fuera de alcance**: imágenes por producto (003), inventario, costos, proveedores y reportes.

**Decisiones**: pollo, moles, preparados y huevo por kilo; congelados, papas y dedos por pieza;
los productos sin precio confirmado usan $100 temporal; los 17 provisionales quedaron inactivos;
mascota SVG y tarjetas de texto hasta 003. Las bebidas se retiraron el 2026-11-25.

## 008 — Administración de precios y seguridad

**Estado**: cerrada por ratificación del dueño (2026-11-23). Implementada y desplegada; la
configuración de `ADMIN_KEY` y `DEVICE_KEY` en Render queda como paso operativo.

**Objetivo**: desde la laptop, editar precios por nivel (lista, promoción, mayoreo), activar o
desactivar productos y publicar el catálogo a las cajas sin tocar la base a mano. En la misma
iteración se cierra el acceso público a la base y a los endpoints sensibles.

**Fuera de alcance**: alta de productos, precios por cliente, historial de cambios, inventario,
costos, proveedores y facturación.

**Seguridad aplicada (2026-11-23)**: RLS habilitado en las 7 tablas de `public`, cero permisos
para `anon`/`authenticated` y la migración `0003_seguridad` prepara el rol `polleria_api`. La API
exige clave de administración para escribir y clave del local para sincronizar y ver reportes.
Los pasos pendientes están en `docs/seguridad.md`.

**Decisiones**: precios base y activar/desactivar; clave de admin + clave del local; publicar
reemplaza la hoja del día en curso; sin historial de precios en esta iteración.

## 009 — Impresión térmica desde la PWA

**Estado**: cerrada por ratificación del dueño (2026-11-26). La prueba con impresora física
queda como verificación de campo (T-009-16), no como bloqueo del spec.

**Objetivo**: imprimir el ticket de 58 mm desde Chrome Android sin backend ni agente. Usa Web
Bluetooth (BLE), WebUSB (OTG) y, si no hay impresora, una vista de 58 mm con `window.print()`.
La cola vive en Dexie v5 (`printJobs`) y distingue `pending`, `printing`, `printed`, `failed` y
`uncertain`; un trabajo incierto no se reintenta solo.

**Fuera de alcance**: iOS con Bluetooth/USB, 80 mm, 4×6, TSPL, etiquetas adhesivas, red y
servidor de impresión.

**Decisiones**: Android-first; 3 librerías MIT de `@point-of-sale`; el ticket se reimprime desde
el snapshot; sin corte automático; `cp858` disponible si los acentos salen raros.

**Prueba**: `frontend/src/pages/PrinterTestPage.tsx` (`/printer-test`) y
`docs/impresoras-009.md`.

## 010 — Multidispositivo (condicional)

**Objetivo**: dos o más cajas operando a la vez sin pisarse precios ni folios. Solo se abre
si el local realmente lo necesita; hoy la concurrencia está sin definir.

**Dudas abiertas**: ¿folios por dispositivo o globales? ¿qué caja manda el catálogo?
¿se requiere un dispositivo "servidor" local?

## 011 — Respaldo y restauración

**Estado**: cerrada por ratificación del dueño (2026-11-23); implementada y desplegada. La prueba
de descarga/restauración en la tablet queda en la verificación de campo.

**Objetivo**: descargar un JSON con tickets, ventas pendientes, cortes y hojas de precios, y
restaurarlo en la misma u otra tablet sin red. La restauración fusiona y nunca borra lo existente.

**Fuera de alcance**: respaldo en la nube, cifrado con contraseña, sincronizar cortes con el
backend, fusionar catálogo y resolver folios entre dispositivos (010).

**Decisiones**: JSON local descargado por el usuario; fusión por llave con prioridad a lo actual;
recordatorio a los 7 días; pestaña «Respaldo» sin clave de administración; sin cambio de Dexie.

## 012 — Anulación de tickets

**Estado**: cerrada por ratificación del dueño (2026-11-23). Implementada, desplegada y validada.

**Objetivo**: anular un ticket completo del día con motivo, PIN del dueño y sincronización al
backend, sin borrar la venta original y excluyéndola de los reportes y del corte.

**Fuera de alcance**: devoluciones parciales, tickets de días anteriores (013), reembolso
procesado por el sistema, borrar tickets y roles con nombre de usuario (010).

**Decisiones**: ticket completo; PIN local de 4-6 dígitos con hash y bloqueo; solo el día en
curso; la venta se conserva como anulada; el backend filtra las anuladas del reporte diario.

## 013 — Historial de ventas y CSV

**Estado**: cerrada por ratificación del dueño (2026-11-23). Implementada, desplegada y validada.

**Objetivo**: consultar tickets locales por rango de fechas, buscar por folio, abrir el detalle
de líneas y descargar un CSV para el contador, incluidas las ventas anuladas.

**Fuera de alcance**: ventas que solo existen en Supabase, PDF, reportes fiscales, gráficas,
anular días anteriores y editar o borrar tickets.

**Decisiones**: fuente local; rango con el día actual por defecto; CSV con una fila por línea,
comillas, comas y BOM UTF-8; lista de hasta 500 tickets y exportación del rango completo.

## 014 — Responsive de precios y logo

**Estado**: activa (2026-11-30); revisión visual móvil y cierre pendientes.

**Objetivo**: que Precios del día se pueda editar en celular sin scroll horizontal, limitar
cada precio a $300.00 y usar la mascota como logo de la cabecera.

**Fuera de alcance**: backend/API, admin de catálogo, otras pestañas y etiquetas 4×6.

**Decisiones**: tarjetas en móvil y tabla en desktop con un solo conjunto de inputs; `300.00`
válido y `300.01` inválido; el logo es la mascota recortada del set visual, decorativa.

## 015 — Hotfix de impresora IM.14

**Estado**: cerrada por ratificación del dueño (2026-12-15). La IM.14 imprime por RawBT (SPP).

**Objetivo**: detectar la Ele-Gate IM.14 y otras térmicas 58 mm sin filtros fijos: Web Bluetooth
genérico (`acceptAllDevices` + característica escribible) y WebUSB genérico (clase 7/0xff).

**Fuera de alcance**: Bluetooth clásico SPP desde la PWA, iOS, app nativa y RawBT.

**Decisiones**: fragmentos BLE de 20 bytes y USB de 64; si no hay característica BLE, explicar
que puede ser SPP; la IM.14 no declara BLE, así que se ofrece USB/OTG y RawBT (`rawbt:base64`)
como caminos reales.

## 016 — RawBT principal y administración sin clave

**Estado**: cerrada por ratificación del dueño (2026-12-15). Validada en el celular.

**Objetivo**: ocultar BLE y usar RawBT como método principal, mostrar “Impresora lista
(RawBT)” cuando ya se usó, y abrir el engrane de administración sin clave.

**Fuera de alcance**: RawBT como servicio de Android, iOS, cola y encoder.

**Decisiones**: `rawbtReady` se recuerda en `localStorage` (no es conexión viva); el encoder
selecciona cp858 (`ESC t 19`) para acentos; RawBT es el botón principal y cierra los pendientes
del ticket; el diálogo tiene “Limpiar pendientes” para colas viejas; `/admin/*` queda sin
`X-Admin-Key` por decisión del dueño; `DEVICE_KEY` sigue protegiendo sync/reportes. Riesgo
documentado en `docs/seguridad.md`.

## 017 — Catálogo y precios actualizados

**Estado**: activa (2026-12-17); semilla, Supabase, API e imágenes actualizados, falta
validación del dueño.

**Objetivo**: agregar los productos de la lista de precios del dueño, actualizar precios y
unidades, unificar los moles en un solo «Mole», cambiar empanadas de pollo por empanadas de
rajas y dejar prompts para las imágenes nuevas.

**Decisiones**: 36 productos activos; Salsas por kilo a $60; papas por kilo ($70 y $85); Mole
único en Complementos a $100/kg; Momias por kilo a $100; los productos no listados se conservan;
36 imágenes WebP integradas y 0 respaldos; los tickets históricos no se tocan.

## 019 — Sucursales (reemplazada por 026)

**Estado**: reemplazada por la spec 026 (2026-12-27); no implementar.

**Objetivo original**: 3 sucursales con el mismo nombre y dirección propia; un dispositivo fijo
por sucursal, precios por sucursal, ventas e historial aislados por clave y ticket con la
dirección de la sucursal. La spec 026 cambia las claves por login de usuarios y agrega `admin`.

## 026 — Multi-sucursal con usuarios (implementada en rama)

**Estado**: implementada en `feat/026-multisucursal-usuarios` (2026-12-28); no fusionada a
`master` ni desplegada. Falta aprobación final, corte/despliegue y validación en campo.

**Objetivo**: misma PWA para `tere`, `tlaquepaque` y `zapopan`; cada usuario ve y edita solo su
sucursal; `admin` ve todas y solo consulta/edita precios (no cobra). Mismo catálogo de 36
productos con precios por sucursal, ventas e historial privados, ticket con nombre corto y
dirección sin teléfono, y operación offline después del login. Direcciones: Tere (Juan Álvarez
1430A), Tlaquepaque (Porvenir 275) y Zapopan (Emiliano Zapata 40). Tere y Zapopan copian los
precios vigentes de Tlaquepaque. Cada sucursal puede tener principal y suplente; respaldo de
otra sucursal bloqueado. Sesión de 30 días, `scrypt`, `login_throttle` en PostgreSQL, base Dexie
por sucursal, migración `0006`, `docs/multisucursal-026.md` y cierre de rutas abiertas de
021/`DEVICE_KEY` al desplegar.

## 020 — Historial remoto automático

**Estado**: activa (2026-12-17); implementada, pendiente de validación en la laptop.

**Objetivo**: consultar `GET /sales` con la clave del local y fusionar las ventas sincronizadas
de otros dispositivos con las locales del historial, sin descargar respaldos JSON.

**Decisiones**: no cambia Dexie, outbox ni `/sync`; las ventas remotas se muestran por UUID corto
(no tienen folio local en el backend), con etiqueta «Sincronizada» y sin reimpresión remota.

## 025 — Gráfica de ventas por día en el Historial

**Estado**: activa (2026-12-24); implementada, falta validar en campo.

**Objetivo**: gráfica nativa de barras con las ventas activas por día del rango elegido en el
Historial, usando ventas locales y sincronizadas; muestra días en cero, máximo y días con ventas.

## 024 — Impresión de todos los tickets y corte del día

**Estado**: activa (2026-12-23); implementada, falta validar en campo.

**Objetivo**: botón en Corte del día que arma un solo documento ESC/POS para RawBT con el
resumen (total vendido, ventas y total por categoría) y todos los tickets del día; incluye los
anulados marcados y conserva el formato de 58 mm.

## 023 — Corte remoto en otro dispositivo

**Estado**: activa (2026-12-23); implementada, falta validar en campo.

**Objetivo**: cuando el dispositivo no tiene ventas locales de un día pero el backend sí, el corte
muestra totales, métodos de pago, productos y categorías del backend, además de las ventas
sincronizadas en modo solo lectura. No hay cambios de API, backend ni Dexie.

## 022 — Respaldo automático de precios del día

**Estado**: activa (2026-12-23); implementada, falta validación en campo.

**Objetivo**: subir automáticamente a Supabase la hoja de precios de cada día y aplicarla en
otro dispositivo cuando no haya ediciones locales pendientes. La tabla `daily_prices` se creó
con la migración `0005_daily_prices`; el respaldo manual JSON sigue incluyendo `dailyPrices`.

## 018 — Hotfix de peso editable y dirección del ticket

**Estado**: activa (2026-12-16); implementada y pendiente de validación en campo.

**Objetivo**: permitir escribir pesos en kilos como `1.050` o `2.100` en la hoja del producto y
el carrito, y mostrar `Porvenir 275` debajo de «Pollería El Wero» en el ticket.

**Decisiones**: el estado sigue en gramos enteros (1–20,000 g); se aceptan punto o coma con hasta
tres decimales; los atajos y ±250 g se conservan; un texto inválido no modifica el carrito y
deshabilita «Agregar» en la hoja.

## Reglas para abrir la siguiente spec

1. La anterior está validada (paso 7) y `MEMORY.md` actualizado.
2. Se escriben los RF en EARS y se resuelven las dudas; nada de `[NECESITA ACLARACIÓN]`
   bloqueante al empezar el plan.
3. El plan reutiliza los contratos de dinero, fecha e idempotencia ya fijados; si necesita
   cambiarlos, enmienda primero la constitución.
