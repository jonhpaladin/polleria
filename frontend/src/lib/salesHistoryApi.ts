import { authBlocked, authHeaders, getSession, notifyAuthRequired } from "@/lib/auth";
import type { RemoteSale, RemoteSaleLine, RemoteSalesPayload } from "@/types/sale";

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export type RemoteSalesError = "auth" | "unavailable";

export interface RemoteSalesResult {
  sales: RemoteSale[];
  error: RemoteSalesError | null;
}

export interface FetchRemoteSalesOptions {
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  /** Solo admin: sucursal filtrada; `null`/omitido es consolidado. */
  branchId?: string | null;
}

const PAYMENT_METHODS = new Set(["cash", "card", "transfer"]);
const PRICE_SOURCES = new Set(["lista", "promocion", "mayoreo", "manual"]);

function isRemoteLine(value: unknown): value is RemoteSaleLine {
  if (typeof value !== "object" || value === null) return false;
  const line = value as Record<string, unknown>;
  return (
    typeof line.line_id === "string" &&
    typeof line.product_id === "string" &&
    typeof line.sku === "string" &&
    typeof line.name === "string" &&
    typeof line.category_name === "string" &&
    (line.unit === "kg" || line.unit === "piece") &&
    typeof line.quantity === "number" &&
    (line.grams === null || typeof line.grams === "number") &&
    typeof line.price_source === "string" &&
    PRICE_SOURCES.has(line.price_source) &&
    typeof line.catalog_unit_price === "string" &&
    typeof line.unit_price === "string" &&
    typeof line.line_total === "string"
  );
}

function isRemoteSale(value: unknown): value is RemoteSale {
  if (typeof value !== "object" || value === null) return false;
  const sale = value as Record<string, unknown>;
  return (
    typeof sale.client_order_uuid === "string" &&
    typeof sale.sold_at_utc === "string" &&
    typeof sale.business_date === "string" &&
    typeof sale.payment_method === "string" &&
    PAYMENT_METHODS.has(sale.payment_method) &&
    typeof sale.total === "string" &&
    (sale.status === "confirmed" || sale.status === "voided") &&
    (sale.voided_at_utc === null || typeof sale.voided_at_utc === "string") &&
    (sale.void_reason === null || typeof sale.void_reason === "string") &&
    typeof sale.received_at === "string" &&
    Array.isArray(sale.lines) &&
    sale.lines.every(isRemoteLine)
  );
}

function isRemoteSalesPayload(value: unknown): value is RemoteSalesPayload {
  if (typeof value !== "object" || value === null) return false;
  const payload = value as Record<string, unknown>;
  return Array.isArray(payload.sales) && payload.sales.every(isRemoteSale);
}

/** Consulta las ventas ya sincronizadas de un rango; nunca rompe el historial local. */
export async function fetchRemoteSales(
  from: string,
  to: string,
  options: FetchRemoteSalesOptions = {},
): Promise<RemoteSalesResult> {
  const {
    baseUrl = DEFAULT_BASE_URL,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    fetchImpl = fetch,
    branchId = null,
  } = options;
  if (authBlocked()) {
    notifyAuthRequired();
    return { sales: [], error: "auth" };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const branchQuery = branchId ? `&branch_id=${encodeURIComponent(branchId)}` : "";
    const url = `${baseUrl.replace(/\/+$/, "")}/sales?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}${branchQuery}`;
    const response = await fetchImpl(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", ...authHeaders() },
    });
    if (response.status === 401 || response.status === 403) {
      if (response.status === 401 && getSession()) notifyAuthRequired();
      return { sales: [], error: "auth" };
    }
    if (!response.ok) {
      return { sales: [], error: "unavailable" };
    }
    const body: unknown = await response.json();
    if (!isRemoteSalesPayload(body)) {
      return { sales: [], error: "unavailable" };
    }
    return { sales: body.sales, error: null };
  } catch {
    return { sales: [], error: "unavailable" };
  } finally {
    clearTimeout(timer);
  }
}
