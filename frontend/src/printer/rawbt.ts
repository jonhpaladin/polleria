import { buildDiagnosticTicket, buildTicket } from "@/printer/encoder";
import type { PrinterCodepage, PrintTicket } from "@/types/print";

export const RAWBT_STORE_URL =
  "https://play.google.com/store/apps/details?id=ru.a402d.rawbtprinter";

/** Base64 por partes para no reventar el call stack con tickets largos. */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunk) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunk));
  }
  return btoa(binary);
}

export function buildRawBtUrl(bytes: Uint8Array): string {
  return `rawbt:base64,${bytesToBase64(bytes)}`;
}

/** Abre RawBT con ESC/POS crudo; RawBT se encarga del Bluetooth clásico (SPP). */
export function openRawBt(
  ticket: PrintTicket,
  codepage: PrinterCodepage = "auto",
): void {
  const bytes = buildTicket(ticket, { codepage });
  window.location.href = buildRawBtUrl(bytes);
}

export function openRawBtDiagnostic(codepage: PrinterCodepage = "auto"): void {
  openRawBt(buildDiagnosticTicket(), codepage);
}
