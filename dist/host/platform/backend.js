/**
 * The contract every platform implements.
 *
 * A platform is one directory under `platform/`, exporting a single `create()`
 * that returns this interface. Nothing outside that directory knows which OS it
 * is: the host asks for a backend, gets either one or null, and calls three
 * methods. Adding a platform means adding a directory — no existing file is
 * edited, which is the whole point of the shape.
 *
 * The type is not decoration. It is what makes the shape hold: an implementation
 * that drifts from it fails to compile, which is how a transport for one OS can
 * be added without anyone having to remember this file exists.
 */
// ── Constructors a platform uses, so the vocabulary stays in one place ──────
/** Nothing to do. */
export const READY = Object.freeze({ state: 'ready' });
/**
 * Build a state that asks the user to do something.
 * @param detail - why it is not ready.
 * @param steps - what makes it ready.
 * @returns the state.
 */
export function needs(detail, steps) {
    return { state: 'needs', detail, steps };
}
/** Names a person recognises, so a platform does not have to spell its own. */
const DISPLAY_NAME = Object.freeze({
    darwin: 'macOS',
    win32: 'Windows',
    linux: 'Linux',
});
/**
 * Describe a platform this build has no backend for.
 * @param platform - the running platform.
 * @returns the state the page renders.
 */
export function unsupported(platform) {
    const name = DISPLAY_NAME[platform] ?? platform;
    return { state: 'unsupported', detail: `the ${name} backend is not implemented yet` };
}
