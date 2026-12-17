/**
 * The one thing the two halves of this plugin must agree on.
 *
 * The host learns what the remote said; the page has the field to put it in. A
 * single server-sent stream carries the former to the latter, and this file is
 * the contract that stream speaks. It lives outside both `host/` and `src/`
 * because neither owns it: a shape defined twice is a shape that drifts, and the
 * drift is silent — the host goes on sending a field the page quietly drops.
 */
/** The failure values a page accepts; the parser rebuilds the event from this. */
const FAILURES = [
    'unavailable',
    'not-ready',
    'empty',
    'timeout',
    'failed',
];
/**
 * Read a press number.
 *
 * Every press event carries one. A host that does not number its presses is an
 * older host; 0 is what the page treats as "unpaired" rather than inventing one.
 * @param value - the field as it arrived.
 * @returns the number, or 0 when it is not a press number.
 */
function pressOf(value) {
    return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : 0;
}
/**
 * Read one event off the wire.
 *
 * Both halves use this: the host to check what it publishes, the page to trust
 * what it receives. Unknown shapes are dropped rather than guessed at, so a host
 * from a newer version cannot make an older page misbehave.
 * @param line - the `data:` payload.
 * @returns the event, or null when the line is not one this contract defines.
 */
export function parseHostEvent(line) {
    let value;
    try {
        value = JSON.parse(line);
    }
    catch {
        return null;
    }
    if (value === null || typeof value !== 'object')
        return null;
    const record = value;
    switch (record.kind) {
        case 'voice': {
            // A host that does not number its presses still announces them; 0 means
            // "unpaired", which the page treats as a press it cannot match to text.
            return { kind: 'voice', episode: pressOf(record.episode) };
        }
        case 'voiceEmpty':
            // An older host sends no number; 0 tells the page to take down whatever
            // badge is showing, which is the best it can do without one.
            return { kind: 'voiceEmpty', episode: pressOf(record.episode) };
        case 'transcribing': {
            // Never guessed at: an unnumbered "recognizing" cannot be matched to a
            // badge, so showing it would be showing something unknown.
            const episode = pressOf(record.episode);
            if (episode === 0)
                return null;
            // Only the two phases the page has words for; a host from the future
            // naming a third must not make it render an empty sentence.
            const phase = record.phase === 'waking' || record.phase === 'recognizing' ? record.phase : undefined;
            return { kind: 'transcribing', episode, ...(phase === undefined ? {} : { phase }) };
        }
        case 'textReady': {
            const episode = pressOf(record.episode);
            const seconds = record.seconds;
            if (episode === 0)
                return null;
            if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0)
                return null;
            return { kind: 'textReady', episode, seconds };
        }
        case 'textFailed': {
            const episode = pressOf(record.episode);
            const reason = record.reason;
            if (episode === 0)
                return null;
            // Only the five values a page has words for: a host from the future naming
            // a sixth must not make this page render an empty sentence.
            if (typeof reason !== 'string' || !FAILURES.includes(reason))
                return null;
            return { kind: 'textFailed', episode, reason: reason };
        }
        case 'key': {
            const key = record.key;
            const edge = record.edge;
            if (typeof key !== 'string' || (edge !== 'down' && edge !== 'up'))
                return null;
            return { kind: 'key', key, edge };
        }
        case 'ping':
            // Nothing to carry: the event is the liveness itself.
            return { kind: 'ping' };
        case 'voiceKey':
            // Nothing to carry: the event is the press itself.
            return { kind: 'voiceKey' };
        case 'status': {
            // Every field is optional in the contract, so the object is rebuilt rather
            // than cast: a field added later cannot arrive as an unknown key.
            const connected = typeof record.connected === 'boolean' ? record.connected : undefined;
            const keys = typeof record.keys === 'boolean' ? record.keys : undefined;
            const reason = typeof record.reason === 'string' ? record.reason : undefined;
            // Only the values a platform can actually report: a host from the future
            // naming another path must not make this page render it.
            const keyPath = record.keyPath === 'hid' || record.keyPath === 'log' || record.keyPath === 'etw'
                ? record.keyPath
                : undefined;
            return {
                kind: 'status',
                ...(connected === undefined ? {} : { connected }),
                ...(keys === undefined ? {} : { keys }),
                ...(reason === undefined ? {} : { reason }),
                ...(keyPath === undefined ? {} : { keyPath }),
            };
        }
        default:
            return null;
    }
}
