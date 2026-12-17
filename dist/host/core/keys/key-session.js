import { KeySource } from "../key-source.js";
import { frameBelongsTo } from "../device-assignment.js";
import { unrefTimeout } from "../timers.js";
/** Wait before reopening a key device that went away. */
const KEY_RETRY_MS = 3_000;
/**
 * Longest pause between attempts to open a device.
 *
 * A device that is unplugged, re-enumerated or briefly unreadable is a state,
 * not a verdict. Giving up after a fixed number of quick attempts left the keys
 * dead until the host was restarted, and a system-wide HID re-registration can
 * take far longer than those attempts.
 */
const KEY_RETRY_MAX_MS = 30_000;
/**
 * How long to wait after `failures` consecutive open failures.
 *
 * Doubling from {@link KEY_RETRY_MS} and capped: a transient refusal is retried
 * soon, while a device that is genuinely absent costs one attempt every half
 * minute instead of a busy loop.
 * @param failures - consecutive failures, counted from one.
 * @returns the delay in milliseconds.
 */
export function retryDelayMs(failures) {
    const count = Math.max(1, Math.floor(failures));
    return Math.min(KEY_RETRY_MS * 2 ** (count - 1), KEY_RETRY_MAX_MS);
}
/** How often a stopped loop checks whether it should give up. */
const STOP_POLL_MS = 200;
/**
 * Keep one remote's key stream open until stopped.
 * @param backend - how this platform opens reports.
 * @param address - the chosen remote.
 * @param hooks - where events go, and how the loop learns to stop.
 * @returns the stop function and the loop's completion.
 */
export function watchKeys(backend, address, hooks) {
    const { publish, onPath, isStopped } = hooks;
    const source = new KeySource();
    /** Consecutive open failures; the retry pause grows with it. */
    let failures = 0;
    let stopped = false;
    const stop = () => {
        stopped = true;
    };
    const done = (async () => {
        while (!stopped && !isStopped()) {
            let session;
            try {
                // Every report goes through the same folding, whatever carried it.
                session = await backend.openKeys(address, {
                    onReport: (report, origin) => {
                        if (stopped || isStopped())
                            return;
                        if (!frameBelongsTo(address, origin))
                            return;
                        for (const event of source.accept(report))
                            publish(event);
                    },
                    // Which path is carrying the keys, published once per link. Some macOS
                    // batches only produce reports through the log fallback, so this is the
                    // one signal that tells a user whether installing the profile did
                    // anything.
                    onPath: path => {
                        if (stopped || isStopped())
                            return;
                        onPath?.(path);
                        publish({ kind: 'status', keys: true, keyPath: path });
                    },
                    // A device that opens and then never produces a report is not a link
                    // that dropped; retrying says "still trying" about something that
                    // cannot succeed. The reason is published once.
                    onSilent: reason => {
                        if (stopped || isStopped())
                            return;
                        console.warn(`[g9n9n-remote] keys silent: ${reason}`);
                        publish({ kind: 'status', keys: false, reason });
                    },
                });
            }
            catch (error) {
                const reason = error instanceof Error ? error.message : String(error);
                failures += 1;
                // Once per streak: a device that stays away must not turn the log or the
                // page's diagnostics into a metronome, and the explanation is the same
                // however many attempts it takes.
                if (failures === 1) {
                    console.warn(`[g9n9n-remote] keys unavailable: ${reason}`);
                    publish({ kind: 'status', keys: false, reason });
                }
                // Unreferenced: a pause between two attempts is not a reason to keep the
                // host alive after it has decided to stop.
                await new Promise(resolve => {
                    unrefTimeout(resolve, retryDelayMs(failures));
                });
                continue;
            }
            failures = 0;
            publish({ kind: 'status', keys: true });
            // The transport reports its own end, so the loop waits on that rather than
            // watching a clock — but a stop that arrives during the wait has to break
            // it, or choosing another remote would leave this one listening forever.
            await Promise.race([
                session.ended,
                new Promise(resolve => {
                    const tick = setInterval(() => {
                        if (stopped || isStopped()) {
                            clearInterval(tick);
                            resolve();
                        }
                    }, STOP_POLL_MS);
                    void session.ended.then(() => {
                        clearInterval(tick);
                    });
                }),
            ]);
            try {
                session.close();
            }
            catch {
                /* already gone */
            }
            // The keys were not released by the user, so no release is invented.
            source.reset();
            publish({ kind: 'status', keys: false });
        }
    })();
    return { stop, done };
}
