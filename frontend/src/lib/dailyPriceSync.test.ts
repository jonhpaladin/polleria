import Dexie from "dexie";
import { afterEach, describe, expect, it, vi } from "vitest";

import { centsToDecimal } from "@/lib/money";
import { createDb, type PolleriaDb } from "@/lib/db";
import { buildBaseDailyPrices } from "@/lib/dailyPrices";
import {
  openDailyPrices,
  saveDailyPriceDrafts,
} from "@/lib/dailyPriceRepository";
import {
  backupDailyPrices,
  syncDailyPrices,
} from "@/lib/dailyPriceSync";
import { makeCatalog } from "@/test/fixtures";
import type { DailyPrice, RemoteDailyPriceSheet } from "@/types/dailyPrice";

const DATE = "2026-12-23";
const NOW = new Date("2026-12-23T15:00:00Z");
const catalog = makeCatalog();
const openDbs: PolleriaDb[] = [];
let counter = 0;

function newDb(): PolleriaDb {
  const db = createDb(`polleria-daily-sync-${counter++}`);
  openDbs.push(db);
  return db;
}

afterEach(async () => {
  for (const db of openDbs.splice(0)) {
    db.close();
    await Dexie.delete(db.name);
  }
});

function remoteSheet(rows: readonly DailyPrice[]): RemoteDailyPriceSheet {
  return {
    business_date: DATE,
    rows: rows.map((row) => ({
      product_id: row.productId,
      unit: row.unit,
      normal_price: centsToDecimal(row.normalPriceCents),
      promotion_price:
        row.promotionPriceCents === null ? null : centsToDecimal(row.promotionPriceCents),
      wholesale_price:
        row.wholesalePriceCents === null ? null : centsToDecimal(row.wholesalePriceCents),
      updated_at_utc: row.updatedAtUtc,
    })),
  };
}

describe("syncDailyPrices", () => {
  it("sube la hoja local cuando la nube aún no tiene respaldo", async () => {
    const db = newDb();
    const local = await openDailyPrices(catalog, NOW, db);
    const saveSheet = vi.fn(async () => null);

    const result = await syncDailyPrices(catalog, DATE, local.rows, db, {
      fetchSheet: async () => ({ sheet: null, error: null }),
      saveSheet,
    });

    expect(result.status).toBe("uploaded");
    expect(saveSheet).toHaveBeenCalledWith(DATE, local.rows);
  });

  it("aplica la hoja remota si no hay ediciones locales pendientes", async () => {
    const db = newDb();
    const local = await openDailyPrices(catalog, NOW, db);
    const remoteRows = local.rows.map((row) =>
      row.productId === "prd-pierna"
        ? { ...row, normalPriceCents: 16000 as DailyPrice["normalPriceCents"] }
        : row,
    );

    const result = await syncDailyPrices(catalog, DATE, local.rows, db, {
      fetchSheet: async () => ({ sheet: remoteSheet(remoteRows), error: null }),
      saveSheet: vi.fn(async () => null),
    });

    expect(result.status).toBe("downloaded");
    expect(result.rows.find((row) => row.productId === "prd-pierna")?.normalPriceCents).toBe(
      16000,
    );
    expect(
      (await db.dailyPrices.get(`${DATE}:prd-pierna`))?.normalPriceCents,
    ).toBe(16000);
  });

  it("sube la edición local pendiente aunque exista una hoja remota", async () => {
    const db = newDb();
    const local = await openDailyPrices(catalog, NOW, db);
    await saveDailyPriceDrafts(
      catalog,
      DATE,
      [{ productId: "prd-pierna", normal: "165.00", promotion: "", wholesale: "" }],
      new Date("2026-12-23T16:00:00Z"),
      db,
    );
    const remoteRows = local.rows.map((row) =>
      row.productId === "prd-pierna"
        ? { ...row, normalPriceCents: 15000 as DailyPrice["normalPriceCents"] }
        : row,
    );
    const saveSheet = vi.fn(async () => null);

    const result = await syncDailyPrices(catalog, DATE, local.rows, db, {
      fetchSheet: async () => ({ sheet: remoteSheet(remoteRows), error: null }),
      saveSheet,
    });

    expect(result.status).toBe("uploaded");
    expect(saveSheet).toHaveBeenCalledWith(
      DATE,
      expect.arrayContaining([
        expect.objectContaining({ productId: "prd-pierna", normalPriceCents: 16500 }),
      ]),
    );
    expect((await db.dailyPrices.get(`${DATE}:prd-pierna`))?.normalPriceCents).toBe(16500);
  });

  it("conserva la hoja local si no hay red o falla el respaldo", async () => {
    const db = newDb();
    const local = await openDailyPrices(catalog, NOW, db);

    const result = await syncDailyPrices(catalog, DATE, local.rows, db, {
      fetchSheet: async () => ({ sheet: null, error: "unavailable" }),
      saveSheet: vi.fn(async () => null),
    });

    expect(result).toEqual({
      rows: local.rows,
      status: "unavailable",
      error: "unavailable",
    });
  });

  it("no reemplaza la hoja si los precios remotos son iguales", async () => {
    const db = newDb();
    const local = await openDailyPrices(catalog, NOW, db);

    const result = await syncDailyPrices(catalog, DATE, local.rows, db, {
      fetchSheet: async () => ({ sheet: remoteSheet(local.rows), error: null }),
      saveSheet: vi.fn(async () => null),
    });

    expect(result.status).toBe("unchanged");
  });
});

describe("backupDailyPrices", () => {
  it("guarda sin marcar error cuando la API responde bien", async () => {
    const db = newDb();
    const rows = buildBaseDailyPrices(catalog, DATE, NOW.toISOString());
    const saveSheet = vi.fn(async () => null);

    const error = await backupDailyPrices(DATE, rows, db, { saveSheet });

    expect(error).toBeNull();
    expect(saveSheet).toHaveBeenCalledWith(DATE, rows);
  });
});
