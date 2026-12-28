import Dexie from "dexie";
import { afterEach, describe, expect, it, vi } from "vitest";

import { branchDbName, branchIdFromDbName } from "@/lib/branch";
import { createDb, migrateLegacyDb, type PolleriaDb } from "@/lib/db";
import { drainOutbox } from "@/lib/syncEngine";
import { persistTicket } from "@/lib/ticketRepository";
import { makeCatalog } from "@/test/fixtures";
import type { Cents } from "@/types/catalog";
import type { CartState, OutboxRecord, TicketWire } from "@/types/sale";

const openDbs: PolleriaDb[] = [];
let counter = 0;
const createdNames: string[] = [];

function newDb(name = `polleria-branch-test-${counter++}`): PolleriaDb {
  const db = createDb(name);
  openDbs.push(db);
  return db;
}

afterEach(async () => {
  for (const db of openDbs.splice(0)) {
    db.close();
    await Dexie.delete(db.name);
  }
  for (const name of createdNames.splice(0)) {
    await Dexie.delete(name);
  }
  localStorage.clear();
});

function cart(): CartState {
  return {
    paymentMethod: "cash",
    lines: [
      {
        lineId: "line-1",
        productId: "prd-pierna",
        sku: "PIERNA-MUSLO",
        name: "Pierna y muslo",
        categoryName: "Pollo",
        unit: "kg",
        quantity: 1,
        grams: 500 as never,
        priceSource: "lista",
        catalogUnitPriceCents: 15000 as Cents,
        unitPriceCents: 15000 as Cents,
        lineTotalCents: 7500 as Cents,
      },
    ],
  };
}

function outboxRecord(uuid: string, branchId: string): OutboxRecord {
  const payload: TicketWire = {
    schema_version: 1,
    client_order_uuid: uuid,
    sold_at_utc: "2026-12-28T18:00:00Z",
    business_date: "2026-12-28",
    payment_method: "cash",
    lines: [],
    total: "0.00",
    catalog_updated_at: "2026-12-28T17:00:00Z",
  };
  return {
    clientOrderUuid: uuid,
    branchId,
    schemaVersion: 1,
    status: "pending",
    enqueuedAt: "2026-12-28T18:00:00.000Z",
    attempts: 0,
    nextAttemptAt: null,
    lastError: null,
    payload,
  };
}

describe("nombres de base por sucursal", () => {
  it("deriva el slug solo de las bases de sucursal", () => {
    expect(branchDbName("tere")).toBe("polleria:tere");
    expect(branchIdFromDbName("polleria:zapopan")).toBe("zapopan");
    expect(branchIdFromDbName("polleria")).toBeNull();
    expect(branchIdFromDbName("polleria:otra")).toBeNull();
  });
});

