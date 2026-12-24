import { afterEach, describe, expect, it, vi } from "vitest";

import { clearDeviceKey, setDeviceKey } from "@/lib/deviceKey";
import { fetchDailyPriceSheet, saveRemoteDailyPriceSheet } from "@/lib/dailyPricesApi";
import { buildBaseDailyPrices } from "@/lib/dailyPrices";
import { makeCatalog } from "@/test/fixtures";

const DATE = "2026-12-23";
const catalog = makeCatalog();
const rows = buildBaseDailyPrices(catalog, DATE, "2026-12-23T15:00:00.000Z");

const remoteSheet = {
  business_date: DATE,
  rows: [
    {
      product_id: "prd-pierna",
      unit: "kg",
      normal_price: "155.50",
      promotion_price: "140.00",
      wholesale_price: null,
      updated_at_utc: "2026-12-23T15:00:00Z",
    },
  ],
};

function jsonResponse(payload: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  } as Response;
}

afterEach(() => {
  clearDeviceKey();
});

describe("dailyPricesApi", () => {
  it("descarga la hoja respaldada de la fecha", async () => {
    setDeviceKey("local-secreta");
    const fetchImpl = vi.fn(async () => jsonResponse(remoteSheet));

    const result = await fetchDailyPriceSheet(DATE, {
      baseUrl: "http://api.test/",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(result).toEqual({ sheet: remoteSheet, error: null });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`http://api.test/daily-prices/${DATE}`);
    expect(init.headers).toMatchObject({ "X-Device-Key": "local-secreta" });
  });

  it("sube la hoja completa con precios como string decimal", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(remoteSheet));

    const error = await saveRemoteDailyPriceSheet(DATE, rows, {
      baseUrl: "http://api.test",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(error).toBeNull();
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`http://api.test/daily-prices/${DATE}`);
    expect(init.method).toBe("PUT");
    const body = JSON.parse(String(init.body)) as { rows: Record<string, unknown>[] };
    expect(body.rows.find((row) => row.product_id === "prd-pierna")).toMatchObject({
      unit: "kg",
      normal_price: "150.00",
      promotion_price: "130.00",
      wholesale_price: null,
    });
  });

  it("distingue falta de clave, red caída y contrato inválido", async () => {
    const unauthorized = vi.fn(async () => jsonResponse({ detail: "clave" }, 401));
    await expect(
      fetchDailyPriceSheet(DATE, {
        baseUrl: "http://api.test",
        fetchImpl: unauthorized as unknown as typeof fetch,
      }),
    ).resolves.toEqual({ sheet: null, error: "auth" });

    const offline = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(
      fetchDailyPriceSheet(DATE, {
        baseUrl: "http://api.test",
        fetchImpl: offline as unknown as typeof fetch,
      }),
    ).resolves.toEqual({ sheet: null, error: "unavailable" });

    const invalid = vi.fn(async () => jsonResponse({ rows: [] }));
    await expect(
      fetchDailyPriceSheet(DATE, {
        baseUrl: "http://api.test",
        fetchImpl: invalid as unknown as typeof fetch,
      }),
    ).resolves.toEqual({ sheet: null, error: "unavailable" });
  });
});
