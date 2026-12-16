import { describe, expect, it } from "vitest";

import {
  adjustGrams,
  assertGrams,
  formatGrams,
  formatKgInput,
  GRAM_STEP,
  MAX_GRAMS,
  MIN_GRAMS,
  parseKgInput,
} from "@/lib/weight";

describe("peso en gramos", () => {
  it("formatea gramos como kilos sin float", () => {
    expect(formatGrams(assertGrams(500))).toBe("0.500 kg");
    expect(formatGrams(assertGrams(1000))).toBe("1.000 kg");
    expect(formatGrams(assertGrams(1050))).toBe("1.050 kg");
    expect(formatGrams(assertGrams(2100))).toBe("2.100 kg");
    expect(formatGrams(assertGrams(20000))).toBe("20.000 kg");
    expect(formatKgInput(assertGrams(1050))).toBe("1.050");
  });

  it("acepta gramos enteros arbitrarios dentro del rango", () => {
    expect(assertGrams(1001)).toBe(1001);
    expect(assertGrams(MIN_GRAMS)).toBe(1);
    expect(assertGrams(MAX_GRAMS)).toBe(20000);
    expect(() => assertGrams(0)).toThrow("Peso inválido");
    expect(() => assertGrams(MAX_GRAMS + 1)).toThrow("Peso inválido");
    expect(() => assertGrams(0.5)).toThrow("Peso inválido");
  });

  it("convierte el texto en kilos a gramos enteros", () => {
    expect(parseKgInput("1.050")).toBe(1050);
    expect(parseKgInput("2,100")).toBe(2100);
    expect(parseKgInput("1.05")).toBe(1050);
    expect(parseKgInput("1")).toBe(1000);
    expect(parseKgInput("0.001")).toBe(1);
    expect(parseKgInput("20.000")).toBe(20000);
    expect(parseKgInput("20.001")).toBeNull();
    expect(parseKgInput("1.0500")).toBeNull();
    expect(parseKgInput("abc")).toBeNull();
    expect(parseKgInput("")).toBeNull();
  });

  it("ajusta en pasos de 250 g", () => {
    expect(adjustGrams(assertGrams(1000), 1)).toBe(1250);
    expect(adjustGrams(assertGrams(1000), -1)).toBe(750);
    expect(adjustGrams(assertGrams(1050), 1)).toBe(1300);
    expect(() => adjustGrams(assertGrams(MIN_GRAMS), -1)).toThrow("Peso inválido");
    expect(GRAM_STEP).toBe(250);
  });
});
