/**
 * Finding this machine's remote.
 *
 * The address is configuration, not discovery: a paired Chromecast remote is
 * already trusted by BlueZ, and pairing from inside a plugin would need a
 * system agent the user has to watch. Set it once, read it here.
 */

/** Address of the remote this profile knows, if any. */
export const DEFAULT_ADDRESS = process.env.G9N9N_ADDRESS ?? '30:A1:81:E1:4D:4E'

/**
 * Normalise a Bluetooth address.
 * @param raw - address in any case or separator style.
 * @returns the canonical upper-case colon form, or null when unusable.
 */
export function normalizeAddress(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null
  const hex = raw.replace(/[^0-9a-fA-F]/gu, '').toUpperCase()
  if (hex.length !== 12) return null
  return hex.match(/.{2}/gu)?.join(':') ?? null
}
