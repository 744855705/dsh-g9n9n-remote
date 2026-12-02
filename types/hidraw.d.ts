/**
 * The shape of the raw HID reader, as the type checker sees it.
 *
 * The module itself is plain JavaScript because it runs unprocessed under Node,
 * and the type graph here deliberately excludes Node's own types so the client
 * bundle cannot start using them.
 */
declare module '*/hidraw.mjs' {
  /** Bytes per consumer report, report id included. */
  export const REPORT_BYTES: number
  /**
   * Open one remote's key device.
   * @param address - the Bluetooth address of the chosen remote.
   * @param handlers - receives each report.
   * @returns the open session.
   */
  export function openReports(
    address: string,
    handlers: { onReport: (data: Uint8Array) => void },
  ): Promise<{ readonly path: string; close(): void }>
}
