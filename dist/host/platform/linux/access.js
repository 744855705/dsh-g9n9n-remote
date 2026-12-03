/**
 * Whether this account can read the remote's raw HID reports.
 *
 * Linux delivers them as a character device under /dev, owned by root and
 * readable only through a udev grant. The question therefore has one honest
 * answer: is the device present, and can this account open it?
 *
 * The device is looked up by its own identity rather than by a name a rule
 * chose, because a symlink is not a contract — another rule can claim the same
 * name, and one here did: `g9n9n` ended up pointing at the empty evdev node
 * rather than the report device, so the plugin read bytes it could not decode.
 * Identity comes from the firmware and cannot be taken by someone else.
 */
import { needs, READY } from "../backend.js";
import { discover, resolveAddress } from "./devices.js";
/**
 * The rule that grants access.
 *
 * Matched on the remote's own vendor and product ids so it cannot widen access
 * to anything else, and tagged for the login session so the account needs no
 * group membership. No `SYMLINK`: the plugin finds the device by identity, so a
 * name here would add a second thing that can go wrong without adding anything.
 */
export const KEYS_RULE = [
    'SUBSYSTEM=="hidraw", ATTRS{id/vendor}=="18d1", ATTRS{id/product}=="9450",',
    '  TAG+="uaccess"',
].join('\n');
/** The exact shell lines the settings page offers to copy. */
export const KEYS_COMMAND = [
    'sudo tee /etc/udev/rules.d/70-g9n9n-remote.rules >/dev/null <<\'RULE\'',
    KEYS_RULE,
    'RULE',
    'sudo udevadm control --reload-rules',
    'sudo udevadm trigger --subsystem-match=hidraw',
].join('\n');
/**
 * Ask about one remote, or about the situation when none is chosen yet.
 *
 * Presence, choice and permission have three different remedies, so they are
 * reported apart: no remote means pairing, several remotes means choosing, and
 * an unreadable one means the udev rule.
 * @param address - the chosen remote, when the page has one.
 * @returns the access state for this platform.
 */
export async function probeAccess(address) {
    const remotes = discover();
    if (remotes.length === 0) {
        return needs('the remote is not connected', [
            { label: 'Pair and connect the remote in the system Bluetooth settings, then press “Check again”.' },
        ]);
    }
    const chosen = resolveAddress(address);
    if (chosen === null) {
        return needs('more than one remote is connected', [
            { label: 'Choose which one to use in the remote selector above.' },
        ]);
    }
    const device = remotes.find(item => item.address === chosen);
    const path = device?.path ?? '';
    const { access, constants } = await import('node:fs/promises');
    try {
        await access(path, constants.R_OK);
        return READY;
    }
    catch {
        return needs(`${path} is present but this account cannot read it`, [
            { label: 'Run this once, then press “Check again”.', command: KEYS_COMMAND },
        ]);
    }
}
