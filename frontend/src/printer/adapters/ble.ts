import type { PrinterAdapter } from "@/printer/adapters/types";
import type { PrinterDeviceInfo, SavedPrinterDevice } from "@/types/print";

/** Servicios BLE comunes en impresoras térmicas de 58 mm. */
const OPTIONAL_SERVICES = [
  "0000ff00-0000-1000-8000-00805f9b34fb",
  "0000fff0-0000-1000-8000-00805f9b34fb",
  "0000ffe0-0000-1000-8000-00805f9b34fb",
  "0000ffe5-0000-1000-8000-00805f9b34fb",
  "0000ff01-0000-1000-8000-00805f9b34fb",
  "0000ffd0-0000-1000-8000-00805f9b34fb",
  "0000ffb0-0000-1000-8000-00805f9b34fb",
  "000018f0-0000-1000-8000-00805f9b34fb",
  "0000ae30-0000-1000-8000-00805f9b34fb",
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455",
];

const PREFERRED_CHARACTERISTICS = [
  "00002af1-0000-1000-8000-00805f9b34fb",
  "0000ff02-0000-1000-8000-00805f9b34fb",
  "0000fff2-0000-1000-8000-00805f9b34fb",
  "0000ae01-0000-1000-8000-00805f9b34fb",
  "0000ffe1-0000-1000-8000-00805f9b34fb",
  "49535343-8841-43f4-a8d4-ecbe34729bb3",
];

const CHUNK_SIZE = 20;
const CHUNK_DELAY_MS = 12;

interface BleCharacteristic {
  uuid: string;
  properties?: { write?: boolean; writeWithoutResponse?: boolean };
  writeValueWithResponse?: (value: BufferSource) => Promise<void>;
  writeValueWithoutResponse?: (value: BufferSource) => Promise<void>;
  writeValue?: (value: BufferSource) => Promise<void>;
}

interface BleService {
  uuid: string;
  getCharacteristics(): Promise<BleCharacteristic[]>;
}

interface BleGattServer {
  connected: boolean;
  getPrimaryServices(): Promise<BleService[]>;
  disconnect(): void;
}

interface BleGatt {
  connected: boolean;
  connect(): Promise<BleGattServer>;
  disconnect(): void;
}

interface BleDevice {
  id: string;
  name?: string;
  gatt?: BleGatt;
  addEventListener(type: "gattserverdisconnected", listener: () => void): void;
}

interface BluetoothApi {
  requestDevice(options: {
    acceptAllDevices?: boolean;
    optionalServices?: string[];
  }): Promise<BleDevice>;
  getDevices?(): Promise<BleDevice[]>;
}

