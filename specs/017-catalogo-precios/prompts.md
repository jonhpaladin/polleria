# Prompts 017 — Imágenes del catálogo actualizado

Prompts para los 13 productos nuevos y para las tres imágenes que conviene reemplazar. Usa el
mismo modelo, versión y estilo que en el set de 003; genera en 1:1 y entrega PNG o JPG para
convertirlos a WebP 512×512 (máximo 60 KB).

Hoy solo Momias usa el respaldo de inicial en la PWA. Cuando tengas una imagen, colócala en
`frontend/src/assets/products/` con el nombre de archivo indicado, agrega el SKU en
`frontend/src/data/productImageMap.json`, quítalo de `fallbacks` si aplica y corre
`npm run images:check`.

## Estilo base
```text
Square 1:1 professional food photography for a Mexican neighborhood chicken shop,
warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow
(#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows,
45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing
and clean, no text, no letters, no logos, no watermark, no hands, no people; a small
flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline
and a friendly smile in the top-right corner, about 12% of the frame, never covering
the food.
```

Para cortes crudos agrega siempre: `Fresh, clean, food-safe, no blood, no head, no feathers.`

## Prompt negativo
```text
text, letters, words, price tags, labels with text, brand logos, KFC logo,
Coca-Cola logo, watermark, signature, hands, people, clutter, plastic wrap,
styrofoam, blood pools, raw slime, animal head, feathers, eyes, deformed food,
duplicate items, extra fingers, low resolution, blurry, overexposed, busy background
```

## Prompts por producto

