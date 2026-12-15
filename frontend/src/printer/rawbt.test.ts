import { describe, expect, it } from "vitest";

import { buildRawBtUrl, bytesToBase64 } from "@/printer/rawbt";

describe("RawBT", () => {
  it("codifica ESC/POS en base64", () => {
    expect(bytesToBase64(new Uint8Array([0x1b, 0x40]))).toBe("G0A=");
  });

  it("genera el enlace rawbt:base64 con los bytes crudos", () => {
    const url = buildRawBtUrl(new Uint8Array([0x1b, 0x40]));

    expect(url).toBe("rawbt:base64,G0A=");
  });

  it("soporta tickets de varios kilobytes sin desbordar la pila", () => {
    const bytes = new Uint8Array(20_000).fill(0x41);

    expect(bytesToBase64(bytes).length).toBeGreaterThan(20_000);
  });
});
