import { probeAccess } from "./access.js";
import { discover, firmwareAt, resolveAddress } from "./devices.js";
import { openKeys } from "./keys.js";
import { describe as describeMediaKeys } from "./media-keys.js";
import { openAtvv } from "./voice.js";
import { resolveRemotePeripheral } from "./helper-process.js";
/**
 * Build the backend.
 * @param platform - the platform name, echoed back for diagnostics.
 * @returns the backend the host drives.
 */
export async function create(platform) {
    return {
        platform,
        openVoice: async (address, handlers) => {
            // CoreBluetooth identifies a peripheral by a per-host UUID. Resolve the
            // selected address through the IOHID device before opening the link, and
            // make the helper bind that exact peripheral rather than another candidate.
            const peripheral = await resolveRemotePeripheral(address);
            return openAtvv(address, peripheral, handlers);
        },
        openKeys: (address, handlers) => openKeys(address, handlers),
        access: (address, options) => probeAccess(address, options),
        mediaKeys: { describe: describeMediaKeys },
        // The firmware decides which profile the voice session assumes; the HID node
        // is the only place on this platform that reports it without a connection.
        firmware: (address) => firmwareAt(address),
        // Discovery asks the system, which takes a fraction of a second: it answers
        // through the contract's asynchronous half rather than blocking the host.
        list: () => discover(),
        choose: (chosen) => resolveAddress(chosen),
    };
}
