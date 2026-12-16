import type { Grams } from "@/types/sale";

export const MIN_GRAMS = 1;
export const MAX_GRAMS = 20_000;
export const GRAM_STEP = 250;
export const WEIGHT_SHORTCUTS = [500, 1000, 1500, 2000] as const;

/** Acepta gramos enteros; los atajos de ±250 g siguen disponibles en la UI. */
export function assertGrams(value: number): Grams {
  if (!Number.isSafeInteger(value) || value < MIN_GRAMS || value > MAX_GRAMS) {
    throw new Error(`Peso inválido: ${value} gramos`);
  }
  return value as Grams;
}

export function formatGrams(grams: Grams): string {
  const value = assertGrams(grams);
  const digits = String(value).padStart(4, "0");
  return `${digits.slice(0, -3)}.${digits.slice(-3)} kg`;
}

/** Valor editable en kilos, sin el sufijo "kg": 1050 → "1.050". */
export function formatKgInput(grams: Grams): string {
  return formatGrams(grams).replace(/ kg$/, "");
}

/** Convierte "1.050", "1,05" o "2.1" a gramos enteros; null si es inválido. */
export function parseKgInput(value: string): Grams | null {
  const match = /^(\d+)(?:[.,](\d{1,3}))?$/.exec(value.trim());
  if (!match) return null;
  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(3, "0"));
  try {
    return assertGrams(whole * 1000 + fraction);
  } catch {
    return null;
  }
}

export function adjustGrams(grams: Grams, delta: -1 | 1): Grams {
  return assertGrams(grams + delta * GRAM_STEP);
}
