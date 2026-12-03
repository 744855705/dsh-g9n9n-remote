/**
 * BlueZ transport: the Bluetooth backend this stage ships.
 *
 * One subprocess owns the D-Bus conversation. BlueZ publishes every
 * characteristic as an object, so the host can open the remote's microphone
 * with no native addon and no root; a different platform supplies a different
 * module behind the same four calls, and nothing above this file knows which
 * one ran.
 *
 * The subprocess exists because the D-Bus message codecs are a real amount of
 * marshalling for one plugin. Python's dbus bindings are present wherever
 * BlueZ is, so the wire format stays out of this repository.
 */
import { spawn } from 'node:child_process';
import { ATVV } from "../../devices/atvv.js";
import { createEndSignal } from "../../core/link/end-signal.js";
import { parseChunk } from "../../core/link/line-protocol.js";
import { BLUEZ_DRIVER } from "./bluez-driver.js";
/**
 * How long the helper may take before the attempt is called a failure.
 *
 * Generous enough for a cold D-Bus and a slow remote, short enough that a wedged
 * helper is retried instead of being waited on forever.
 */
const READY_TIMEOUT_MS = 15_000;
// The characteristic UUIDs are the protocol's, not this transport's, so they come
// from the module that owns the protocol. A copy here would be a second place to
// change and a second place to forget.
// The whole conversation lives in ./bluez-driver.ts: it is Python, so it cannot
// be unit-tested here, and keeping it in its own module is what lets this file
// read as a transport.
/**
 * Open the remote's ATVV endpoints.
 * @param address - Bluetooth device address.
 * @param handlers - callbacks for control and audio frames.
 * @returns the session, or an error describing why it could not open.
 */
export async function openAtvv(address, { onFrame }) {
    // The identifiers are substituted in rather than written into the helper, so
    // the protocol has one definition in this repository instead of a copy that
    // lives inside a string and drifts.
    const uuids = [ATVV.service, ATVV.transmit, ATVV.audio, ATVV.control]
        .map(uuid => `'${uuid}'`)
        .join(', ');
    const source = BLUEZ_DRIVER.replace('__UUIDS__', `(${uuids})`);
    const child = spawn('python3', ['-c', source, address], { stdio: ['pipe', 'pipe', 'pipe'] });
    let buffer = '';
    let ready = false;
    const failure = new Error('ATVV transport did not start');
    const signal = createEndSignal();
    const session = {
        write(data) {
            if (!child.stdin.writable)
                return false;
            child.stdin.write(`write ${Buffer.from(data).toString('hex')}\n`);
            return true;
        },
        ended: signal.ended,
        close() {
            try {
                child.stdin.write('quit\n');
            }
            catch { /* already gone */ }
            child.kill();
            signal.end();
        },
    };
    return await new Promise((resolve, reject) => {
        // A helper that starts but never reports ready would leave this promise — and
        // with it the whole voice session — pending forever, with no log line to say
        // why. A deadline turns that silence into an ordinary failure the session can
        // retry like any other.
        const deadline = setTimeout(() => {
            settle(new Error(`ATVV transport did not become ready within ${READY_TIMEOUT_MS}ms`));
        }, READY_TIMEOUT_MS);
        const settle = (error) => {
            if (ready)
                return;
            ready = true;
            clearTimeout(deadline);
            child.kill();
            reject(error);
        };
        child.stdout.setEncoding('utf8');
        child.stdout.on('data', (chunk) => {
            // The same framing every platform uses: a chunk may end mid-line, and a
            // line past the limit is dropped rather than buffered forever.
            const parsed = parseChunk(buffer + chunk);
            buffer = parsed.rest;
            if (parsed.overflowed)
                console.warn('[g9n9n-remote] the BlueZ driver produced a line past the limit; it was dropped');
            for (const message of parsed.messages) {
                if (message.event === 'ready') {
                    if (!ready) {
                        ready = true;
                        clearTimeout(deadline);
                        resolve(session);
                    }
                    continue;
                }
                if (message.event === 'error') {
                    settle(new Error(message.reason ?? 'transport error'));
                    continue;
                }
                if (message.event === 'frame')
                    onFrame?.(new Uint8Array(Buffer.from(message.data ?? '', 'hex')));
            }
        });
        child.stderr.setEncoding('utf8');
        child.stderr.on('data', (text) => {
            // The last line, not the first: a helper that warns and then fails should
            // report the failure rather than whichever notice it printed first.
            const lines = text.trim().split('\n').filter(line => line !== '');
            const line = lines[lines.length - 1];
            if (line !== undefined)
                failure.message = line;
        });
        child.on('error', (error) => settle(error instanceof Error ? error : failure));
        child.on('exit', () => settle(failure));
    });
}
