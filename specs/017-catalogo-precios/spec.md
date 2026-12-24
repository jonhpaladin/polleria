# Spec 017 — Catálogo y precios actualizados

- Estado: activa (2026-12-17); implementada y publicada, falta validación del dueño
- Spec activa: sí
- Depende de: 003, 007 y 008
- Fecha: 2026-12-16

## Contexto y objetivo

El dueño entregó la lista de precios vigente del local. Algunos productos ya existen, otros
faltan, varios cambian de precio o unidad, las empanadas de pollo pasan a ser de rajas y los
tres moles se unifican en un solo producto porque cuestan lo mismo.

El cambio actualiza la semilla canónica, la copia offline del frontend, los precios de la base
y los prompts de imagen faltantes. Los tickets históricos no se modifican porque guardan su
propio snapshot.

## Usuarios / actores

- **Cajero/a**: ve el catálogo completo con nombres, unidades y precios correctos.
- **Dueño/encargado**: mantiene un solo «Mole» y encuentra los productos nuevos en la página.
- **Sistema local**: refresca el catálogo sin alterar ventas ni tickets ya cobrados.

## Requisitos funcionales (EARS)

- **RF-017-01**: LA SEMILLA incluye los productos nuevos de la lista del dueño, activos, con
  su nombre, unidad y precio de lista en pesos.
- **RF-017-02**: LOS PRODUCTOS existentes que aparecen en la lista actualizan nombre, precio
  y unidad según la tabla de esta spec.
- **RF-017-03**: «Papas a la francesa» y «Papas gajo» se venden por kilo a $70.00 y $85.00.
- **RF-017-04**: «Salsas» es un solo producto por kilo a $60.00.
- **RF-017-05**: «Empanadas de pollo» cambia a «Empanadas de rajas» conservando su precio de
  $169.00/kg y su SKU `EMPANADA-POLLO` para no romper la tarjeta ni el historial.
- **RF-017-06**: LOS TRES moles anteriores se desactivan y se crea un solo «Mole» a $100.00/kg
  en la categoría Complementos.
- **RF-017-07**: LOS PRODUCTOS actuales que no aparecen en la lista nueva permanecen activos
  sin cambios de nombre, unidad ni precio.
- **RF-017-08**: LA SEMILLA desactiva los productos retirados sin borrarlos; los tickets
  históricos conservan su snapshot y el outbox no cambia.
- **RF-017-09**: `seed:sync` y `seed:check` mantienen sincronizadas la semilla del backend y la
  copia del frontend.
- **RF-017-10**: LAS 12 IMÁGENES nuevas se integran como WebP 512×512 de máximo 60 KB y se
  asocian a su SKU; las 23 imágenes existentes se conservan. Los prompts quedan en
  `prompts.md` para futuras imágenes o reemplazos.
- **RF-017-11**: `images:check` exige los 36 productos activos con imagen o respaldo declarado
  (hoy 35 imágenes y 1 respaldo para Momias) y un set de imágenes de máximo 2 MB.
- **RF-017-12**: LA BASE de Supabase recibe la semilla actualizada y `GET /catalog` devuelve
  los productos activos con sus precios nuevos.
- **RF-017-13**: EL NOMBRE de cada tarjeta de producto usa un tamaño mayor (`text-lg` en móvil,
  `sm:text-xl`); el tamaño de la tarjeta, la categoría, la unidad y los precios no cambian.

## Catálogo resultante (36 productos activos)

### Pollo crudo (kg)

| SKU | Nombre | Precio |
|---|---|---|
| `POLLO-ENTERO` | Pollo completo con menudencia | $79.00 |
| `POLLO-SIN-MENUDENCIA` | Pollo completo sin menudencia | $89.00 |
| `PIERNA-MUSLO` | Pierna y muslo | $49.50 lista; $45.00 promoción |
| `ALITAS` | Alitas naturales | $88.00 |
| `PECHUGA` | Pechuga con hueso | $129.00 |
| `MILANESA` | Milanesa de pechuga | $180.00 |
| `PATITAS` | Patitas | $100.00 |
| `MENUDENCIAS` | Menudencia surtida | $35.00 |

### Congelados

