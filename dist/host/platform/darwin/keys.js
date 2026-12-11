import { createEndSignal } from "../../core/link/end-signal.js";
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
 * How long to wait before re-checking whether the logging profile appeared.
 *
 * The user installs the profile from the settings page while the plugin is
 * already running, so a single check at start-up would leave the key path dead
 * until the next restart — exactly the failure the profile is meant to fix.
 */
const PROFILE_RECHECK_MS = 60_000;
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
    const signal = createEndSignal();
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
    /**
     * Switch to the log path, or wait and try again.
     *
     * Returning without a retry was the defect: the user installs the profile
     * while the plugin is running, and the single check at start-up meant the fix
     * only took effect after a restart. The recheck makes the profile self-applying.
     */
    const switchToLog = async () => {
        if (closed || sawReport)
            return;
        // A user who just installed the profile is exactly the case this recheck
        // exists for, so the answer is taken fresh rather than from the cache.
        if (!(await isProfileInstalled({ fresh: true }))) {
            handlers.onSilent?.('this remote sends reports macOS drops; install the Bluetooth logging profile on the settings page to read its keys');
            fallback = setTimeout(() => {
                void switchToLog();
            }, PROFILE_RECHECK_MS);
            return;
        }
        try {
            native.stop();
            const logTransport = await openLogKeys(address, {
                onReport: data => {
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
            logTransport.ended.then(() => {
                signal.end();
            });
        }
        catch (error) {
            handlers.onSilent?.(error instanceof Error ? error.message : String(error));
            fallback = setTimeout(() => {
                void switchToLog();
            }, PROFILE_RECHECK_MS);
        }
    };
    let fallback = null;
    const probe = setTimeout(() => {
        void switchToLog();
    }, NATIVE_PROBE_MS);
    const native = await startHelper('keys', [address], message => {
        if (message.event === 'report' && typeof message.data === 'string') {
            deliver(new Uint8Array(Buffer.from(message.data, 'hex')));
        }
    }, () => {
        // The helper ended before producing anything: nothing left to probe.
        clearTimeout(probe);
        if (fallback !== null)
            clearTimeout(fallback);
        if (!closed && active === null)
            signal.end();
    });
    const nativeTransport = {
        path: address,
        // The helper owns its own end signal; reporting "already ended" here was a
        // landmine, since any caller trusting it would reconnect in a tight loop.
        ended: native.ended,
        close: () => {
            native.stop();
        },
    };
    active = nativeTransport;
    return {
        path: address,
        ended: signal.ended,
        close() {
            closed = true;
            clearTimeout(probe);
            if (fallback !== null)
                clearTimeout(fallback);
            try {
                active?.close();
            }
            catch {
                /* already gone */
            }
            signal.end();
        },
    };
}
