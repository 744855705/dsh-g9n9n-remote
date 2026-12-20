import { createEndSignal } from "../../core/link/end-signal.js";
import { createFrameDedupe } from "../../core/link/frame-dedupe.js";
import { normalizeAddress } from "../../core/address.js";
import { startHelper } from "./helper-process.js";
/**
 * Open the remote's ATVV endpoints.
 * @param address - the Bluetooth address the profile chose.
 * @param peripheralId - the CoreBluetooth UUID resolved from that address.
 * @param handlers - receives every notification, audio and control alike, and a
 *   note when the link ends on its own.
 * @returns the open session.
 * @throws when the helper is missing, the remote is not connected, or it refuses.
 */
export async function openAtvv(address, peripheralId, handlers) {
    let live = true;
    const signal = createEndSignal();
    const wantedAddress = normalizeAddress(address) ?? address.trim().toUpperCase();
    const wantedPeripheral = peripheralId.trim().toUpperCase();
    if (wantedPeripheral === '') {
        throw new Error(`cannot open the remote ${address}: no CoreBluetooth peripheral identity`);
    }
    let boundPeripheral = null;
    let sourceProblem = null;
    // A notification the stack delivered twice is dropped per handle here, where
    // the rule is testable, rather than inside the helper.
    const dedupe = createFrameDedupe();
    const helper = await startHelper('voice', [address, wantedPeripheral], message => {
        if (message.event === 'bound') {
            const reportedAddress = typeof message.address === 'string'
                ? (normalizeAddress(message.address) ?? message.address.trim().toUpperCase())
                : '';
            const reportedPeripheral = typeof message.peripheral === 'string' ? message.peripheral.trim().toUpperCase() : '';
            if (reportedAddress === wantedAddress && reportedPeripheral === wantedPeripheral) {
                boundPeripheral = reportedPeripheral;
            }
            else {
                sourceProblem =
                    `the macOS helper bound another remote (${reportedAddress || 'unknown address'} / ` +
                        `${reportedPeripheral || 'unknown peripheral'}) instead of ${address} (${wantedPeripheral})`;
            }
            return;
        }
        if (message.event !== 'frame' || typeof message.data !== 'string')
            return;
        const reportedAddress = typeof message.address === 'string'
            ? (normalizeAddress(message.address) ?? message.address.trim().toUpperCase())
            : '';
        const reportedPeripheral = typeof message.peripheral === 'string' ? message.peripheral.trim().toUpperCase() : '';
        if (reportedAddress !== wantedAddress || reportedPeripheral !== wantedPeripheral)
            return;
        if (sourceProblem !== null)
            return;
        if (!dedupe.accept(message.channel ?? '', message.data))
            return;
        handlers.onFrame(new Uint8Array(Buffer.from(message.data, 'hex')), message.channel === undefined ? { address } : { address, channel: message.channel });
        // A sleep is reported as an end of the conversation, not of the process. The
        // helper reconnects on its own and announces `ready` again, so nothing here
        // may start a second link: doing so would race the recovering one and leave
        // two Centrals competing for the same peripheral. Only the process going
        // away ends the transport.
    }, () => {
        // The helper is gone: a sleeping remote closed the link, or the process
        // died. Both mean the conversation is over, and the session learns it from
        // `ended` rather than being left to believe the link is still up.
        live = false;
        signal.end();
        handlers.onEnd?.();
    });
    if (sourceProblem !== null) {
        helper.stop();
        throw new Error(sourceProblem);
    }
    if (boundPeripheral !== wantedPeripheral) {
        helper.stop();
        throw new Error(`the macOS helper did not confirm it bound ${address} (${wantedPeripheral})`);
    }
    return {
        write(data) {
            // A transport that the remote hung up on cannot accept a command, and
            // saying it did would hide the reconnect the session is about to make.
            if (!live)
                return false;
            helper.send(`write ${Buffer.from(data).toString('hex')}`);
            return true;
        },
        ended: signal.ended,
        close() {
            live = false;
            helper.stop();
            signal.end();
        },
    };
}
