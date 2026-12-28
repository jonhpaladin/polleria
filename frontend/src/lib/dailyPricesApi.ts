import { authBlocked, authHeaders, getSession, notifyAuthRequired } from "@/lib/auth";
import { centsToDecimal } from "@/lib/money";
import type {
  DailyPrice,
  RemoteDailyPriceRow,
  RemoteDailyPriceSheet,
} from "@/types/dailyPrice";

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export type DailyPriceApiError = "auth" | "unavailable";

export interface DailyPriceSheetResult {
  sheet: RemoteDailyPriceSheet | null;
  error: DailyPriceApiError | null;
}

export interface DailyPriceApiOptions {
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  /** Solo admin: sucursal seleccionada; usuarios de sucursal no lo envían. */
  branchId?: string | null;
}

function isRemoteRow(value: unknown): value is RemoteDailyPriceRow {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.product_id === "string" &&
    (row.unit === "kg" || row.unit === "piece") &&
    typeof row.normal_price === "string" &&
    (row.promotion_price === null || typeof row.promotion_price === "string") &&
    (row.wholesale_price === null || typeof row.wholesale_price === "string") &&
    typeof row.updated_at_utc === "string"
  );
}

function isRemoteSheet(value: unknown): value is RemoteDailyPriceSheet {
  if (typeof value !== "object" || value === null) return false;
  const sheet = value as Record<string, unknown>;
  return (
    typeof sheet.business_date === "string" &&
    Array.isArray(sheet.rows) &&
    sheet.rows.every(isRemoteRow)
  );
}

function headers(includeJson = false): Record<string, string> {
  return {
    Accept: "application/json",
    ...(includeJson ? { "Content-Type": "application/json" } : {}),
    ...authHeaders(),
  };
}

function sheetUrl(baseUrl: string, businessDate: string, branchId?: string | null): string {
  const branchQuery = branchId ? `?branch_id=${encodeURIComponent(branchId)}` : "";
  return `${baseUrl.replace(/\/+$/, "")}/daily-prices/${encodeURIComponent(businessDate)}${branchQuery}`;
}

function handleAuthStatus(status: number): void {
  if (status === 401 && getSession()) notifyAuthRequired();
}

/** Descarga la hoja respaldada de una fecha; nunca lanza por red. */
export async function fetchDailyPriceSheet(
  businessDate: string,
  options: DailyPriceApiOptions = {},
): Promise<DailyPriceSheetResult> {
  const {
    baseUrl = DEFAULT_BASE_URL,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    fetchImpl = fetch,
    branchId = null,
  } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (authBlocked()) {
      notifyAuthRequired();
      return { sheet: null, error: "auth" };
    }
    const response = await fetchImpl(sheetUrl(baseUrl, businessDate, branchId), {
      signal: controller.signal,
      headers: headers(),
    });
    if (response.status === 401 || response.status === 403) {
      handleAuthStatus(response.status);
      return { sheet: null, error: "auth" };
    }
    if (!response.ok) return { sheet: null, error: "unavailable" };
    const body: unknown = await response.json();
    if (!isRemoteSheet(body)) return { sheet: null, error: "unavailable" };
    return { sheet: body, error: null };
  } catch {
    return { sheet: null, error: "unavailable" };
  } finally {
    clearTimeout(timer);
  }
}

/** Sube la hoja completa del día; devuelve `null` si se respaldó bien. */
export async function saveRemoteDailyPriceSheet(
  businessDate: string,
  rows: readonly DailyPrice[],
  options: DailyPriceApiOptions = {},
): Promise<DailyPriceApiError | null> {
  const {
    baseUrl = DEFAULT_BASE_URL,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    fetchImpl = fetch,
    branchId = null,
  } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (authBlocked()) {
      notifyAuthRequired();
      return "auth";
    }
    const response = await fetchImpl(
      sheetUrl(baseUrl, businessDate, branchId),
      {
        method: "PUT",
        signal: controller.signal,
        headers: headers(true),
        body: JSON.stringify({
          rows: rows.map((row) => ({
            product_id: row.productId,
            unit: row.unit,
            normal_price: centsToDecimal(row.normalPriceCents),
            promotion_price:
              row.promotionPriceCents === null
                ? null
                : centsToDecimal(row.promotionPriceCents),
            wholesale_price:
              row.wholesalePriceCents === null
                ? null
                : centsToDecimal(row.wholesalePriceCents),
            updated_at_utc: row.updatedAtUtc,
          })),
        }),
      },
    );
    if (response.status === 401 || response.status === 403) {
      handleAuthStatus(response.status);
      return "auth";
    }
    if (!response.ok) return "unavailable";
    return null;
  } catch {
    return "unavailable";
  } finally {
    clearTimeout(timer);
  }
}
