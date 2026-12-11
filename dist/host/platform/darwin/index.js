import { probeAccess } from "./access.js";
import { discover, firmwareAt, resolveAddress } from "./devices.js";
import { openKeys } from "./keys.js";
import { describe as describeMediaKeys } from "./media-keys.js";
import { openAtvv } from "./voice.js";
/**
 * Build the backend.
 * @param platform - the platform name, echoed back for diagnostics.
 * @returns the backend the host drives.
 */
export async function create(platform) {
    return {
        platform,
        openVoice: async (address, handlers) => {
            // CoreBluetooth identifies a peripheral by a per-host UUID, so the helper
            // needs the name the system reports as well as the address the profile
            // kept. Both come from discovery, which is the module that reads them.
            const found = (await discover()).find(remote => remote.address === address);
            return openAtvv(address, found?.name ?? '', handlers);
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
