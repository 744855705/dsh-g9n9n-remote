import { probeAccess } from "./access.js";
import { discover, resolveAddress } from "./devices.js";
import { openKeys } from "./keys.js";
import { openAtvv } from "./voice.js";
/**
 * Build the backend.
 * @param platform - the platform name, echoed back for diagnostics.
 * @returns the backend the host drives.
 */
export async function create(platform) {
    return {
        platform,
        openVoice: (address, handlers) => {
            // CoreBluetooth identifies a peripheral by a per-host UUID, so the helper
            // needs the name the system reports as well as the address the profile
            // kept. Both come from discovery, which is the module that reads them.
            const found = discover().find(remote => remote.address === address);
            return openAtvv(address, found?.name ?? '', handlers);
        },
        openKeys: (address, handlers) => openKeys(address, handlers),
        access: address => probeAccess(address),
        list: () => discover(),
        choose: chosen => resolveAddress(chosen),
    };
}
