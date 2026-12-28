import { afterEach, describe, expect, it, vi } from "vitest";

import { clearSession, saveSession } from "@/lib/auth";
import { fetchRemoteSales } from "@/lib/salesHistoryApi";

const body = {
  sales: [
    {
      client_order_uuid: "33333333-3333-4333-8333-333333333333",
      sold_at_utc: "2026-11-22T18:30:00Z",
      business_date: "2026-11-22",
      payment_method: "cash",
      total: "123.50",
      status: "confirmed",
      voided_at_utc: null,
      void_reason: null,
      received_at: "2026-11-22T18:31:00Z",
      lines: [
        {
          line_id: "remote-line-1",
          product_id: "prd-pierna",
          sku: "PIERNA-MUSLO",
          name: "Pierna y muslo",
          category_name: "Pollo crudo",
          unit: "kg",
          quantity: 1,
          grams: 1000,
          price_source: "lista",
          catalog_unit_price: "123.50",
          unit_price: "123.50",
          line_total: "123.50",
        },
      ],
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

const session = {
  token: "token-tlaquepaque",
  expiresAt: "2099-01-01T00:00:00Z",
  user: {
    username: "tlaquepaque",
    role: "branch" as const,
    branchId: "tlaquepaque",
    branch: { id: "tlaquepaque", name: "Tlaquepaque", address: "Porvenir 275" },
  },
};

afterEach(() => {
  clearSession();
});

describe("fetchRemoteSales", () => {
  it("consulta el historial sincronizado con la sesión Bearer", async () => {
    saveSession(session);
    const fetchImpl = vi.fn(async () => jsonResponse(body));

    const result = await fetchRemoteSales("2026-11-21", "2026-11-22", {
      baseUrl: "http://api.test/",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(result).toEqual({ sales: body.sales, error: null });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://api.test/sales?from=2026-11-21&to=2026-11-22");
    expect(init.headers).toMatchObject({ Authorization: "Bearer token-tlaquepaque" });
  });

  it("distingue la falta de sesión de un fallo de red", async () => {
    const unauthorized = vi.fn(async () => jsonResponse({ detail: "Clave inválida" }, 401));

    await expect(
      fetchRemoteSales("2026-11-22", "2026-11-22", {
        baseUrl: "http://api.test",
        fetchImpl: unauthorized as unknown as typeof fetch,
      }),
    ).resolves.toEqual({ sales: [], error: "auth" });

    const offline = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(
      fetchRemoteSales("2026-11-22", "2026-11-22", {
        baseUrl: "http://api.test",
        fetchImpl: offline as unknown as typeof fetch,
      }),
    ).resolves.toEqual({ sales: [], error: "unavailable" });
  });

  it("rechaza un payload que no cumple el contrato", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ sales: [{ total: 123 }] }));

    await expect(
      fetchRemoteSales("2026-11-22", "2026-11-22", {
        baseUrl: "http://api.test",
        fetchImpl: fetchImpl as unknown as typeof fetch,
      }),
    ).resolves.toEqual({ sales: [], error: "unavailable" });
  });
});
