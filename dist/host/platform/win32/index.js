import { probeAccess } from "./access.js";
import { AddressBindings } from "./binding-store.js";
import { discover, resolveAddress } from "./devices.js";
import { readWindowsFirmware } from "./helper-process.js";
import { openKeys } from "./keys.js";
import { openVoice } from "./voice.js";
export async function create(platform) {
    const bindings = new AddressBindings();
    return {
        platform,
        openVoice: (address, handlers) => openVoice(address, handlers, bindings),
        openKeys: (address, handlers) => openKeys(address, handlers, { waitForBinding: address => bindings.wait(address) }),
        access: address => probeAccess(address),
        list: () => discover(),
        choose: chosen => resolveAddress(chosen),
        firmware: address => readWindowsFirmware(address),
    };
}
