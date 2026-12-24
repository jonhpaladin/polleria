import {
  fetchDailyPriceSheet,
  saveRemoteDailyPriceSheet,
  type DailyPriceApiError,
} from "@/lib/dailyPricesApi";
import {
  clearLocalDailyPriceEdit,
  hasLocalDailyPriceEdit,
  readDailyPriceRows,
  replaceDailyPriceRows,
} from "@/lib/dailyPriceRepository";
import { getDb, type PolleriaDb } from "@/lib/db";
import { parseMoneyToCents } from "@/lib/money";
import type { Catalog } from "@/types/catalog";
import type { DailyPrice, RemoteDailyPriceSheet } from "@/types/dailyPrice";

export type DailyPriceSyncStatus = "uploaded" | "downloaded" | "unchanged" | "unavailable";

export interface DailyPriceSyncResult {
  rows: DailyPrice[];
  status: DailyPriceSyncStatus;
  error: DailyPriceApiError | null;
}

export interface SyncDailyPricesOptions {
  fetchSheet?: typeof fetchDailyPriceSheet;
  saveSheet?: typeof saveRemoteDailyPriceSheet;
}

export interface BackupDailyPricesOptions {
  saveSheet?: typeof saveRemoteDailyPriceSheet;
}

function sortByCatalog(rows: readonly DailyPrice[], catalog: Catalog): DailyPrice[] {
  const order = new Map(catalog.products.map((product, index) => [product.id, index]));
  return [...rows].sort(
    (left, right) =>
      (order.get(left.productId) ?? Number.MAX_SAFE_INTEGER) -
      (order.get(right.productId) ?? Number.MAX_SAFE_INTEGER),
  );
}

function mapRemoteRows(sheet: RemoteDailyPriceSheet): DailyPrice[] {
  return sheet.rows.map((row) => ({
    id: `${sheet.business_date}:${row.product_id}`,
    businessDate: sheet.business_date,
    productId: row.product_id,
    unit: row.unit,
    normalPriceCents: parseMoneyToCents(row.normal_price),
    promotionPriceCents:
      row.promotion_price === null ? null : parseMoneyToCents(row.promotion_price),
    wholesalePriceCents:
      row.wholesale_price === null ? null : parseMoneyToCents(row.wholesale_price),
    updatedAtUtc: row.updated_at_utc,
  }));
}

function mergeRemoteRows(
  localRows: readonly DailyPrice[],
  remoteRows: readonly DailyPrice[],
  catalog: Catalog,
): DailyPrice[] {
  const remoteByProduct = new Map(remoteRows.map((row) => [row.productId, row]));
  const activeIds = new Set(
    catalog.products.filter((product) => product.active).map((product) => product.id),
  );
  const merged = localRows.map((row) => remoteByProduct.get(row.productId) ?? row);
  const known = new Set(merged.map((row) => row.productId));
  for (const remote of remoteRows) {
    if (!known.has(remote.productId) && activeIds.has(remote.productId)) {
      merged.push(remote);
    }
  }
  return sortByCatalog(merged, catalog);
}

/**
 * Respalda la hoja local o aplica la más reciente:
 * - Sin edición local pendiente y con hoja remota: remota gana.
 * - Con edición local pendiente o sin hoja remota: sube la local.
 * - Sin red: conserva la local y deja la marca para el siguiente intento.
 */
export async function syncDailyPrices(
  catalog: Catalog,
  businessDate: string,
  localRows: readonly DailyPrice[],
  db: PolleriaDb = getDb(),
  options: SyncDailyPricesOptions = {},
): Promise<DailyPriceSyncResult> {
  const fetchSheet = options.fetchSheet ?? fetchDailyPriceSheet;
  const saveSheet = options.saveSheet ?? saveRemoteDailyPriceSheet;
  const remote = await fetchSheet(businessDate);
  if (remote.error) {
    return { rows: [...localRows], status: "unavailable", error: remote.error };
  }

  const stored = await readDailyPriceRows(db, businessDate);
  const currentRows = sortByCatalog(
    stored.length > 0 ? stored : [...localRows],
    catalog,
  );
  const remoteRows = remote.sheet ? mapRemoteRows(remote.sheet) : [];
  const localEdited = await hasLocalDailyPriceEdit(db, businessDate);

  if (remoteRows.length > 0 && !localEdited) {
    const merged = mergeRemoteRows(currentRows, remoteRows, catalog);
    const samePrices =
      merged.length === currentRows.length &&
      merged.every((row, index) => {
        const local = currentRows[index];
        return (
          local !== undefined &&
          row.productId === local.productId &&
          row.unit === local.unit &&
          row.normalPriceCents === local.normalPriceCents &&
          row.promotionPriceCents === local.promotionPriceCents &&
          row.wholesalePriceCents === local.wholesalePriceCents
        );
      });
    if (samePrices) {
      await clearLocalDailyPriceEdit(db, businessDate);
      return { rows: currentRows, status: "unchanged", error: null };
    }
    await replaceDailyPriceRows(db, businessDate, merged);
    await clearLocalDailyPriceEdit(db, businessDate);
    return { rows: merged, status: "downloaded", error: null };
  }

  const error = await saveSheet(businessDate, currentRows);
  if (error) {
    return { rows: currentRows, status: "unavailable", error };
  }
  await clearLocalDailyPriceEdit(db, businessDate);
  return { rows: currentRows, status: "uploaded", error: null };
}

/** Respalda enseguida la hoja recién guardada; si falla, la marca queda para reintentar. */
export async function backupDailyPrices(
  businessDate: string,
  rows: readonly DailyPrice[],
  db: PolleriaDb = getDb(),
  options: BackupDailyPricesOptions = {},
): Promise<DailyPriceApiError | null> {
  const saveSheet = options.saveSheet ?? saveRemoteDailyPriceSheet;
  const error = await saveSheet(businessDate, rows);
  if (error === null) {
    await clearLocalDailyPriceEdit(db, businessDate);
  }
  return error;
}
