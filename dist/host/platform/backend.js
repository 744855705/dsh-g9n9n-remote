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
