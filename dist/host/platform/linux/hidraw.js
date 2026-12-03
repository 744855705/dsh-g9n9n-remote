/**
 * Reading the remote's raw HID reports.
 *
 * The kernel parses this remote's descriptor and gets nothing usable out of it:
 * the firmware declares a sixteen-bit index into a usage list and then sends a
 * plain usage, so the consumer collection maps to no key codes at all. hidraw is
 * the way around that — it hands over each report exactly as it arrived, which is
 * what this plugin's decoder expects.
 *
 * The device is chosen by address, not by model. Every unit of this remote
 * reports the same ids, so matching on those would attach the keys of whichever
 * unit the kernel listed first to whichever unit the microphone belongs to.
 */
import { createReadStream } from 'node:fs';
import { createEndSignal } from "../../core/link/end-signal.js";
import { deviceAt, discover, HID_ID } from "./devices.js";
/**
 * Bytes per consumer report, report id included.
 *
 * This firmware sends one little-endian 16-bit usage behind report id 2, so a
 * complete report is `02 <lo> <hi>` with `02 00 00` meaning every key is up.
 */
export const REPORT_BYTES = 3;
/**
 * Split a byte stream into whole reports.
 *
 * Reads are not framed: the kernel hands over whatever arrived, so cuts only
 * happen on a report boundary. A partial tail is carried to the next read —
 * dropping it would shift every report after the loss.
 * @param stream - the open device.
 * @yields one complete report per iteration.
 */
export async function* reports(stream) {
    let pending = Buffer.alloc(0);
    for await (const chunk of stream) {
        pending = pending.length === 0 ? chunk : Buffer.concat([pending, chunk]);
        let offset = 0;
        while (pending.length - offset >= REPORT_BYTES) {
            yield pending.subarray(offset, offset + REPORT_BYTES);
            offset += REPORT_BYTES;
        }
        if (offset > 0)
            pending = pending.subarray(offset);
    }
}
/**
 * Open one remote's key device.
 *
 * The returned session reports its own end, because a sleeping remote closing
 * the node is the normal case rather than an error: a host that could not hear
 * that would sit on a dead handle until it was restarted.
 * @param address - the Bluetooth address of the chosen remote.
 * @param handlers - receives each report.
 * @returns the open session.
 * @throws when that remote is not connected or not readable.
 */
export async function openReports(address, handlers) {
    const device = deviceAt(address);
    if (device === null) {
        // "Not connected" hides two different problems: no hidraw node at all, or
        // nodes whose address does not match the configured one. Saying which one
        // it is turns the next report into a diagnosis.
        const seen = discover().map(item => item.address);
        throw new Error(seen.length === 0
            ? `the remote ${address} has no hidraw node: no device with HID_ID ${HID_ID} is present`
            : `the remote ${address} has no hidraw node; connected: ${seen.join(', ')}`);
    }
    const stream = createReadStream(device.path, { highWaterMark: 64 });
    const signal = createEndSignal();
    void (async () => {
        try {
            for await (const report of reports(stream))
                handlers.onReport(Uint8Array.from(report));
        }
        catch {
            // A read error means the node went away, which is the same event as a
            // clean end from the caller's point of view: both need a reconnect.
        }
        finally {
            signal.end();
        }
    })();
    // The kernel reports a vanished device on the stream; it is the transport's job
    // to turn that into the end signal rather than to swallow it.
    stream.on('error', () => { signal.end(); });
    return {
        path: device.path,
        ended: signal.ended,
        close() {
            try {
                stream.destroy();
            }
            catch { /* already gone */ }
            signal.end();
        },
    };
}