### 1. Pollo completo sin menudencia — `POLLO-SIN-MENUDENCIA` → `pollo-sin-menudencia.webp` (nuevo)
```text
One whole fresh raw chicken, cleaned and trussed, centered on a light oak cutting board, no giblets, a few parsley sprigs and a lemon half beside it, a folded red-and-yellow cloth in the background. Fresh, clean, food-safe, no blood, no head, no feathers. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 2. Salsas — `SALSAS` → `salsas.webp` (nuevo)
```text
Three small cream ceramic bowls of Mexican salsa roja, salsa verde and salsa habanera, glossy and freshly blended, garnished with cilantro, toasted chiles and lime wedges, arranged on a light oak board with a few tortilla chips. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 3. Brochetas — `BROCHETAS` → `brochetas.webp` (nuevo)
```text
Three grilled chicken skewers with red and yellow bell peppers and onion, glossy glaze, char marks, arranged on a cream plate with lime wedges and parsley. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 4. Pastor — `PASTOR` → `pastor.webp` (nuevo)
```text
A rustic clay bowl of cooked chicken al pastor with red adobo glaze, pineapple chunks, onion, cilantro and lime wedges, wooden spoon, warm and appetizing. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 5. Pollo empanizado (pechuga) — `POLLO-EMPANIZADO` → `pollo-empanizado.webp` (nuevo)
```text
Three golden crispy breaded chicken breast cutlets stacked on a cream ceramic plate, the top one cut open to show juicy white meat, parsley and lemon wedges. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 6. Boneless — `BONELESS` → `boneless.webp` (nuevo)
```text
A cream ceramic basket filled with crispy golden boneless chicken bites, glazed and glossy, with a small bowl of red dipping sauce, lime wedges and parsley. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 7. Medallones — `MEDALLONES` → `medallones.webp` (nuevo)
```text
Four golden pan-seared chicken medallions on a cream plate, one cut open to show juicy white meat, parsley, lime wedges and a light glaze. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 8. Pacholitas — `PACHOLITAS` → `pacholitas.webp` (nuevo)
```text
Small golden crispy breaded chicken cutlets, bite-sized pacholitas, stacked on a cream plate with lime wedges, parsley and a small bowl of salsa roja. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 9. Milanesa de muslo — `MILANESA-MUSLO` → `milanesa-muslo.webp` (nuevo)
```text
Three golden crispy breaded chicken thigh milanesas stacked on a cream ceramic plate, the top one cut open to show juicy dark meat, a small bowl of salsa verde and lime wedges. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 10. Piernitas adobadas — `PIERNITAS-ADOBADAS` → `piernitas-adobadas.webp` (nuevo)
```text
Six fresh raw chicken drumsticks coated in red adobo marinade on a light oak board, guajillo chiles, garlic cloves and a lime half. Fresh, clean, food-safe, no blood, no head, no feathers. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 11. Alitas adobadas — `ALITAS-ADOBADAS` → `alitas-adobadas.webp` (nuevo)
```text
A neat pile of fresh raw chicken wings coated in red adobo marinade on a light oak tray with guajillo chiles, garlic and a lime half. Fresh, clean, food-safe, no blood, no head, no feathers. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 12. Chorizo de pollo — `CHORIZO-POLLO` → `chorizo-pollo.webp` (nuevo)
```text
Fresh raw chicken chorizo links arranged on a light oak board with parsley, garlic cloves and a lime half, food-safe styling, no blood, no casing damage. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 13. Pollo completo con menudencia — `POLLO-ENTERO` → `pollo-entero.webp` (reemplazo opcional)
```text
One whole fresh raw chicken, cleaned and trussed, centered on a light oak cutting board, beside a small cream ceramic bowl of fresh chicken giblets (liver, hearts and gizzards), parsley sprigs, a lemon half and a folded red-and-yellow cloth. Fresh, clean, food-safe, no blood, no head, no feathers. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 14. Pechuga con hueso — `PECHUGA` → `pechuga.webp` (reemplazo)
```text
Two fresh raw bone-in chicken breasts with skin, arranged on a light oak board, thyme sprigs and lemon wedges. Fresh, clean, food-safe, no blood, no head, no feathers. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 15. Empanadas de rajas — `EMPANADA-POLLO` → `empanada-pollo.webp` (reemplazo)
```text
Three golden baked empanadas on a cream plate, one cut open showing roasted poblano strips and melted cheese, a small bowl of salsa roja and a lime wedge. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

### 16. Momias — `MOMIAS` → `momias.webp` (nuevo)
```text
A neat row of Mexican momias — hot dogs wrapped in crispy golden bacon — arranged on a light oak tray, one cut open showing the juicy sausage inside, a small bowl of salsa roja, lime wedges and parsley, fresh and appetizing. Square 1:1 professional food photography for a Mexican neighborhood chicken shop, warm cream background, light oak wood surface, deep red (#D32F2F) and warm yellow (#FBC02D) accents, soft diffused daylight from the upper left, gentle natural shadows, 45-degree overhead angle, shallow depth of field, crisp focus on the food, appetizing and clean, no text, no letters, no logos, no watermark, no hands, no people; a small flat white cartoon chicken mascot sticker with a red comb, yellow beak, red outline and a friendly smile in the top-right corner, about 12% of the frame, never covering the food.
```

## Archivos esperados
| # | SKU | Producto | Archivo |
|---|---|---|---|
| 1 | `POLLO-SIN-MENUDENCIA` | Pollo completo sin menudencia | `pollo-sin-menudencia.webp` |
| 2 | `SALSAS` | Salsas | `salsas.webp` |
| 3 | `BROCHETAS` | Brochetas | `brochetas.webp` |
| 4 | `PASTOR` | Pastor | `pastor.webp` |
| 5 | `POLLO-EMPANIZADO` | Pollo empanizado (pechuga) | `pollo-empanizado.webp` |
| 6 | `BONELESS` | Boneless | `boneless.webp` |
| 7 | `MEDALLONES` | Medallones | `medallones.webp` |
| 8 | `PACHOLITAS` | Pacholitas | `pacholitas.webp` |
| 9 | `MILANESA-MUSLO` | Milanesa de muslo | `milanesa-muslo.webp` |
| 10 | `PIERNITAS-ADOBADAS` | Piernitas adobadas | `piernitas-adobadas.webp` |
| 11 | `ALITAS-ADOBADAS` | Alitas adobadas | `alitas-adobadas.webp` |
| 12 | `CHORIZO-POLLO` | Chorizo de pollo | `chorizo-pollo.webp` |
| 13 | `POLLO-ENTERO` | Pollo completo con menudencia | `pollo-entero.webp` |
| 14 | `PECHUGA` | Pechuga con hueso | `pechuga.webp` |
| 15 | `EMPANADA-POLLO` | Empanadas de rajas | `empanada-pollo.webp` |
| 16 | `MOMIAS` | Momias | `momias.webp` |
