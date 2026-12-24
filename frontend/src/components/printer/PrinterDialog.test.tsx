import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PrinterBadge, PrinterDialog } from "@/components/printer/PrinterDialog";
import type { UsePrinterResult } from "@/hooks/usePrinter";
import type { PrinterState } from "@/types/print";

function state(overrides: Partial<PrinterState> = {}): PrinterState {
  return {
    status: "disconnected",
    connectionType: null,
    deviceName: null,
    supportedBle: false,
    supportedUsb: false,
    rawbtReady: false,
    pending: 0,
    failed: 0,
    uncertain: 0,
    message: null,
    codepage: "auto",
    ...overrides,
  };
}

function printer(overrides: Partial<UsePrinterResult> = {}): UsePrinterResult {
  return {
    state: state(),
    connect: vi.fn(),
    reconnect: vi.fn().mockResolvedValue(false),
    disconnect: vi.fn(),
    printTicket: vi.fn(),
    printTest: vi.fn(),
    printWithSystem: vi.fn(),
    printTicketWithSystem: vi.fn(),
    printTicketWithRawBt: vi.fn(),
    printDailyCloseWithRawBt: vi.fn(),
    printTestWithRawBt: vi.fn(),
    retryFailed: vi.fn(),
    retryUncertain: vi.fn(),
    discard: vi.fn(),
    discardPending: vi.fn().mockResolvedValue(0),
    listAttentionJobs: vi.fn().mockResolvedValue([]),
    setCodepage: vi.fn(),
    ...overrides,
  };
}

describe("PrinterDialog", () => {
  it("prioriza RawBT y no ofrece conexión BLE", async () => {
    const listAttentionJobs = vi.fn().mockResolvedValue([]);
    render(
      <PrinterDialog
        printer={printer({ listAttentionJobs })}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Probar RawBT (SPP)" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Conectar Bluetooth/i })).not.toBeInTheDocument();
    await waitFor(() => expect(listAttentionJobs).toHaveBeenCalled());
  });

  it("muestra el conteo de pendientes en el badge y abre el diálogo", async () => {
    const listAttentionJobs = vi.fn().mockResolvedValue([]);
    render(
      <PrinterBadge
        printer={printer({
          state: state({ pending: 2, failed: 1 }),
          listAttentionJobs,
        })}
      />,
    );

    const badge = screen.getByRole("button", { name: /Impresora: Sin impresora, 3 pendientes/ });
    expect(badge).toHaveTextContent("3");

    fireEvent.click(badge);

    expect(screen.getByRole("dialog", { name: "Impresora" })).toBeInTheDocument();
    await waitFor(() => expect(listAttentionJobs).toHaveBeenCalled());
  });

  it("permite limpiar los tickets pendientes viejos sin tocar las ventas", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    const discardPending = vi.fn().mockResolvedValue(2);
    render(
      <PrinterDialog
        printer={printer({
          state: state({ pending: 2 }),
          discardPending,
        })}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Limpiar pendientes (2)" }));

    await waitFor(() => expect(discardPending).toHaveBeenCalledTimes(1));
    confirmSpy.mockRestore();
  });
});
