/**
 * The one capture a page can still take.
 *
 * The listener finishes an utterance before the page asks for it, so the two
 * are decoupled by one slot rather than by a request that waits. Taking it
 * clears it: two tabs must not transcribe the same words twice.
 *
 * Only one page at a time may wait for a capture. A second waiter used to replace
 * the first one's resolver without clearing its deadline, so the request that
 * arrived first sat on a ninety-second timeout while the page showed "recording"
 * the whole time. A microphone produces one utterance at a time; saying so at
 * once is both truer and far faster than queueing the second request.
 */
/** A single-slot handoff between the listener and the page. */
export class LatestCapture {
    slot = null;
    waiter = null;
    /**
     * Publish a finished capture, replacing any unclaimed one.
     * @param capture - what the listener produced.
     */
    put(capture) {
        this.slot = capture;
        // A page already waiting gets it now; otherwise it stays for the next ask.
        // The slot is only cleared for a waiter that actually exists: taking
        // unconditionally threw away a capture nobody had asked for yet.
        const waiter = this.waiter;
        if (waiter === null)
            return;
        this.waiter = null;
        const value = this.take();
        if (value === null) {
            waiter({ kind: 'timeout' });
            return;
        }
        waiter({ kind: 'capture', capture: value });
    }
    /**
     * Claim the pending capture.
     * @returns the capture, or null when none is waiting.
     */
    take() {
        const value = this.slot;
        this.slot = null;
        return value;
    }
    /** @returns whether something is waiting to be claimed. */
    get ready() {
        return this.slot !== null;
    }
    /** @returns whether a page is already waiting for the next utterance. */
    get waiting() {
        return this.waiter !== null;
    }
    /**
     * Wait for the next finished capture, the deadline, or another waiter.
     * @param timeoutMs - how long to wait.
     * @returns which of the three happened.
     */
    wait(timeoutMs) {
        const ready = this.take();
        if (ready !== null)
            return Promise.resolve({ kind: 'capture', capture: ready });
        // One microphone, one listener. Two requests cannot both be answered, and
        // making the second wait out the deadline answered neither of them.
        if (this.waiter !== null)
            return Promise.resolve({ kind: 'busy' });
        return new Promise((resolve) => {
            const settle = (outcome) => {
                if (this.waiter !== null)
                    this.waiter = null;
                resolve(outcome);
            };
            const timer = setTimeout(() => { settle({ kind: 'timeout' }); }, timeoutMs);
            this.waiter = (outcome) => { clearTimeout(timer); settle(outcome); };
        });
    }
    /** Drop anything pending; used when the plugin unloads. */
    clear() {
        this.slot = null;
        const waiter = this.waiter;
        this.waiter = null;
        waiter?.({ kind: 'timeout' });
    }
}
