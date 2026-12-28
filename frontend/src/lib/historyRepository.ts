import { parseMoneyToCents, sumCents } from "@/lib/money";
import type { PolleriaDb } from "@/lib/db";
import type { Cents } from "@/types/catalog";
import type {
  HistoryTicket,
  LocalTicket,
  RemoteSale,
} from "@/types/sale";

export interface HistorySummary {
  ticketCount: number;
  activeTotalCents: Cents;
  voidedTotalCents: Cents;
  voidedCount: number;
}

/** Tickets del rango inclusivo, del día y folio más recientes al más viejo. */
export async function listTicketsBetween(
  db: PolleriaDb,
  from: string,
  to: string,
): Promise<LocalTicket[]> {
  const tickets = await db.tickets
    .where("businessDate")
    .between(from, to, true, true)
    .toArray();
  return tickets.sort(
    (left, right) =>
      right.businessDate.localeCompare(left.businessDate) ||
      right.localFolio - left.localFolio,
  );
}

export function toHistoryTicket(ticket: LocalTicket): HistoryTicket {
  return { ...ticket, source: "local" };
}

/** Convierte una venta del backend al mismo formato que usa el historial local. */
export function fromRemoteSale(sale: RemoteSale): HistoryTicket {
  return {
    clientOrderUuid: sale.client_order_uuid,
    ...(sale.branch_id ? { branchId: sale.branch_id } : {}),
    localFolio: null,
    soldAtUtc: sale.sold_at_utc,
    businessDate: sale.business_date,
    paymentMethod: sale.payment_method,
    lines: sale.lines.map((line) => ({
      lineId: line.line_id,
      productId: line.product_id,
      sku: line.sku,
      name: line.name,
      categoryName: line.category_name,
      unit: line.unit,
      quantity: line.quantity,
      grams: line.grams as HistoryTicket["lines"][number]["grams"],
      priceSource: line.price_source,
      catalogUnitPriceCents: parseMoneyToCents(line.catalog_unit_price),
      unitPriceCents: parseMoneyToCents(line.unit_price),
      lineTotalCents: parseMoneyToCents(line.line_total),
    })),
    totalCents: parseMoneyToCents(sale.total),
    status: sale.status,
    voidedAtUtc: sale.voided_at_utc,
    voidReason: sale.void_reason,
    source: "remote",
  };
}

/**
 * Une ventas locales y sincronizadas sin duplicar: la copia local manda porque
 * conserva el folio y estados de anulación pendientes de este dispositivo.
 */
export function mergeHistoryTickets(
  localTickets: readonly LocalTicket[],
  remoteTickets: readonly RemoteSale[],
): HistoryTicket[] {
  const merged = new Map<string, HistoryTicket>();
  for (const remote of remoteTickets) {
    merged.set(remote.client_order_uuid, fromRemoteSale(remote));
  }
  for (const local of localTickets) {
    merged.set(local.clientOrderUuid, toHistoryTicket(local));
  }
  return [...merged.values()].sort(
    (left, right) => right.soldAtUtc.localeCompare(left.soldAtUtc),
  );
}

/** Búsqueda amigable por folio local o por los primeros caracteres del UUID remoto. */
export function filterTicketsByFolio<
  T extends Pick<HistoryTicket, "localFolio" | "clientOrderUuid">,
>(tickets: readonly T[], query: string): T[] {
  const text = query.trim().toLowerCase();
  if (!text) return [...tickets];
  return tickets.filter(
    (ticket) =>
      (ticket.localFolio !== null && String(ticket.localFolio).includes(text)) ||
      ticket.clientOrderUuid.toLowerCase().includes(text),
  );
}

export function summarizeTickets<
  T extends Pick<HistoryTicket, "status" | "totalCents">,
>(tickets: readonly T[]): HistorySummary {
  const active = tickets.filter((ticket) => ticket.status !== "voided");
  const voided = tickets.filter((ticket) => ticket.status === "voided");
  return {
    ticketCount: tickets.length,
    activeTotalCents: sumCents(active.map((ticket) => ticket.totalCents)),
    voidedTotalCents: sumCents(voided.map((ticket) => ticket.totalCents)),
    voidedCount: voided.length,
  };
}