describe("migración de la base histórica", () => {
  it("copia todas las tablas a Tlaquepaque, conserva la original y es idempotente", async () => {
    const sourceName = `legacy-source-${counter++}`;
    const targetName = `legacy-target-${counter++}`;
    createdNames.push(sourceName, targetName);
    const catalog = makeCatalog();
    const source = new Dexie(sourceName);
    source.version(5).stores({
      categories: "id, sortOrder",
      products: "id, &sku, categoryId",
      meta: "key",
      dailyPrices: "&id, businessDate, productId",
      tickets: "&clientOrderUuid, businessDate, soldAtUtc",
      outbox: "&clientOrderUuid, status, enqueuedAt, nextAttemptAt",
      cashCuts: "&businessDate, closedAtUtc",
      printJobs: "++id, status, createdAt, clientOrderUuid",
    });
    await source.open();
    await source.table("categories").bulkAdd(catalog.categories);
    await source.table("products").bulkAdd(catalog.products);
    await source.table("meta").put({ key: "catalog", value: { updatedAt: catalog.updatedAt } });
    await source.table("dailyPrices").put({
      id: "2026-12-28:prd-pierna",
      businessDate: "2026-12-28",
      productId: "prd-pierna",
      unit: "kg",
      normalPriceCents: 15000,
      promotionPriceCents: null,
      wholesalePriceCents: null,
      updatedAtUtc: "2026-12-28T15:00:00.000Z",
    });
    await source.table("tickets").put({
      schemaVersion: 1,
      clientOrderUuid: "11111111-1111-4111-8111-111111111111",
      localFolio: 1,
      soldAtUtc: "2026-12-28T18:00:00.000Z",
      businessDate: "2026-12-28",
      paymentMethod: "cash",
      lines: [],
      totalCents: 100,
      status: "confirmed",
      catalogUpdatedAt: catalog.updatedAt,
    });
    await source.table("outbox").put(outboxRecord("11111111-1111-4111-8111-111111111111", "tlaquepaque"));
    await source.table("cashCuts").put({
      businessDate: "2026-12-28",
      openingCashCents: 0,
      countedCashCents: 0,
      expectedCashCents: 0,
      differenceCents: 0,
      ticketCount: 1,
      totalCents: 100,
      byPayment: { cash: 0, card: 0, transfer: 0 },
      closedAtUtc: "2026-12-28T23:00:00.000Z",
      recalculatedAtUtc: null,
    });
    await source.table("printJobs").add({
      clientOrderUuid: "11111111-1111-4111-8111-111111111111",
      createdAt: "2026-12-28T18:00:00.000Z",
      status: "pending",
      attempts: 0,
      lastError: null,
      ticket: {},
      printedAtUtc: null,
      reason: "sale",
    });
    source.close();

    const first = await migrateLegacyDb(sourceName, targetName);

    expect(first.migrated).toBe(true);
    expect(first.counts).toEqual({
      tickets: 1,
      outbox: 1,
      cashCuts: 1,
      dailyPrices: 1,
      printJobs: 1,
    });
    expect(await Dexie.exists(sourceName)).toBe(true);
    const target = newDb(targetName);
    expect(await target.categories.count()).toBe(catalog.categories.length);
    expect(await target.tickets.count()).toBe(1);
    expect(await target.printJobs.count()).toBe(1);
    expect(await target.meta.get("legacy-migration")).toBeDefined();

    // Un segundo intento no vuelve a copiar ni pisa datos nuevos del destino.
    await target.tickets.delete("11111111-1111-4111-8111-111111111111");
    const second = await migrateLegacyDb(sourceName, targetName);
    expect(second.migrated).toBe(false);
    expect(await target.tickets.count()).toBe(0);
  });
});

describe("sucursal inmutable en ticket y outbox", () => {
  it("guarda la sucursal de la base en ticket y outbox nuevos", async () => {
    const db = newDb("polleria:tere");
    const persisted = await persistTicket(
      cart(),
      makeCatalog().updatedAt,
      new Date("2026-12-28T18:00:00Z"),
      "22222222-2222-4222-8222-222222222222",
      db,
    );

    expect(persisted.ticket.branchId).toBe("tere");
    expect(persisted.outbox.branchId).toBe("tere");
  });

  it("solo drena pendientes de la sucursal de la sesión", async () => {
    const db = newDb();
    await db.outbox.bulkAdd([
      outboxRecord("33333333-3333-4333-8333-333333333333", "tere"),
      outboxRecord("44444444-4444-4444-8444-444444444444", "zapopan"),
    ]);
    const post = vi.fn(async () => undefined);

    const summary = await drainOutbox({ db, post, branchId: "tere" });

    expect(summary.synced).toBe(1);
    expect(post).toHaveBeenCalledTimes(1);
    expect((post.mock.calls[0] as unknown as [TicketWire])[0].client_order_uuid).toBe(
      "33333333-3333-4333-8333-333333333333",
    );
    expect(await db.outbox.get("44444444-4444-4444-8444-444444444444")).toBeDefined();
  });
});