function getBluetooth(): BluetoothApi | null {
  if (typeof navigator === "undefined") return null;
  return (navigator as Navigator & { bluetooth?: BluetoothApi }).bluetooth ?? null;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isWritable(characteristic: BleCharacteristic): boolean {
  return Boolean(
    characteristic.properties?.write ||
      characteristic.properties?.writeWithoutResponse ||
      characteristic.writeValue ||
      characteristic.writeValueWithResponse ||
      characteristic.writeValueWithoutResponse,
  );
}

function isPreferredCharacteristic(uuid: string): boolean {
  return PREFERRED_CHARACTERISTICS.includes(uuid.toLowerCase());
}

function isUserCancelled(error: unknown): boolean {
  return error instanceof DOMException && error.name === "NotFoundError";
}

async function findWritableCharacteristic(
  server: BleGattServer,
): Promise<{ service: BleService; characteristic: BleCharacteristic } | null> {
  const services = await server.getPrimaryServices().catch(() => []);
  let fallback: { service: BleService; characteristic: BleCharacteristic } | null = null;

  for (const service of services) {
    const characteristics = await service.getCharacteristics().catch(() => []);
    for (const characteristic of characteristics) {
      if (!isWritable(characteristic)) continue;
      const candidate = { service, characteristic };
      if (isPreferredCharacteristic(characteristic.uuid)) return candidate;
      fallback ??= candidate;
    }
  }
  return fallback;
}

async function writeChunk(
  characteristic: BleCharacteristic,
  chunk: Uint8Array,
): Promise<void> {
  const value = new Uint8Array(chunk);
  const withResponse = characteristic.writeValueWithResponse
    ? () => characteristic.writeValueWithResponse!(value)
    : null;
  const withoutResponse = characteristic.writeValueWithoutResponse
    ? () => characteristic.writeValueWithoutResponse!(value)
    : null;
  const legacy = characteristic.writeValue ? () => characteristic.writeValue!(value) : null;

  // Primero sin respuesta si está disponible; si falla, probamos con respuesta.
  const ordered = (
    characteristic.properties?.writeWithoutResponse
      ? [withoutResponse, withResponse, legacy]
      : [withResponse, withoutResponse, legacy]
  ).filter((attempt): attempt is () => Promise<void> => attempt !== null);
  if (ordered.length === 0) throw new Error("La impresora no acepta escritura BLE.");

  let lastError: unknown = null;
  for (const attempt of ordered) {
    try {
      await attempt();
      return;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError ?? new Error("No se pudo escribir en la impresora BLE.");
}

/**
 * Web Bluetooth genérico: muestra todos los dispositivos BLE y busca una
 * característica escribible. La librería original filtraba por nombre/servicio
 * fijo y dejaba fuera impresoras como la Ele-Gate IM.14.
 */
export class BlePrinterAdapter implements PrinterAdapter {
  readonly type = "ble" as const;
  private device: BleDevice | null = null;
  private characteristic: BleCharacteristic | null = null;
  private connected = false;
  private readonly disconnectListeners = new Set<() => void>();

  async connect(): Promise<PrinterDeviceInfo | null> {
    const bluetooth = getBluetooth();
    if (!bluetooth) throw new Error("Este navegador no soporta Web Bluetooth.");

    try {
      const selected = await bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: OPTIONAL_SERVICES,
      });
      if (!selected) return null;
      return await this.openDevice(selected);
    } catch (error) {
      if (isUserCancelled(error)) return null;
      if (error instanceof DOMException && error.name === "SecurityError") {
        throw new Error("Permiso de Bluetooth denegado. Actívalo para este sitio e intenta de nuevo.");
      }
      throw error;
    }
  }

  async reconnect(saved: SavedPrinterDevice): Promise<PrinterDeviceInfo | null> {
    if (!saved.id) return null;
    const bluetooth = getBluetooth();
    if (!bluetooth?.getDevices) return null;
    const devices = await bluetooth.getDevices();
    const device = devices.find((candidate) => candidate.id === saved.id);
    if (!device) return null;
    return this.openDevice(device);
  }

  private async openDevice(device: BleDevice): Promise<PrinterDeviceInfo> {
    const gatt = device.gatt;
    if (!gatt) throw new Error("La impresora no expone GATT por Bluetooth.");

    const server = await gatt.connect();
    const found = await findWritableCharacteristic(server);
    if (!found) {
      gatt.disconnect();
      throw new Error(
        "La impresora no expone una característica BLE de escritura. Puede ser Bluetooth clásico (SPP) o usar un servicio no soportado.",
      );
    }

    this.device = device;
    this.characteristic = found.characteristic;
    this.connected = true;
    device.addEventListener("gattserverdisconnected", () => {
      this.connected = false;
      this.characteristic = null;
      for (const listener of this.disconnectListeners) listener();
    });

    return {
      type: "ble",
      name: device.name || "Impresora Bluetooth",
      id: device.id,
      language: "esc-pos",
      codepageMapping: "epson",
      columns: 32,
    };
  }

  async print(bytes: Uint8Array): Promise<void> {
    const characteristic = this.characteristic;
    if (!characteristic || !this.connected) {
      throw new Error("La impresora Bluetooth no está conectada.");
    }

    for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
      await writeChunk(characteristic, bytes.slice(offset, offset + CHUNK_SIZE));
      if (offset + CHUNK_SIZE < bytes.length) await delay(CHUNK_DELAY_MS);
    }
  }

  async disconnect(): Promise<void> {
    try {
      this.device?.gatt?.disconnect();
    } finally {
      this.connected = false;
      this.device = null;
      this.characteristic = null;
    }
  }

  isConnected(): boolean {
    return this.connected && Boolean(this.device?.gatt?.connected);
  }

  onDisconnect(listener: () => void): () => void {
    this.disconnectListeners.add(listener);
    return () => this.disconnectListeners.delete(listener);
  }
}
