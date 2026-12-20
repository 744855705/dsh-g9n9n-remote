import { createEndSignal } from "../../core/link/end-signal.js";
import { normalizeAddress } from "../../core/address.js";
import { resolveRemotePeripheral, startHelper } from "./helper-process.js";
import { openLogKeys } from "./log-keys.js";
import { isProfileInstalled } from "./profile.js";
/**
 * How long to wait before asking again whether the logging profile appeared.
 *
 * The user installs the profile from the settings page while the plugin is
 * already running, so a single check at start-up would leave the log path off
 * until the next restart.
 */
const PROFILE_RECHECK_MS = 60_000;
/**
 * Open the remote's key stream.
 *
 * The returned session reports its own end: a remote that sleeps closes the link,
 * and that is the normal case rather than an error.
 * @param address - the Bluetooth address of the chosen remote.
 * @param handlers - receives each raw report, and a note when no path produced one.
 * @param deps - the calls a test replaces, defaulting to the real ones.
 * @returns the open session.
 * @throws when the helper is missing, or Input Monitoring has not been granted.
 */
export async function openKeys(address, handlers, deps = {}) {
    const startNative = deps.startNative ?? startHelper;
    const openLog = deps.openLog ?? openLogKeys;
    const profileInstalled = deps.profileInstalled ?? isProfileInstalled;
    const peripheralOf = deps.peripheralOf ?? resolveRemotePeripheral;
    const recheckMs = deps.recheckMs ?? PROFILE_RECHECK_MS;
    const wantedAddress = normalizeAddress(address) ?? address.trim().toUpperCase();
    let expectedPeripheral;
    try {
        expectedPeripheral = (await peripheralOf(address)).trim().toUpperCase();
    }
    catch (error) {
        throw new Error(`cannot resolve the selected remote's CoreBluetooth identity for ${address}: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (expectedPeripheral === '') {
        throw new Error(`cannot resolve the selected remote's CoreBluetooth identity for ${address}`);
    }
    const signal = createEndSignal();
    let closed = false;
    let sawReport = false;
    let log = null;
    let recheck = null;
    let checks = 0;
    const deliver = (data, path) => {
        if (closed)
            return;
        if (!sawReport) {
            sawReport = true;
            handlers.onPath?.(path);
        }
        handlers.onReport(data, { address, channel: path });
    };
    /**
     * Open the log path beside the native one, or come back when the profile appears.
     *
     * A log path that never opens must not stop the native one: the two are
     * independent, and on a batch the system accepts the log has nothing to add.
     */
    const openLogPath = async () => {
        recheck = null;
        if (closed || log !== null)
            return;
        if (!(await profileInstalled({ fresh: true }))) {
            checks += 1;
            // Only complain once the link has been up long enough for a press to have
            // happened, so a working remote is never told its reports are dropped.
            if (checks > 1 && !sawReport) {
                handlers.onSilent?.('this remote sends reports macOS drops; install the Bluetooth logging profile on the settings page to read its keys');
            }
            recheck = setTimeout(() => {
                void openLogPath();
            }, recheckMs);
            return;
        }
        try {
            const transport = await openLog(address, expectedPeripheral, {
                onReport: data => {
                    deliver(data, 'log');
                },
            });
            if (closed) {
                transport.close();
                return;
            }
            log = transport;
            transport.ended.then(() => {
                // The log stream is supplementary: its end says nothing about the link.
                if (log === transport)
                    log = null;
            });
        }
        catch (error) {
            handlers.onSilent?.(error instanceof Error ? error.message : String(error));
            recheck = setTimeout(() => {
                void openLogPath();
            }, recheckMs);
        }
    };
    const native = await startNative('keys', [address], message => {
        if (message.event !== 'report' || typeof message.data !== 'string')
            return;
        const reportedAddress = normalizeAddress(message.address);
        if (reportedAddress === null || reportedAddress !== wantedAddress)
            return;
        if (typeof message.peripheral !== 'string')
            return;
        if (message.peripheral.trim().toUpperCase() !== expectedPeripheral)
            return;
        if (message.data !== '') {
            deliver(new Uint8Array(Buffer.from(message.data, 'hex')), 'hid');
        }
    }, () => {
        // The helper owns the link's end: the remote slept or went away.
        if (!closed)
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
    // Opened without waiting: on a batch the system accepts, the log stays quiet
    // and costs only the stream; on a batch macOS drops, it is the only path that
    // carries a key. Either way the native path keeps running.
    void openLogPath();
    return {
        path: address,
        ended: signal.ended,
        close() {
            closed = true;
            if (recheck !== null)
                clearTimeout(recheck);
            for (const transport of [log, nativeTransport]) {
                try {
                    transport?.close();
                }
                catch {
                    /* already gone */
                }
            }
            signal.end();
        },
    };
}
