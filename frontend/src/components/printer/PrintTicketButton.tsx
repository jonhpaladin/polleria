import { useState } from "react";

import type { LocalTicket } from "@/types/sale";

interface PrintTicketButtonProps {
  ticket: LocalTicket;
  label: string;
  reason: "sale" | "reprint";
  onPrint: (ticket: LocalTicket, reason: "sale" | "reprint") => Promise<void>;
  onSystemPrint?: (ticket: LocalTicket) => Promise<void>;
  onRawBtPrint?: (ticket: LocalTicket) => Promise<void>;
  className?: string;
}

/** RawBT es la acción principal; la cola queda como opción USB secundaria. */
export function PrintTicketButton({
  ticket,
  label,
  reason,
  onPrint,
  onSystemPrint,
  onRawBtPrint,
  className = "",
}: PrintTicketButtonProps) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handlePrint() {
    setBusy(true);
    setFeedback(null);
    try {
      await onPrint(ticket, reason);
      setFeedback(
        reason === "reprint"
          ? "Reimpresión en cola."
          : "Ticket guardado para una impresora USB.",
      );
    } catch {
      setFeedback("No se pudo encolar el ticket. Vuelve a intentar.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSystemPrint() {
    if (!onSystemPrint) return;
    setBusy(true);
    setFeedback(null);
    try {
      await onSystemPrint(ticket);
      setFeedback("Vista de impresión del sistema abierta.");
    } catch {
      setFeedback("No se pudo abrir la impresión del sistema.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRawBtPrint() {
    if (!onRawBtPrint) return;
    setBusy(true);
    setFeedback(null);
    try {
      await onRawBtPrint(ticket);
      setFeedback("RawBT abierto. Confirma la impresión en la app.");
    } catch {
      setFeedback("No se pudo abrir RawBT.");
    } finally {
      setBusy(false);
    }
  }

  const rawBtPrimary = Boolean(onRawBtPrint);

  return (
    <div className={className}>
      <div className="flex flex-wrap gap-2">
        {rawBtPrimary ? (
          <button
            type="button"
            onClick={() => void handleRawBtPrint()}
            disabled={busy}
            className="min-h-12 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white disabled:opacity-60"
          >
            {busy ? "Abriendo…" : `${label} (RawBT)`}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handlePrint()}
            disabled={busy}
            className="min-h-12 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white disabled:opacity-60"
          >
            {busy ? "Enviando…" : label}
          </button>
        )}
        {onSystemPrint ? (
          <button
            type="button"
            onClick={() => void handleSystemPrint()}
            disabled={busy}
            className="min-h-12 rounded-xl border border-stone-300 bg-white px-4 text-sm font-bold text-stone-700 disabled:opacity-60"
          >
            Imprimir con el sistema
          </button>
        ) : null}
      </div>
      {rawBtPrimary ? (
        <button
          type="button"
          onClick={() => void handlePrint()}
          disabled={busy}
          className="mt-2 min-h-10 text-xs font-bold text-stone-600 underline disabled:opacity-60"
        >
          Guardar para impresora USB
        </button>
      ) : null}
      {feedback ? (
        <p role="status" aria-live="polite" className="mt-1 text-xs text-stone-600">
          {feedback}
        </p>
      ) : null}
    </div>
  );
}
