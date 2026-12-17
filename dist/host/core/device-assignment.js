import { normalizeAddress } from "./address.js";
/**
 * Decide whether data from one source belongs to the selected remote.
 * @param selected - the address the session was opened for.
 * @param source - provenance reported by the platform transport.
 * @returns true when the data matches the selected remote or has no source.
 */
export function frameBelongsTo(selected, source) {
    if (source === undefined)
        return true;
    const wanted = normalizeAddress(selected);
    const actual = normalizeAddress(source.address);
    return wanted !== null && actual !== null && wanted === actual;
}
