import { afterEach, describe, expect, it, vi } from "vitest";

import { BlePrinterAdapter } from "@/printer/adapters/ble";

const originalBluetooth = Object.getOwnPropertyDescriptor(navigator, "bluetooth");

afterEach(() => {
  if (originalBluetooth) Object.defineProperty(navigator, "bluetooth", originalBluetooth);
  else Reflect.deleteProperty(navigator, "bluetooth");
});

function installBluetooth(device: unknown) {
  const requestDevice = vi.fn().mockResolvedValue(device);
  Object.defineProperty(navigator, "bluetooth", {
    configurable: true,
    value: { requestDevice, getDevices: vi.fn().mockResolvedValue([device]) },
  });
  return requestDevice;
}

function printerDevice(writable = true) {
  const chunks: Uint8Array[] = [];
  const characteristic = {
    uuid: "0000ff02-0000-1000-8000-00805f9b34fb",
    properties: { write: false, writeWithoutResponse: writable },
    writeValueWithoutResponse: vi.fn(async (value: Uint8Array) => {
      chunks.push(new Uint8Array(value));
    }),
  };
  const gattServer = {
    connected: true,
    getPrimaryServices: vi.fn().mockResolvedValue([
      { uuid: "0000ff00-0000-1000-8000-00805f9b34fb", getCharacteristics: vi.fn().mockResolvedValue([characteristic]) },
    ]),
    disconnect: vi.fn(),
  };
  const gatt = {
    connected: true,
    connect: vi.fn().mockResolvedValue(gattServer),
    disconnect: vi.fn(() => {
      gatt.connected = false;
    }),
  };
  const device = {
    id: "im-14-id",
    name: "IM.14",
    gatt,
    addEventListener: vi.fn(),
  };
  return { device, chunks, gattServer };
}

describe("BlePrinterAdapter genérico", () => {
  it("muestra todos los dispositivos BLE y descubre un servicio ff00/ff02", async () => {
    const { device, chunks } = printerDevice();
    const requestDevice = installBluetooth(device);
    const adapter = new BlePrinterAdapter();

    const info = await adapter.connect();

    expect(requestDevice).toHaveBeenCalledWith(
      expect.objectContaining({ acceptAllDevices: true }),
    );
    expect(requestDevice.mock.calls[0]?.[0].optionalServices).toContain(
      "0000ff00-0000-1000-8000-00805f9b34fb",
    );
    expect(info).toMatchObject({ type: "ble", name: "IM.14", id: "im-14-id" });

    await adapter.print(new Uint8Array(45));
    expect(chunks.map((chunk) => chunk.length)).toEqual([20, 20, 5]);
    expect(adapter.isConnected()).toBe(true);
  });

  it("explica cuando el dispositivo no tiene característica BLE de escritura", async () => {
    const { device } = printerDevice(false);
    device.gatt.connect = vi.fn().mockResolvedValue({
      connected: true,
      getPrimaryServices: vi.fn().mockResolvedValue([]),
      disconnect: vi.fn(),
    });
    installBluetooth(device);
    const adapter = new BlePrinterAdapter();

    await expect(adapter.connect()).rejects.toThrow("característica BLE");
  });

  it("trata la cancelación del selector como ausencia de selección", async () => {
    const requestDevice = vi.fn().mockRejectedValue(new DOMException("cancelado", "NotFoundError"));
    Object.defineProperty(navigator, "bluetooth", {
      configurable: true,
      value: { requestDevice },
    });
    const adapter = new BlePrinterAdapter();

    await expect(adapter.connect()).resolves.toBeNull();
  });
});
