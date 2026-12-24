import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SalesByDayChart } from "@/components/pos/SalesByDayChart";
import type { Cents } from "@/types/catalog";
import type { HistoryTicket } from "@/types/sale";

function ticket(date: string, totalCents: number, status: "confirmed" | "voided" = "confirmed") {
  return {
    clientOrderUuid: `uuid-${date}-${totalCents}`,
    localFolio: null,
    soldAtUtc: `${date}T18:00:00Z`,
    businessDate: date,
    paymentMethod: "cash",
    lines: [],
    totalCents: totalCents as Cents,
    status,
    source: "remote",
  } satisfies HistoryTicket;
}

describe("SalesByDayChart", () => {
  it("dibuja una barra por día del rango y resume el máximo", () => {
    render(
      <SalesByDayChart
        from="2026-12-20"
        to="2026-12-22"
        tickets={[
          ticket("2026-12-20", 10000),
          ticket("2026-12-21", 25000),
          ticket("2026-12-22", 15000),
          ticket("2026-12-22", 5000),
          ticket("2026-12-21", 9999, "voided"),
        ]}
      />,
    );

    expect(screen.getByRole("heading", { name: "Ventas por día" })).toBeInTheDocument();
    expect(screen.getByText(/Máximo:/)).toHaveTextContent("$250.00");
    expect(screen.getByText(/Días con ventas:/)).toHaveTextContent("3 de 3");

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[1]).toHaveAccessibleName(/\$250\.00 en 1 venta/);
    expect(items[2]).toHaveAccessibleName(/\$200\.00 en 2 ventas/);
    expect(screen.getAllByText("20/12").length).toBeGreaterThan(0);
  });

  it("muestra un aviso cuando no hay ventas en el rango", () => {
    render(
      <SalesByDayChart
        from="2026-12-20"
        to="2026-12-21"
        tickets={[]}
      />,
    );

    expect(screen.getByText("Sin ventas en el rango seleccionado.")).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  });

  it("no dibuja nada si el rango es inválido", () => {
    const { container } = render(
      <SalesByDayChart from="2026-12-21" to="2026-12-20" tickets={[]} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
