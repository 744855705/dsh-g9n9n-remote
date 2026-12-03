import { startHelper } from "./helper-process.js";
import { openLogKeys } from "./log-keys.js";
import { isProfileInstalled } from "./profile.js";
/**
 * How long the native path may stay silent before the log path is tried.
 *
 * Long enough that a user who has not pressed anything yet is not moved onto the
 * fallback for no reason, short enough that the page is not left claiming a link
 * that will never carry a key.
 */
const NATIVE_PROBE_MS = 6_000;
/**
 * Open the remote's key stream.
 *
 * The returned session reports its own end: a remote that sleeps closes the link,
 * and that is the normal case rather than an error.
 * @param address - the Bluetooth address of the chosen remote.
 * @param handlers - receives each raw report, and a note when no path produced one.
 * @returns the open session.
 * @throws when the helper is missing, or Input Monitoring has not been granted.
 */
export async function openKeys(address, handlers) {
    let finish = () => { };
    const ended = new Promise((resolve) => { finish = resolve; });
    let closed = false;
    let sawReport = false;
    let active = null;
    const deliver = (data) => {
        if (closed)
            return;
        if (!sawReport) {
            sawReport = true;
            handlers.onPath?.('hid');
        }
        handlers.onReport(data);
    };
    const native = await startHelper('keys', [address], (message) => {
        if (message.event === 'report' && typeof message.data === 'string') {
            deliver(new Uint8Array(Buffer.from(message.data, 'hex')));
        }
    }, () => { if (!closed && active === nativeTransport)
        finish(); });
    const nativeTransport = {
        path: address,
        ended: Promise.resolve(),
        close: () => { native.stop(); },
    };
    active = nativeTransport;
    // If the native path produces nothing, the batch is one of the short-report ones
    // and the log is the only remaining source.
    const fallback = setTimeout(() => {
        if (closed || sawReport)
            return;
        void (async () => {
            if (!isProfileInstalled()) {
                handlers.onSilent?.('this remote sends reports macOS drops; install the Bluetooth logging profile on the settings page to read its keys');
                return;
            }
            try {
                native.stop();
                const logTransport = await openLogKeys(address, {
                    onReport: (data) => {
                        if (!sawReport)
                            handlers.onPath?.('log');
                        sawReport = true;
                        handlers.onReport(data);
                    },
                });
                if (closed) {
                    logTransport.close();
                    return;
                }
                active = logTransport;
                logTransport.ended.then(() => { finish(); });
            }
            catch (error) {
                handlers.onSilent?.(error instanceof Error ? error.message : String(error));
            }
        })();
    }, NATIVE_PROBE_MS);
    return {
        path: address,
        ended,
        close() {
            closed = true;
            clearTimeout(fallback);
            try {
                active?.close();
            }
            catch { /* already gone */ }
            finish();
        },
    };
}
