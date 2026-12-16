import { describe, expect, it } from "vitest";

import seedWire from "@/data/seedCatalog.json";
import { validateCatalogPayload } from "@/lib/catalog";
import {
  fallbackInitial,
  INTENTIONAL_FALLBACKS,
  PRODUCT_IMAGE_BY_SKU,
  productImageUrl,
} from "@/lib/productImages";

function activeProducts() {
  const result = validateCatalogPayload(seedWire);
  if (!result.ok) throw new Error(result.error.detail);
  return result.catalog.products.filter((product) => product.active);
}

describe("productImages", () => {
  it("cubre los 35 productos activos con imagen o respaldo declarado", () => {
    const active = activeProducts();
    const mapped = active.filter((product) => PRODUCT_IMAGE_BY_SKU[product.sku] !== undefined);
    const activeSkus = new Set(active.map((product) => product.sku));

    expect(active).toHaveLength(35);
    expect(mapped).toHaveLength(23);
    expect(INTENTIONAL_FALLBACKS).toHaveLength(12);
    for (const sku of INTENTIONAL_FALLBACKS) {
      expect(activeSkus.has(sku), sku).toBe(true);
      expect(PRODUCT_IMAGE_BY_SKU[sku], sku).toBeUndefined();
    }
  });

  it("resuelve una URL para cada SKU con imagen y null para el resto", () => {
    for (const [sku] of Object.entries(PRODUCT_IMAGE_BY_SKU)) {
      expect(productImageUrl(sku), sku).not.toBeNull();
    }
    expect(productImageUrl("REFRESCO")).toBeNull();
    expect(productImageUrl("NO-EXISTE")).toBeNull();
  });

  it("genera la inicial del respaldo", () => {
    expect(fallbackInitial("Agua 600 ml")).toBe("A");
    expect(fallbackInitial("  pollo entero")).toBe("P");
    expect(fallbackInitial("")).toBe("?");
  });
});
