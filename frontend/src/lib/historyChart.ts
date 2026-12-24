import { sumCents } from "@/lib/money";
import type { Cents } from "@/types/catalog";
import type { HistoryTicket } from "@/types/sale";

export interface DailySalesPoint {
  date: string;
  totalCents: Cents;
  ticketCount: number;
}

type DateParts = [year: number, month: number, day: number];

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDate(value: string): DateParts | null {
  const match = DATE_PATTERN.exec(value);
  if (!match) return null;
  const parts: DateParts = [Number(match[1]), Number(match[2]), Number(match[3])];
  const check = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  if (
    check.getUTCFullYear() !== parts[0] ||
    check.getUTCMonth() + 1 !== parts[1] ||
    check.getUTCDate() !== parts[2]
  ) {
    return null;
  }
  return parts;
}

function formatParts(parts: DateParts): string {
  return `${String(parts[0]).padStart(4, "0")}-${String(parts[1]).padStart(2, "0")}-${String(parts[2]).padStart(2, "0")}`;
}

function nextDate(value: string): string | null {
  const parts = parseDate(value);
  if (!parts) return null;
  const next = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + 1));
  return formatParts([next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate()]);
}

/** Días naturales inclusivos del rango; no usa la zona horaria del dispositivo. */
export function listBusinessDates(from: string, to: string): string[] {
  if (!parseDate(from) || !parseDate(to) || from > to) return [];
  const dates: string[] = [];
  let current: string | null = from;
  while (current !== null && current <= to) {
    dates.push(current);
    current = nextDate(current);
  }
  return dates;
}

/** Ventas activas (sin anuladas) por día del rango; incluye días en cero. */
export function salesByDay(
  tickets: readonly Pick<HistoryTicket, "businessDate" | "status" | "totalCents">[],
  from: string,
  to: string,
): DailySalesPoint[] {
  const dates = listBusinessDates(from, to);
  const byDate = new Map<string, Cents[]>(
    dates.map((date) => [date, []]),
  );
  for (const ticket of tickets) {
    if (ticket.status === "voided") continue;
    const amounts = byDate.get(ticket.businessDate);
    if (amounts) amounts.push(ticket.totalCents);
  }
  return dates.map((date) => {
    const amounts = byDate.get(date) ?? [];
    return {
      date,
      totalCents: amounts.length === 0 ? (0 as Cents) : sumCents(amounts),
      ticketCount: amounts.length,
    };
  });
}

export function formatShortDate(value: string): string {
  const parts = parseDate(value);
  return parts ? `${String(parts[2]).padStart(2, "0")}/${String(parts[1]).padStart(2, "0")}` : value;
}

export function formatLongDate(value: string): string {
  const parts = parseDate(value);
  if (!parts) return value;
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12));
  return new Intl.DateTimeFormat("es-MX", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Máximo del rango; cero si no hubo ventas. */
export function maxDailySales(points: readonly DailySalesPoint[]): Cents {
  return points.reduce(
    (max, point) => (point.totalCents > max ? point.totalCents : max),
    0 as Cents,
  );
}
