import { useMemo } from "react";

import { formatCents } from "@/lib/money";
import {
  formatLongDate,
  formatShortDate,
  maxDailySales,
  salesByDay,
} from "@/lib/historyChart";
import type { HistoryTicket } from "@/types/sale";

interface SalesByDayChartProps {
  from: string;
  to: string;
  tickets: readonly HistoryTicket[];
  loading?: boolean;
}

/** Gráfica de barras nativa (sin dependencias) con ventas activas por día del rango. */
export function SalesByDayChart({
  from,
  to,
  tickets,
  loading = false,
}: SalesByDayChartProps) {
  const points = useMemo(() => salesByDay(tickets, from, to), [tickets, from, to]);
  if (points.length === 0) return null;

  const max = maxDailySales(points);
  const maxPoint = points.find((point) => point.totalCents === max);
  const daysWithSales = points.filter((point) => point.ticketCount > 0).length;

  return (
    <section
      aria-labelledby="sales-chart-title"
      aria-busy={loading || undefined}
      data-testid="sales-by-day-chart"
      className="rounded-2xl border border-stone-200 bg-white p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id="sales-chart-title" className="text-sm font-bold text-stone-900">
            Ventas por día
          </h3>
          <p className="mt-0.5 text-xs text-stone-500">
            {formatLongDate(from)} – {formatLongDate(to)}
          </p>
        </div>
        {loading ? (
          <span className="text-xs font-semibold text-stone-500">Actualizando…</span>
        ) : null}
      </div>

      {max === 0 ? (
        <p className="mt-3 text-sm text-stone-600">Sin ventas en el rango seleccionado.</p>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
            <span>
              Máximo: <strong className="text-stone-900">{formatCents(max)}</strong>
              {maxPoint ? ` · ${formatLongDate(maxPoint.date)}` : ""}
            </span>
            <span>
              Días con ventas:{" "}
              <strong className="text-stone-900">
                {daysWithSales} de {points.length}
              </strong>
            </span>
          </div>

          <div className="mt-3 overflow-x-auto pb-1">
            <div
              role="list"
              aria-label={`Ventas por día del ${from} al ${to}`}
              className="flex min-w-full items-end gap-1.5"
            >
              {points.map((point) => {
                const height =
                  point.totalCents > 0 ? Math.max(4, Math.round((point.totalCents / max) * 100)) : 0;
                const label = `${formatLongDate(point.date)}: ${formatCents(
                  point.totalCents,
                )} en ${point.ticketCount} ${point.ticketCount === 1 ? "venta" : "ventas"}`;
                return (
                  <div
                    key={point.date}
                    role="listitem"
                    aria-label={label}
                    title={label}
                    className="flex min-w-9 flex-1 flex-col items-center gap-1"
                  >
                    <div className="flex h-36 w-full items-end justify-center">
                      <div
                        className={`w-full max-w-7 rounded-t-md ${
                          point.totalCents > 0 ? "bg-brand-600" : "bg-stone-200"
                        }`}
                        style={{
                          height: point.totalCents > 0 ? `${height}%` : "2px",
                        }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold tabular-nums text-stone-500">
                      {formatShortDate(point.date)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