| SKU | Nombre | Unidad | Precio |
|---|---|---|---|
| `NUGGETS` | Nuggets | kg | $100.00 |
| `POLLO-KFC` | Pollo KFC | kg | $100.00 |
| `SALSAS` | Salsas | kg | $60.00 |

### Preparados (kg)

| SKU | Nombre | Precio |
|---|---|---|
| `CARNE-HAMBURGUESA` | Carne para hamburguesa | $139.00 |
| `ALBONDIGAS` | Albóndigas | $150.00 |
| `EMPANADA-POLLO` | Empanadas de rajas | $169.00 |
| `EMPANADA-JAMON` | Empanadas de jamón y queso | $169.00 |
| `EMPANADA-CHAMPINON` | Empanadas de champiñón y queso | $169.00 |
| `TEPPANYAKI` | Teppanyaki | $150.00 |
| `JARDINERA` | Jardinera | $190.00 |
| `POBLANO` | Poblano | $139.00 |
| `ADOBADO` | Adobado | $139.00 |
| `BROCHETAS` | Brochetas | $190.00 |
| `PASTOR` | Pastor | $150.00 |
| `POLLO-EMPANIZADO` | Pollo empanizado (pechuga) | $190.00 |
| `BONELESS` | Boneless | $190.00 |
| `MEDALLONES` | Medallones | $150.00 |
| `PACHOLITAS` | Pacholitas | $150.00 |
| `MILANESA-MUSLO` | Milanesa de muslo | $150.00 |
| `PIERNITAS-ADOBADAS` | Piernitas adobadas | $89.00 |
| `ALITAS-ADOBADAS` | Alitas adobadas | $98.00 |
| `CHORIZO-POLLO` | Chorizo de pollo | $98.00 |
| `MOMIAS` | Momias | $100.00 |

### Complementos

| SKU | Nombre | Unidad | Precio |
|---|---|---|---|
| `HUEVO` | Huevo | kg | $32.00 |
| `PAPAS-FRANCESA` | Papas a la francesa | kg | $70.00 |
| `PAPAS-GAJO` | Papas gajo | kg | $85.00 |
| `MOLE` | Mole | kg | $100.00 |
| `DEDOS-QUESO` | Dedos de queso | kg | $100.00 |

## Fuera de alcance

- Inventario, costos, proveedores, promociones nuevas o combos.
- Generar las imágenes dentro del repositorio; solo se entregan prompts.
- Cambiar el ticket, `/sync`, el outbox o el esquema de Dexie.
- Eliminar categorías vacías o renombrar categorías existentes.

## Decisiones

- **D-017-01**: los precios de la lista son del nivel `lista`; se conserva la promoción
  existente de Pierna y muslo.
- **D-017-02**: «Salsas» queda en Congelados, como en la lista del dueño, por kilo a $60.00.
- **D-017-03**: las papas cambian de pieza a kilo, según la lista del dueño.
- **D-017-04**: los moles se unifican en `MOLE` («Mole», $100.00/kg) en Complementos; los
  sabores anteriores quedan inactivos.
- **D-017-05**: los productos actuales ausentes de la lista nueva se conservan tal cual.
- **D-017-06**: los SKU existentes que cambian de nombre se conservan; los productos nuevos
  usan SKU nuevos y respaldo de inicial hasta tener imagen.
- **D-017-07**: «Milanesa» pasa a «Milanesa de pechuga» y se agrega «Milanesa de muslo».
- **D-017-08**: «Empanadas de pollo» conserva el SKU `EMPANADA-POLLO` y cambia a «Empanadas
  de rajas»; su imagen se reemplaza cuando el dueño genere la nueva.

## Criterios de aceptación

1. La semilla contiene 36 productos activos y la suma de precios coincide con la tabla. ✅
2. Los tres moles anteriores quedan fuera de la semilla y «Mole» aparece una sola vez. ✅
3. `npm run seed:sync`, `seed:check`, `images:check`, tests, lint, typecheck, build y ruff
   pasan. ✅
4. La base de Supabase y `GET /catalog` reflejan el catálogo actualizado. ✅
5. Las 35 imágenes están integradas y los prompts de `prompts.md` quedan disponibles para
   futuras imágenes o reemplazos. ✅
