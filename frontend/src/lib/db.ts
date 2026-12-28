import Dexie, { type EntityTable, type IndexableType } from "dexie";

import { branchDbName, LEGACY_BRANCH_ID, LEGACY_DB_NAME } from "@/lib/branch";
import type { Category, Product } from "@/types/catalog";
import type { DailyPrice } from "@/types/dailyPrice";
import type { CashCut } from "@/types/report";
import type { PrintJob } from "@/types/print";
import type { LocalTicket, OutboxRecord } from "@/types/sale";

export interface CatalogMetaRow {
  key: string;
  value: {
    updatedAt: string;
    localFolio?: number;
    sourceName?: string;
    migratedTo?: string;
  };
}

/**
 * Base local. Las migraciones futuras se agregan con `this.version(n)` y
 * nunca borran lo pendiente de sincronizar.
 */
export class PolleriaDb extends Dexie {
  categories!: EntityTable<Category, "id">;
  products!: EntityTable<Product, "id">;
  meta!: EntityTable<CatalogMetaRow, "key">;
  dailyPrices!: EntityTable<DailyPrice, "id">;
  tickets!: EntityTable<LocalTicket, "clientOrderUuid">;
  outbox!: EntityTable<OutboxRecord, "clientOrderUuid">;
  cashCuts!: EntityTable<CashCut, "businessDate">;
  printJobs!: EntityTable<PrintJob, "id">;

  constructor(name = "polleria") {
    super(name);
    this.version(1).stores({
      categories: "id, sortOrder",
      products: "id, &sku, categoryId",
      meta: "key",
    });
    this.version(2).stores({
      categories: "id, sortOrder",
      products: "id, &sku, categoryId",
      meta: "key",
      dailyPrices: "&id, businessDate, productId",
      tickets: "&clientOrderUuid, businessDate, soldAtUtc",
      outbox: "&clientOrderUuid, status, enqueuedAt",
    });
    // v3 solo agrega un índice de reintento: Dexie conserva las filas existentes.
    this.version(3).stores({
      categories: "id, sortOrder",
      products: "id, &sku, categoryId",
      meta: "key",
      dailyPrices: "&id, businessDate, productId",
      tickets: "&clientOrderUuid, businessDate, soldAtUtc",
      outbox: "&clientOrderUuid, status, enqueuedAt, nextAttemptAt",
    });
    // v4 agrega los cortes de caja; ninguna tabla existente cambia.
    this.version(4).stores({
      categories: "id, sortOrder",
      products: "id, &sku, categoryId",
      meta: "key",
      dailyPrices: "&id, businessDate, productId",
      tickets: "&clientOrderUuid, businessDate, soldAtUtc",
      outbox: "&clientOrderUuid, status, enqueuedAt, nextAttemptAt",
      cashCuts: "&businessDate, closedAtUtc",
    });
    // v5 agrega la cola de impresión; las tablas de venta y sync no cambian.
    this.version(5).stores({
      categories: "id, sortOrder",
      products: "id, &sku, categoryId",
      meta: "key",
      dailyPrices: "&id, businessDate, productId",
      tickets: "&clientOrderUuid, businessDate, soldAtUtc",
      outbox: "&clientOrderUuid, status, enqueuedAt, nextAttemptAt",
      cashCuts: "&businessDate, closedAtUtc",
      printJobs: "++id, status, createdAt, clientOrderUuid",
    });
  }
}

let defaultDb: PolleriaDb | null = null;

/** Instancia única de la app; se abre de forma diferida en la primera consulta. */
export function getDb(): PolleriaDb {
  defaultDb ??= new PolleriaDb();
  return defaultDb;
}

/**
 * Cambia la base activa a la de la sucursal y cierra la anterior. Debe llamarse
 * antes de montar los hooks de la app; los tests pueden seguir usando `getDb()`
 * sin activar sucursal.
 */
export async function activateBranchDb(branchId: string): Promise<PolleriaDb> {
  const name = branchDbName(branchId);
  if (defaultDb?.name === name && defaultDb.isOpen()) return defaultDb;
  defaultDb?.close();
  const db = new PolleriaDb(name);
  await db.open();
  defaultDb = db;
  return db;
}

/** Cierra la base activa al cerrar sesión o desmontar la app de sucursal. */
export function deactivateDb(): void {
  defaultDb?.close();
  defaultDb = null;
}

export interface LegacyMigrationResult {
  migrated: boolean;
  counts: {
    tickets: number;
    outbox: number;
    cashCuts: number;
    dailyPrices: number;
    printJobs: number;
  };
}

const LEGACY_TABLE_KEYS: { name: string; key: string }[] = [
  { name: "categories", key: "id" },
  { name: "products", key: "id" },
  { name: "meta", key: "key" },
  { name: "dailyPrices", key: "id" },
  { name: "tickets", key: "clientOrderUuid" },
  { name: "outbox", key: "clientOrderUuid" },
  { name: "cashCuts", key: "businessDate" },
  { name: "printJobs", key: "id" },
];

/**
 * Copia la base anterior `polleria` a la base de Tlaquepaque sin borrar la
 * original. Es idempotente: si la marca ya existe, no vuelve a copiar. Usa
 * `bulkAdd` solo con filas ausentes para no pisar datos nuevos del destino.
 */
export async function migrateLegacyDb(
  sourceName = LEGACY_DB_NAME,
  targetName = branchDbName(LEGACY_BRANCH_ID),
): Promise<LegacyMigrationResult> {
  const empty = {
    migrated: false,
    counts: { tickets: 0, outbox: 0, cashCuts: 0, dailyPrices: 0, printJobs: 0 },
  };
  if (!(await Dexie.exists(sourceName))) return empty;

  const source = new PolleriaDb(sourceName);
  const target = new PolleriaDb(targetName);
  try {
    await source.open();
    await target.open();
    const marker = await target.meta.get("legacy-migration");
    if (marker) return empty;

    for (const { name, key } of LEGACY_TABLE_KEYS) {
      const sourceTable = source.table(name);
      const targetTable = target.table(name);
      const sourceRows = (await sourceTable.toArray()) as Record<string, unknown>[];
      if (sourceRows.length === 0) continue;
      const keys = sourceRows.map((row) => row[key]) as IndexableType[];
      const existing = await targetTable.bulkGet(keys);
      const missing = sourceRows.filter((_row, index) => existing[index] === undefined);
      if (missing.length > 0) await targetTable.bulkAdd(missing);
    }

    await target.meta.put({
      key: "legacy-migration",
      value: {
        updatedAt: new Date().toISOString(),
        sourceName,
        migratedTo: targetName,
      },
    });
    const counts = {
      tickets: await target.tickets.count(),
      outbox: await target.outbox.count(),
      cashCuts: await target.cashCuts.count(),
      dailyPrices: await target.dailyPrices.count(),
      printJobs: await target.printJobs.count(),
    };
    return { migrated: true, counts };
  } finally {
    source.close();
    target.close();
  }
}

/** Fábrica para tests: cada uno usa un nombre de base distinto. */
export function createDb(name?: string): PolleriaDb {
  return new PolleriaDb(name);
}
