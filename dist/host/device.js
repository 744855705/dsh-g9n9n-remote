/**
 * Finding this machine's remote.
 *
 * There is no default remote. A profile that has never chosen one has none, and
 * the answer to "which remote" then comes from discovery alone: one connected
 * remote is adopted, several are a question for the settings page, none means
 * none. A built-in address would answer that question with a unit this machine
 * may never have seen, and would keep answering it after that unit was replaced.
 *
 * Normalisation lives in `core/address.ts` so the platform modules and this one
 * cannot drift apart; this file keeps the name the host entry already imports.
 */
export { normalizeAddress } from "./core/address.js";
