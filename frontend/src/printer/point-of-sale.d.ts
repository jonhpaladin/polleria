interface Navigator {
  /** Web Bluetooth no está en lib.dom; la detección real se hace en runtime. */
  bluetooth?: unknown;
  /** WebUSB no está en lib.dom; la detección real se hace en runtime. */
  usb?: unknown;
}
