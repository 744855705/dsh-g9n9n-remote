/**
 * The helper's line protocol, as a pure function over bytes.
 *
 * The framing rules are the part that breaks silently: a chunk that ends mid-line
 * must not lose its tail, two lines in one chunk must both arrive, and a line
 * that is not JSON must be skipped rather than take the stream down with it.
 * Putting that in a function keeps it testable without a remote or a subprocess.
 */
/**
 * Split one chunk of a line protocol into whole messages.
 * @param buffer - what was pending from earlier plus the new chunk.
 * @returns the messages and the tail that is not a whole line yet.
 */
export function parseChunk(buffer) {
    const messages = [];
    let rest = buffer;
    let cut = rest.indexOf('\n');
    while (cut !== -1) {
        const line = rest.slice(0, cut);
        rest = rest.slice(cut + 1);
        cut = rest.indexOf('\n');
        // A blank line is the helper's spacing, not a message.
        if (line.trim() === '')
            continue;
        try {
            const value = JSON.parse(line);
            // An object with a known event name is a message; anything else is not,
            // and skipping it keeps a stray print from breaking the stream.
            if (value !== null && typeof value === 'object' && typeof value.event === 'string') {
                messages.push(value);
            }
        }
        catch { /* not JSON: skip the line, keep the stream */ }
    }
    return { messages, rest };
}
