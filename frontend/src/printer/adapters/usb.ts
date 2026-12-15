import type { PrinterAdapter } from "@/printer/adapters/types";
import type { PrinterDeviceInfo, SavedPrinterDevice } from "@/types/print";

const CHUNK_SIZE = 64;
const CHUNK_DELAY_MS = 4;

interface UsbEndpoint {
  endpointNumber: number;
  direction: "in" | "out";
  type: "bulk" | "interrupt" | "isochronous";
}

interface UsbInterface {
  interfaceNumber: number;
  alternate: { endpoints: UsbEndpoint[] };
}

interface UsbConfiguration {
  configurationValue: number;
  interfaces: UsbInterface[];
}

interface UsbDevice {
  vendorId: number;
  productId: number;
  manufacturerName?: string;
  productName?: string;
  serialNumber?: string | null;
  configuration?: UsbConfiguration | null;
  open(): Promise<void>;
  close(): Promise<void>;
  selectConfiguration(value: number): Promise<void>;
  claimInterface(interfaceNumber: number): Promise<void>;
  transferOut(endpointNumber: number, data: BufferSource): Promise<unknown>;
  addEventListener(type: "disconnect", listener: (event: { device: UsbDevice }) => void): void;
}

interface UsbApi {
  requestDevice(options: {
    filters: Array<{ classCode?: number; vendorId?: number; productId?: number }>;
  }): Promise<UsbDevice>;
  getDevices?(): Promise<UsbDevice[]>;
}

function getUsb(): UsbApi | null {
  if (typeof navigator === "undefined") return null;
  return (navigator as Navigator & { usb?: UsbApi }).usb ?? null;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isUserCancelled(error: unknown): boolean {
  return error instanceof DOMException && error.name === "NotFoundError";
}

async function openPrinter(device: UsbDevice): Promise<{
  device: UsbDevice;
  endpoint: UsbEndpoint;
}> {
  await device.open();
  try {
    if (!device.configuration) await device.selectConfiguration(1);
    const interfaces = device.configuration?.interfaces ?? [];
    let lastError: unknown = null;

    for (const candidate of interfaces) {
      const endpoint = candidate.alternate.endpoints.find(
        (item) => item.direction === "out" && item.type === "bulk",
      ) ?? candidate.alternate.endpoints.find((item) => item.direction === "out");
      if (!endpoint) continue;
      try {
        await device.claimInterface(candidate.interfaceNumber);
        return { device, endpoint };
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError ?? new Error("La impresora USB no expone una interfaz de salida.");
  } catch (error) {
    await device.close().catch(() => undefined);
    throw error;
  }
}

/**
 * WebUSB genérico para impresoras de 58 mm. Acepta impresoras clase 7
 * (printer) o vendor-specific (0xff), sin depender de una lista fija de marcas.
 */
export class UsbPrinterAdapter implements PrinterAdapter {
  readonly type = "usb" as const;
  private device: UsbDevice | null = null;
  private endpoint: UsbEndpoint | null = null;
  private readonly disconnectListeners = new Set<() => void>();

  async connect(): Promise<PrinterDeviceInfo | null> {
    const usb = getUsb();
    if (!usb) throw new Error("Este navegador no soporta WebUSB.");

    try {
      const selected = await usb.requestDevice({
        filters: [{ classCode: 7 }, { classCode: 0xff }],
      });
      if (!selected) return null;
      return await this.activate(selected);
    } catch (error) {
      if (isUserCancelled(error)) return null;
      if (error instanceof DOMException && error.name === "SecurityError") {
        throw new Error("Permiso USB denegado. Conecta el cable OTG e intenta de nuevo.");
      }
      throw error;
    }
  }

  async reconnect(saved: SavedPrinterDevice): Promise<PrinterDeviceInfo | null> {
    const usb = getUsb();
    if (!usb?.getDevices) return null;
    const devices = await usb.getDevices();
    const device =
      devices.find((candidate) => saved.serialNumber && candidate.serialNumber === saved.serialNumber) ??
      devices.find(
        (candidate) =>
          candidate.vendorId === saved.vendorId && candidate.productId === saved.productId,
      );
    if (!device) return null;
    return this.activate(device);
  }

  private async activate(device: UsbDevice): Promise<PrinterDeviceInfo> {
    const opened = await openPrinter(device);
    this.device = opened.device;
    this.endpoint = opened.endpoint;
    device.addEventListener("disconnect", (event) => {
      if (event.device !== this.device) return;
      this.device = null;
      this.endpoint = null;
      for (const listener of this.disconnectListeners) listener();
    });

    return {
      type: "usb",
      name:
        [device.manufacturerName, device.productName].filter(Boolean).join(" ") ||
        "Impresora USB",
      serialNumber: device.serialNumber ?? null,
      vendorId: device.vendorId,
      productId: device.productId,
      language: "esc-pos",
      codepageMapping: "epson",
      columns: 32,
    };
  }

  async print(bytes: Uint8Array): Promise<void> {
    const device = this.device;
    const endpoint = this.endpoint;
    if (!device || !endpoint) throw new Error("La impresora USB no está conectada.");

    for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
      await device.transferOut(
        endpoint.endpointNumber,
        new Uint8Array(bytes.slice(offset, offset + CHUNK_SIZE)),
      );
      if (offset + CHUNK_SIZE < bytes.length) await delay(CHUNK_DELAY_MS);
    }
  }

  async disconnect(): Promise<void> {
    const device = this.device;
    this.device = null;
    this.endpoint = null;
    await device?.close().catch(() => undefined);
  }

  isConnected(): boolean {
    return this.device !== null && this.endpoint !== null;
  }

  onDisconnect(listener: () => void): () => void {
    this.disconnectListeners.add(listener);
    return () => this.disconnectListeners.delete(listener);
  }
}
