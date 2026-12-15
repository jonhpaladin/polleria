import { useEffect, useRef } from "react";

import { formatCents } from "@/lib/money";
import { cartTotalCents, type CartAction } from "@/lib/cart";
import type { DailyPrice } from "@/types/dailyPrice";
import type { CartState, LocalTicket } from "@/types/sale";
import { CartLine } from "@/components/pos/CartLine";
import { PaymentSelector } from "@/components/pos/PaymentSelector";
import { PrintTicketButton } from "@/components/printer/PrintTicketButton";

interface CartProps {
  cart: CartState;
  dailyPrices: DailyPrice[];
  canCheckout: boolean;
  saving: boolean;
  error: string | null;
  success: string | null;
  lastTicket?: LocalTicket | null;
  onPrintTicket?: (ticket: LocalTicket) => Promise<void>;
  onSystemPrintTicket?: (ticket: LocalTicket) => Promise<void>;
  onRawBtPrintTicket?: (ticket: LocalTicket) => Promise<void>;
  onAction: (action: CartAction) => void;
  onCheckout: () => void;
  onBackToSale?: () => void;
}

export function Cart({ cart, dailyPrices, canCheckout, saving, error, success, lastTicket, onPrintTicket, onSystemPrintTicket, onRawBtPrintTicket, onAction, onCheckout, onBackToSale }: CartProps) {
  const dailyPriceByProduct = new Map(dailyPrices.map((price) => [price.productId, price]));
  const total = cartTotalCents(cart);
  const errorRef = useRef<HTMLParagraphElement | null>(null);
  const successRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  useEffect(() => {
    if (success) successRef.current?.focus();
  }, [success]);

  return (
    <section aria-labelledby="carrito-title" className="border-t border-stone-300 bg-cream-50 px-4 pb-10 pt-4">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="carrito-title" className="text-xl font-black text-stone-900">Carrito</h2>
          <span className="text-sm font-semibold text-stone-500">{cart.lines.length} línea{cart.lines.length === 1 ? "" : "s"}</span>
        </div>
        {cart.lines.length === 0 ? (
          success ? null : (
            <div className="py-6">
              <p className="text-sm text-stone-600">
                Toca un producto para configurarlo y agregarlo.
              </p>
              {onBackToSale ? (
                <button
                  type="button"
                  onClick={onBackToSale}
                  className="mt-3 min-h-12 rounded-xl border border-stone-300 bg-white px-4 text-sm font-bold text-stone-800 transition-colors hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
                >
                  Ir a vender
                </button>
              ) : null}
            </div>
          )
        ) : (
          <ul>
            {cart.lines.map((line) => (
              <CartLine key={line.lineId} line={line} dailyPrice={dailyPriceByProduct.get(line.productId)} onAction={onAction} />
            ))}
          </ul>
        )}
        <div className="mt-3 border-t border-stone-300 pt-3">
          {cart.lines.length > 0 ? (
            <>
              <PaymentSelector value={cart.paymentMethod} onChange={(paymentMethod) => onAction({ type: "setPayment", paymentMethod })} />
              <div className="mt-4 flex items-center justify-between gap-4">
                <span className="text-lg font-bold text-stone-700">Total</span>
                <span className="text-3xl font-black tabular-nums text-stone-900">{formatCents(total)}</span>
              </div>
            </>
          ) : null}
          <button
            type="button"
            onClick={onCheckout}
            disabled={!canCheckout || saving || cart.lines.length === 0}
            className="mt-3 min-h-14 w-full rounded-2xl bg-brand-600 text-base font-black text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-stone-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2"
          >
            {saving ? "Guardando venta…" : "Confirmar venta"}
          </button>
          {cart.lines.length > 0 && !canCheckout ? (
            <p className="mt-2 text-sm font-semibold text-amber-900" role="status">
              Revisa Precios del día: faltan precios de hoy para cobrar.
            </p>
          ) : null}
        </div>
        {error ? (
          <p
            ref={errorRef}
            tabIndex={-1}
            className="mt-3 text-sm font-semibold text-red-700 focus:outline-none"
            role="alert"
          >
            {error}
          </p>
        ) : null}
        {success ? (
          <div className="mt-3">
            <p ref={successRef} tabIndex={-1} className="text-sm font-semibold text-emerald-700 focus:outline-none" role="status" aria-live="polite">{success}</p>
            {lastTicket && onPrintTicket ? (
              <PrintTicketButton
                ticket={lastTicket}
                label="Imprimir ticket"
                reason="sale"
                onPrint={(ticket) => onPrintTicket(ticket)}
                onSystemPrint={onSystemPrintTicket}
                onRawBtPrint={onRawBtPrintTicket}
                className="mt-3"
              />
            ) : null}
            {onBackToSale ? (
              <button
                type="button"
                onClick={onBackToSale}
                className="mt-3 min-h-12 rounded-xl bg-stone-900 px-4 text-sm font-bold text-white transition-colors hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-700 focus-visible:ring-offset-2"
              >
                Volver a vender
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
