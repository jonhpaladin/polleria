import type { Cents, Unit } from "@/types/catalog";
import type { DailyPriceSource } from "@/types/dailyPrice";

export type Grams = number & { readonly __brand: "Grams" };
export type PaymentMethod = "cash" | "card" | "transfer";
export type PriceSource = DailyPriceSource | "manual";
export type OutboxStatus = "pending" | "failed";

export interface CartLine {
  lineId: string;
  productId: string;
  sku: string;
  name: string;
  categoryName: string;
  unit: Unit;
  quantity: number;
  grams: Grams | null;
  priceSource: PriceSource;
  catalogUnitPriceCents: Cents;
  unitPriceCents: Cents;
  lineTotalCents: Cents;
}

export interface CartState {
  lines: CartLine[];
  paymentMethod: PaymentMethod;
}

export interface LocalTicket {
  schemaVersion: 1;
  clientOrderUuid: string;
  localFolio: number;
  soldAtUtc: string;
  businessDate: string;
  paymentMethod: PaymentMethod;
  lines: CartLine[];
  totalCents: Cents;
  status: "confirmed" | "voided";
  catalogUpdatedAt: string;
  /** Sucursal de origen inmutable (spec 026); ausente en tickets anteriores. */
  branchId?: string;
  /** Campos opcionales: los tickets anteriores a 012 no los tienen. */
  voidedAtUtc?: string | null;
  voidReason?: string | null;
  voidPending?: boolean;
  voidLastError?: string | null;
}

export interface TicketWireLine {
  line_id: string;
  product_id: string;
  sku: string;
  name: string;
  category_name: string;
  unit: Unit;
  quantity: number;
  grams: number | null;
  price_source: PriceSource;
  catalog_unit_price: string;
  unit_price: string;
  line_total: string;
}

export interface TicketWire {
  schema_version: 1;
  client_order_uuid: string;
  sold_at_utc: string;
  business_date: string;
  payment_method: PaymentMethod;
  lines: TicketWireLine[];
  total: string;
  catalog_updated_at: string;
}

export interface RemoteSaleLine {
  line_id: string;
  product_id: string;
  sku: string;
  name: string;
  category_name: string;
  unit: Unit;
  quantity: number;
  grams: number | null;
  price_source: PriceSource;
  catalog_unit_price: string;
  unit_price: string;
  line_total: string;
}

export interface RemoteSale {
  client_order_uuid: string;
  branch_id?: string;
  sold_at_utc: string;
  business_date: string;
  payment_method: PaymentMethod;
  total: string;
  status: "confirmed" | "voided";
  voided_at_utc: string | null;
  void_reason: string | null;
  received_at: string;
  lines: RemoteSaleLine[];
}

export interface RemoteSalesPayload {
  sales: RemoteSale[];
}

/** Venta mostrada en el historial: local de este dispositivo o sincronizada en la nube. */
export interface HistoryTicket {
  clientOrderUuid: string;
  /** `null` en ventas de otro dispositivo: el backend no guarda el folio local. */
  localFolio: number | null;
  soldAtUtc: string;
  businessDate: string;
  paymentMethod: PaymentMethod;
  lines: CartLine[];
  totalCents: Cents;
  status: "confirmed" | "voided";
  catalogUpdatedAt?: string;
  voidedAtUtc?: string | null;
  voidReason?: string | null;
  voidPending?: boolean;
  voidLastError?: string | null;
  branchId?: string;
  source: "local" | "remote";
}

export interface OutboxRecord {
  clientOrderUuid: string;
  /** Sucursal de origen inmutable (spec 026); ausente en pendientes anteriores. */
  branchId?: string;
  schemaVersion: 1;
  status: OutboxStatus;
  enqueuedAt: string;
  /** Intentos de envío; los registros de 002 se leen como 0. */
  attempts: number;
  /** Instante UTC del próximo intento; `null` cuando toca ya. */
  nextAttemptAt: string | null;
  lastError: string | null;
  payload: TicketWire;
}
