/**
 * Windows remote discovery: the helper reports HID interfaces, this file keeps
 * only the model's consumer collections and turns each address into one remote.
 */
import { normalizeAddress } from "../../core/address.js";
import { dedupeByAddress, pickRemote } from "../../core/discovery.js";
import { listWindowsCandidates } from "./helper-process.js";
const FALLBACK_NAME = 'Chromecast Remote';
const CONSUMER_USAGE_PAGE = 0x000c;
const CONSUMER_USAGE = 0x0001;
/**
 * Keep only the remote's consumer-control collections and collapse the several
 * HID interfaces one remote announces into one entry per Bluetooth address.
 * @param candidates - raw HID facts from the helper.
 * @returns one remote per address, in the helper's order.
 */
export function remotesFromCandidates(candidates) {
    const remotes = [];
    for (const candidate of candidates) {
        if (candidate.usagePage !== CONSUMER_USAGE_PAGE || candidate.usage !== CONSUMER_USAGE)
            continue;
        if (candidate.inputLength <= 0)
            continue;
        const address = normalizeAddress(candidate.address);
        if (address === null)
            continue;
        remotes.push({
            address,
            name: candidate.name.trim() === '' ? FALLBACK_NAME : candidate.name,
            path: candidate.path,
        });
    }
    return dedupeByAddress(remotes);
}
/** Every G9N9N the Windows system currently enumerates. */
export async function discover() {
    try {
        return remotesFromCandidates(await listWindowsCandidates());
    }
    catch {
        return [];
    }
}
/**
 * Resolve the remembered selection against what is actually present.
 * @param chosen - last selected address.
 * @returns the address to use, or null when a choice is needed.
 */
export async function resolveAddress(chosen) {
    return pickRemote(chosen, await discover());
}
