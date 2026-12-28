import Dexie from "dexie";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { HistoryTab } from "@/components/pos/HistoryTab";
import { businessDate } from "@/lib/dailyPrices";
import { createDb, type PolleriaDb } from "@/lib/db";
import type { RemoteSalesResult } from "@/lib/salesHistoryApi";
import type { Cents } from "@/types/catalog";
import type { LocalTicket, RemoteSale } from "@/types/sale";

const noRemoteSales = vi.fn(
  async (): Promise<RemoteSalesResult> => ({ sales: [], error: null }),
);

const openDbs: PolleriaDb[] = [];
let counter = 0;

function newDb(): PolleriaDb {
  const db = createDb(`polleria-history-ui-${counter++}`);
  openDbs.push(db);
  return db;
}

afterEach(async () => {
  for (const db of openDbs.splice(0)) {
    db.close();
    await Dexie.delete(db.name);
  }
});

function ticket(
  uuid: string,
  folio: number,
  status: LocalTicket["status"] = "confirmed",
): LocalTicket {
  const today = businessDate(new Date());
  return {
    schemaVersion: 1,
    clientOrderUuid: uuid,
    localFolio: folio,
    soldAtUtc: new Date().toISOString(),
    businessDate: today,
    paymentMethod: "cash",
    lines: [
      {
        lineId: `line-${folio}`,
        productId: "prd-pierna",
        sku: "PIERNA-MUSLO",
        name: "Pierna y muslo",
        categoryName: "Pollo crudo",
        unit: "kg",
        quantity: 1,
        grams: 500 as never,
        priceSource: "lista",
        catalogUnitPriceCents: 10000 as Cents,
        unitPriceCents: 10000 as Cents,
        lineTotalCents: 5000 as Cents,
      },
    ],
    totalCents: 5000 as Cents,
    status,
    catalogUpdatedAt: "2026-11-11T18:04:00Z",
    ...(status === "voided"
      ? {
          voidedAtUtc: new Date().toISOString(),
          voidReason: "Cobro incorrecto",
          voidPending: false,
        }
      : {}),
  };
}

function remoteSale(overrides: Partial<RemoteSale> = {}): RemoteSale {
  const today = businessDate(new Date());
  return {
    client_order_uuid: "33333333-3333-4333-8333-333333333333",
    sold_at_utc: new Date().toISOString(),
    business_date: today,
    payment_method: "cash",
    total: "123.50",
    status: "confirmed",
    voided_at_utc: null,
    void_reason: null,
    received_at: new Date().toISOString(),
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
    ...overrides,
  };
}

describe("HistoryTab", () => {
  it("lista las ventas de hoy y filtra por folio", async () => {
    const db = newDb();
    await db.tickets.bulkAdd([
      ticket("11111111-1111-4111-8111-111111111111", 1),
      ticket("22222222-2222-4222-8222-222222222222", 2, "voided"),
    ]);

    render(<HistoryTab db={db} fetchRemote={noRemoteSales} />);

    expect(await screen.findByText("Folio #1")).toBeInTheDocument();
    expect(screen.getByText("Folio #2")).toBeInTheDocument();
    expect(screen.getByText("Anulada")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Buscar folio o ID"), {
      target: { value: "2" },
    });

    expect(screen.queryByText("Folio #1")).not.toBeInTheDocument();
    expect(screen.getByText("Folio #2")).toBeInTheDocument();
  });

  it("reimprime el snapshot del ticket desde el detalle", async () => {
    const db = newDb();
    const onReprint = vi.fn().mockResolvedValue(undefined);
    await db.tickets.add(ticket("11111111-1111-4111-8111-111111111111", 1));

    render(<HistoryTab db={db} fetchRemote={noRemoteSales} onReprint={onReprint} />);

    fireEvent.click(await screen.findByText("Folio #1"));
    fireEvent.click(await screen.findByRole("button", { name: "Reimprimir" }));

    await waitFor(() => expect(onReprint).toHaveBeenCalledTimes(1));
    expect(onReprint.mock.calls[0]?.[0]).toMatchObject({ localFolio: 1 });
  });

  it("muestra automáticamente las ventas sincronizadas de otro dispositivo", async () => {
    const db = newDb();
    const fetchRemote = vi.fn(
      async (): Promise<RemoteSalesResult> => ({
        sales: [remoteSale()],
        error: null,
      }),
    );

    render(<HistoryTab db={db} fetchRemote={fetchRemote} />);

    expect(await screen.findByText("Venta 33333333")).toBeInTheDocument();
    expect(screen.getByText("Sincronizada")).toBeInTheDocument();
    expect(screen.getAllByText("$123.50").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Pierna y muslo")).toBeInTheDocument();
    expect(fetchRemote).toHaveBeenCalledWith(
      businessDate(new Date()),
      businessDate(new Date()),
    );
  });

  it("avisa si la sesión no sirve para consultar ventas sincronizadas", async () => {
    const db = newDb();
    const fetchRemote = vi.fn(
      async (): Promise<RemoteSalesResult> => ({ sales: [], error: "auth" }),
    );

    render(<HistoryTab db={db} fetchRemote={fetchRemote} />);

    expect(
      await screen.findByText(
        "La sesión venció o no es válida; inicia sesión de nuevo para ver las ventas sincronizadas.",
      ),
    ).toBeInTheDocument();
  });
});
