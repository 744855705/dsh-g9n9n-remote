/**
 * A newline-delimited JSON protocol, as a pure function over bytes.
 *
 * The framing rules are the part that breaks silently: a chunk that ends mid-line
 * must not lose its tail, two lines in one chunk must both arrive, and a line
 * that is not JSON must be skipped rather than take the stream down with it.
 * Both platforms speak this protocol — macOS through its Swift helper, Linux
 * through its Python driver — so the rules live here, not in either platform.
 */
/** Largest unfinished line kept between chunks. */
export const MAX_LINE_BYTES = 1024 * 1024;
/**
 * The same framing, as an object that keeps its own tail.
 *
 * Two very different streams need identical rules — the helper's stdout, which
 * carries whole JSON messages, and the `log` stream, which carries one sentence
 * per line — so the rule lives once. Both have the same failure mode if it is
 * wrong: a line that never ends grows the tail without bound.
 */
export class LineSplitter {
    tail = '';
    overflowed = false;
    /**
     * Add a chunk and take the whole lines it completed.
     * @param chunk - what arrived.
     * @returns the complete lines, in order.
     */
    push(chunk) {
        this.tail += chunk;
        const lines = [];
        let cut = this.tail.indexOf('\n');
        while (cut !== -1) {
            lines.push(this.tail.slice(0, cut));
            this.tail = this.tail.slice(cut + 1);
            cut = this.tail.indexOf('\n');
        }
        // Past the limit the tail cannot become a line this process could use, so it
        // is dropped and the next newline is a clean starting point.
        if (this.tail.length > MAX_LINE_BYTES) {
            this.tail = '';
            this.overflowed = true;
        }
        return lines;
    }
    /** @returns the unfinished tail, for diagnostics and tests. */
    get pending() {
        return this.tail;
    }
    /** @returns whether a line has ever been dropped for being too long. */
    get overflow() {
        return this.overflowed;
    }
}
/**
 * Split one chunk of a line protocol into whole messages.
 *
 * The tail is bounded. A line that never ends — binary noise on stdout, or a
 * helper blocked mid-write — would otherwise be concatenated forever, which is a
 * slow out-of-memory that only shows up as "the host died overnight". Over
 * {@link MAX_LINE_BYTES} the unfinished line is dropped and the stream resynchronises
 * at the next newline: a message that large is not one of ours anyway.
 * @param buffer - what was pending from earlier plus the new chunk.
 * @returns the messages, the tail that is not a whole line yet, and whether the
 *   tail was truncated.
 */
export function parseChunk(buffer) {
    const splitter = new LineSplitter();
    const lines = splitter.push(buffer);
    const messages = [];
    for (const line of lines) {
        // A blank line is the helper's spacing, not a message.
        if (line.trim() === '')
            continue;
        try {
            const value = JSON.parse(line);
            // An object with a known event name is a message; anything else is not,
            // and skipping it keeps a stray print from breaking the stream.
            if (value !== null &&
                typeof value === 'object' &&
                typeof value.event === 'string') {
                messages.push(value);
            }
        }
        catch {
            /* not JSON: skip the line, keep the stream */
        }
    }
    return { messages, rest: splitter.pending, overflowed: splitter.overflow };
}
