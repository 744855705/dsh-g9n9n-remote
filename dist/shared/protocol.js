/**
 * The one thing the two halves of this plugin must agree on.
 *
 * The host learns what the remote said; the page has the field to put it in. A
 * single server-sent stream carries the former to the latter, and this file is
 * the contract that stream speaks. It lives outside both `host/` and `src/`
 * because neither owns it: a shape defined twice is a shape that drifts, and the
 * drift is silent — the host goes on sending a field the page quietly drops.
 */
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
            // "unpaired", which the capture route answers with whatever is ready.
            const episode = typeof record.episode === 'number' && Number.isInteger(record.episode) && record.episode > 0
                ? record.episode
                : 0;
            return { kind: 'voice', episode };
        }
        case 'voiceEmpty':
            return { kind: 'voiceEmpty' };
        case 'key': {
            const key = record.key;
            const edge = record.edge;
            if (typeof key !== 'string' || (edge !== 'down' && edge !== 'up'))
                return null;
            return { kind: 'key', key, edge };
        }
        case 'status': {
            // Every field is optional in the contract, so the object is rebuilt rather
            // than cast: a field added later cannot arrive as an unknown key.
            const connected = typeof record.connected === 'boolean' ? record.connected : undefined;
            const keys = typeof record.keys === 'boolean' ? record.keys : undefined;
            const reason = typeof record.reason === 'string' ? record.reason : undefined;
            // Only the two values a platform can actually report: a host from the
            // future naming a third path must not make this page render it.
            const keyPath = record.keyPath === 'hid' || record.keyPath === 'log' ? record.keyPath : undefined;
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
