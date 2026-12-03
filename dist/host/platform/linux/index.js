import { openAtvv } from "./atvv-bluez.js";
import { openReports } from "./hidraw.js";
import { probeAccess } from "./access.js";
import { discover, resolveAddress } from "./devices.js";
/**
 * Build the backend.
 * @param platform - the platform name, echoed back for diagnostics.
 * @returns the backend the host drives.
 */
export async function create(platform) {
    return {
        platform,
        openVoice: (address, handlers) => openAtvv(address, handlers),
        openKeys: (address, handlers) => openReports(address, handlers),
        access: address => probeAccess(address),
        list: () => discover(),
        choose: chosen => resolveAddress(chosen),
    };
}
