/**
 * Finding this machine's remote.
 *
 * The address is configuration, not discovery: a paired Chromecast remote is
 * already trusted by BlueZ, and pairing from inside a plugin would need a
 * system agent the user has to watch. Set it once, read it here.
 *
 * Normalisation lives in `core/address.ts` so the platform modules and this one
 * cannot drift apart; this file keeps the name the host entry already imports.
 */
export { normalizeAddress } from "./core/address.js";
/** Address of the remote this profile knows, if any. */
export const DEFAULT_ADDRESS = process.env.G9N9N_ADDRESS ?? '30:A1:81:E1:4D:4E';
