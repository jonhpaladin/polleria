import { describe, expect, it } from "vitest";

import {
  formatLongDate,
  formatShortDate,
  listBusinessDates,
  maxDailySales,
  salesByDay,
} from "@/lib/historyChart";
import type { Cents } from "@/types/catalog";

function sale(businessDate: string, totalCents: number, status: "confirmed" | "voided" = "confirmed") {
  return { businessDate, totalCents: totalCents as Cents, status };
}

describe("listBusinessDates", () => {
  it("genera días inclusivos aunque cruce mes o año", () => {
    expect(listBusinessDates("2026-12-30", "2027-01-02")).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
    expect(listBusinessDates("2026-12-20", "2026-12-20")).toEqual(["2026-12-20"]);
  });

  it("rechaza rangos invertidos o fechas inválidas", () => {
    expect(listBusinessDates("2026-12-21", "2026-12-20")).toEqual([]);
    expect(listBusinessDates("2026-02-30", "2026-03-01")).toEqual([]);
    expect(listBusinessDates("", "2026-12-20")).toEqual([]);
  });
});

describe("salesByDay", () => {
  it("suma ventas activas y conserva los días en cero", () => {
    const points = salesByDay(
      [
        sale("2026-12-20", 10000),
        sale("2026-12-22", 15000),
        sale("2026-12-22", 5000),
        sale("2026-12-21", 9999, "voided"),
      ],
      "2026-12-20",
      "2026-12-22",
    );

    expect(points).toEqual([
      { date: "2026-12-20", totalCents: 10000, ticketCount: 1 },
      { date: "2026-12-21", totalCents: 0, ticketCount: 0 },
      { date: "2026-12-22", totalCents: 20000, ticketCount: 2 },
    ]);
  });

  it("ignora ventas fuera del rango", () => {
    expect(salesByDay([sale("2026-12-19", 1000)], "2026-12-20", "2026-12-20")).toEqual([
      { date: "2026-12-20", totalCents: 0, ticketCount: 0 },
    ]);
  });
});

describe("máximo y etiquetas de la gráfica", () => {
  it("obtiene el día con mayor venta", () => {
    const points = salesByDay(
      [sale("2026-12-20", 10000), sale("2026-12-21", 25000)],
      "2026-12-20",
      "2026-12-21",
    );

    expect(maxDailySales(points)).toBe(25000);
    expect(maxDailySales([])).toBe(0);
  });

  it("formatea fechas legibles sin zona horaria del dispositivo", () => {
    expect(formatShortDate("2026-12-20")).toBe("20/12");
    expect(formatLongDate("2026-12-20")).toMatch(/20.*dic.*2026/);
  });
});
