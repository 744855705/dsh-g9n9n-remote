/**
 * Streaming the short key reports out of the unified log.
 *
 * `log stream` is the only way to see a report that was dropped before IOHID. The
 * stream is filtered by predicate so the process sees two sentences and nothing
 * else, then each line goes through the parser and the attributor in
 * `log-recovery.ts`. What comes out is the same `Uint8Array` a native transport
 * would have produced, so nothing downstream knows which path it took.
 *
 * This only yields anything while the configuration profile is installed: without
 * it the payload is `<private>` and the parser reports that rather than inventing
 * bytes.
 */
import { spawn } from 'node:child_process';
import { isRemoteKeyReport, LogAttributor, parseLogLine } from "./log-recovery.js";
/**
 * The predicate the log stream is opened with.
 *
 * Only the subsystem, deliberately. `BTLEServer` is not a process on this
 * system — `process` is not even a field in the ndjson output, and the report
 * lines belong to `bluetoothd` under the `BTLEServer` *category*. Worse, the
 * server-side engine silently returns nothing for `category ==` and for
 * `eventMessage BEGINSWITH` on these exact lines, while the same lines arrive
 * when only the subsystem is named. Any narrower predicate therefore loses every
 * report, which is indistinguishable from a remote that sends none.
 *
 * The sentences are picked out in this process instead, by `parseLogLine`, where
 * the match is exact and covered by tests. The cost is parsing a busy subsystem,
 * which is a few hundred lines a second rather than a few dozen.
 */
const PREDICATE = 'subsystem == "com.apple.bluetooth"';
/**
 * Open the log-recovery key stream.
 *
 * The returned session reports its own end: the stream is a child process, so it
 * can stop for reasons that have nothing to do with the remote.
 * @param address - the Bluetooth address the profile chose, for the diagnostics.
 * @param handlers - receives each recovered report.
 * @returns the open session.
 */
export async function openLogKeys(address, handlers) {
    const child = spawn('log', [
        'stream', '--style', 'ndjson', '--level', 'debug', '--predicate', PREDICATE,
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    const attributor = new LogAttributor();
    let finish = () => { };
    const ended = new Promise((resolve) => { finish = resolve; });
    let closed = false;
    let buffer = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
        buffer += chunk;
        let cut = buffer.indexOf('\n');
        while (cut !== -1) {
            const line = buffer.slice(0, cut);
            buffer = buffer.slice(cut + 1);
            cut = buffer.indexOf('\n');
            if (closed || line.trim() === '')
                continue;
            const parsed = parseLogLine(line);
            if (parsed === null)
                continue;
            const attributed = attributor.accept(parsed);
            // A report of another shape belongs to another device in the same window.
            if (attributed === null || !isRemoteKeyReport(attributed.reportId, attributed.bytes))
                continue;
            // The id is prepended so the bytes look like every other transport's: hidraw
            // hands over the raw report including its id, and the decoder relies on that to
            // tell the two encodings apart. A two-byte body alone is ambiguous — report 1
            // with two index bytes and report 2 with one usage are both two bytes — so
            // passing the payload only would decode one batch as the other.
            const raw = new Uint8Array(attributed.bytes.length + 1);
            raw[0] = attributed.reportId;
            raw.set(attributed.bytes, 1);
            handlers.onReport(raw);
        }
    });
    // A stream that dies has to be an end the host can act on, not a silent stop.
    child.on('exit', () => { finish(); });
    child.on('error', () => { finish(); });
    return {
        path: `log:${address}`,
        ended,
        close() {
            closed = true;
            try {
                child.kill();
            }
            catch { /* already gone */ }
            finish();
        },
    };
}
