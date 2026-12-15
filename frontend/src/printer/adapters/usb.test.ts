import { afterEach, describe, expect, it, vi } from "vitest";

import { UsbPrinterAdapter } from "@/printer/adapters/usb";

const originalUsb = Object.getOwnPropertyDescriptor(navigator, "usb");

afterEach(() => {
  if (originalUsb) Object.defineProperty(navigator, "usb", originalUsb);
  else Reflect.deleteProperty(navigator, "usb");
});

function installUsb(device: unknown) {
  const requestDevice = vi.fn().mockResolvedValue(device);
  Object.defineProperty(navigator, "usb", {
    configurable: true,
    value: { requestDevice, getDevices: vi.fn().mockResolvedValue([device]) },
  });
  return requestDevice;
}

function usbDevice() {
  const chunks: Uint8Array[] = [];
  const configuration = {
    configurationValue: 1,
    interfaces: [
      {
        interfaceNumber: 0,
        alternate: {
          endpoints: [{ endpointNumber: 2, direction: "out", type: "bulk" }],
        },
      },
    ],
  };
  const device = {
    vendorId: 0x1234,
    productId: 0x5678,
    manufacturerName: "Ele-Gate",
    productName: "IM.14",
    serialNumber: "serial-1",
    configuration,
    open: vi.fn(async () => undefined),
    close: vi.fn(async () => undefined),
    selectConfiguration: vi.fn(async () => undefined),
    claimInterface: vi.fn(async () => undefined),
    transferOut: vi.fn(async (_endpoint: number, data: Uint8Array) => {
      chunks.push(new Uint8Array(data));
      return {};
    }),
    addEventListener: vi.fn(),
  };
  return { device, chunks };
}

describe("UsbPrinterAdapter genérico", () => {
  it("acepta impresoras clase 7 o vendor-specific y envía por el endpoint bulk", async () => {
    const { device, chunks } = usbDevice();
    const requestDevice = installUsb(device);
    const adapter = new UsbPrinterAdapter();

    const info = await adapter.connect();

    expect(requestDevice.mock.calls[0]?.[0].filters).toEqual([
      { classCode: 7 },
      { classCode: 0xff },
    ]);
    expect(device.claimInterface).toHaveBeenCalledWith(0);
    expect(info).toMatchObject({
      type: "usb",
      name: "Ele-Gate IM.14",
      serialNumber: "serial-1",
    });

    await adapter.print(new Uint8Array(130));
    expect(chunks.map((chunk) => chunk.length)).toEqual([64, 64, 2]);
    expect(adapter.isConnected()).toBe(true);
  });

  it("trata la cancelación del selector como ausencia de selección", async () => {
    const requestDevice = vi.fn().mockRejectedValue(new DOMException("cancelado", "NotFoundError"));
    Object.defineProperty(navigator, "usb", {
      configurable: true,
      value: { requestDevice },
    });
    const adapter = new UsbPrinterAdapter();

    await expect(adapter.connect()).resolves.toBeNull();
  });
});
