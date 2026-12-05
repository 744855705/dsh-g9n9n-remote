/**
 * Timers that must not keep the host alive.
 *
 * A plugin's timers describe work between two events — a reconnect pause, a
 * watchdog, the deadline of a stop request. None of them is work the host exists
 * for, and a referenced timer keeps Node's event loop busy for as long as it is
 * pending: a ten-minute watchdog alone turns "quit" into "wait up to ten
 * minutes", and the owner of the loop never finds out why.
 *
 * Unreferencing them makes the plugin a guest of the process instead of its
 * keeper: the web server and the session still keep the host alive while the
 * host is meant to live, and a pending reconnect no longer outvotes a shutdown.
 */
/**
 * Schedule one unreferenced timer.
 * @param run - what to do when it fires.
 * @param ms - how long to wait.
 * @returns the handle, so the owner can still cancel it.
 */
export function unrefTimeout(run, ms) {
    const timer = setTimeout(run, ms);
    timer.unref?.();
    return timer;
}
/**
 * Schedule one unreferenced repeating timer.
 * @param run - what to do on every tick.
 * @param ms - how long between ticks.
 * @returns the handle, so the owner can stop it.
 */
export function unrefInterval(run, ms) {
    const timer = setInterval(run, ms);
    timer.unref?.();
    return timer;
}
