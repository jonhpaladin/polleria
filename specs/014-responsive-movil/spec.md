# Spec 014 — Correcciones responsive y precios del día

- Estado: activa (2026-11-30)
- Spec activa: sí
- Depende de: 005, 006 y `docs/constitution.md` v1.0
- Fecha: 2026-11-30

## Contexto y objetivo

La app funciona en computadora, pero en celular la página **Precios del día** se desborda:
la tabla tiene un ancho mínimo de 760 px y el usuario solo alcanza a ver las columnas de
promoción/mayoreo, perdiendo el nombre del producto y el precio normal. El encabezado y la
navegación también quedan desplazados por el scroll horizontal.

Además, los campos de precio aceptan cantidades irreales. Ningún producto del catálogo cuesta
más de **$300.00**, así que un dedazo como `1000` en vez de `100` debe marcar error y bloquear el
guardado. También se cambia el logo de la cabecera por la mascota de la marca, usando una imagen
consistente con las que ya acompañan al catálogo.

## Usuarios / actores

- **Cajero/a**: edita precios desde el celular con una mano, en mostrador.
- **Dueño/encargado**: revisa que ningún precio quede fuera del rango del negocio.
- **Sistema local**: conserva borradores, errores y la hoja del día.

## Requisitos funcionales (EARS)

- **RF-014-01**: MIENTRAS la pantalla mide menos de 768 px, EL SISTEMA muestra los precios como
  tarjetas apiladas por producto, sin scroll horizontal y con los tres campos visibles.
- **RF-014-02**: EN pantallas de 768 px o más, EL SISTEMA conserva la tabla de cuatro columnas
  con producto, normal, promoción y mayoreo.
- **RF-014-03**: CADA campo de precio acepta como máximo **$300.00**; si el valor es mayor, EL
  SISTEMA muestra “El precio máximo es $300.00.” junto al campo y no guarda la hoja.
- **RF-014-04**: EL LÍMITE se valida en la UI y otra vez al persistir la hoja; nunca se guarda un
  precio mayor a 30000 centavos.
- **RF-014-05**: EL SISTEMA conserva los borradores no guardados, los errores por campo y los
  targets táctiles de al menos 48 px al cambiar de tamaño.
- **RF-014-06**: EL LOGO de la cabecera usa la mascota de la marca como imagen cuadrada, sin
  deformarse y sin texto alternativo duplicado (el nombre del negocio ya está al lado).
- **RF-014-07**: LA página completa no genera scroll horizontal a 360, 390 ni 768 px; la barra de
  categorías y pestañas sigue siendo desplazable cuando corresponde.

## Reglas de negocio

- `300.00` es el máximo para precio normal, promoción y mayoreo; `300.01` ya es inválido.
- El límite es de la hoja diaria; el catálogo administrativo conserva su propia validación.
- No se corrige el valor automáticamente: se marca el error para que el cajero decida.
- Los importes siguen en centavos enteros.
- El logo es decorativo (`alt=""`); el texto “Pollería El Wero” sigue siendo el nombre accesible.

## Casos límite

- `300.00` válido; `300.01` inválido; `1000` inválido; vacío en promoción/mayoreo válido.
- Precio normal vacío: error de obligatorio.
- Texto no numérico: error de formato, no de máximo.
- Cambio de tamaño con un borrador sucio: no se pierde.
- Imagen del logo con otra proporción: se recorta en un contenedor circular, nunca se deforma.

## Fuera de alcance

- Cambios de backend, API, admin de catálogo o contratos de sincronización.
- Rediseño de otras pestañas; solo se corrige el desbordamiento que afecte la página.
- Impresión 009 y etiquetas adhesivas.

## Criterios de finalización

1. A 360/390 px, Precios del día muestra producto y tres campos apilados, sin scroll horizontal.
2. A 768/1280 px se conserva la tabla.
3. `300.00` guarda; `300.01` y `1000` muestran error y no guardan.
4. El logo nuevo se ve nítido en la cabecera y no altera el layout.
5. `lint`, `typecheck`, `test`, `build`, `seed:check` e `images:check` pasan.
6. `specs/README.md` y `MEMORY.md` actualizados.

## Decisiones ratificadas

- **D-014-01**: máximo diario de $300.00 en los tres campos.
- **D-014-02**: tarjetas en celular y tabla en escritorio, con un solo conjunto de inputs.
- **D-014-03**: el logo usa la mascota existente de la marca, no un texto ni un icono genérico.
