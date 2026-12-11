import { unrefTimeout } from "./timers.js";
/**
 * How long one transcription may take.
 *
 * Far longer than recognition needs, so it only ever fires on a request that has
 * stopped making progress. It deliberately does not cover loading the model:
 * that is a download or a disk read whose duration this file cannot know, and
 * the provider reports its own failure if it fails.
 */
const DEFAULT_TIMEOUT_MS = 90_000;
/** How often a loading recognizer is asked whether it is ready yet. */
const READY_POLL_MS = 250;
/**
 * Wait this long.
 * @param ms - milliseconds.
 * @returns after the delay.
 */
function delay(ms) {
    // Unreferenced on purpose: waiting for a model must never be the reason a host
    // cannot shut down.
    return new Promise(resolve => {
        unrefTimeout(resolve, ms);
    });
}
/** One serial queue of finished recordings waiting for words. */
export class Transcriber {
    /** The speech service, resolved per press because it may mount later. */
    service;
    /** Where outcomes go. */
    sink;
    /** How long one transcription may take. */
    timeoutMs;
    /** Recordings waiting their turn, oldest first. */
    queue = [];
    /** Whether the queue is being drained right now. */
    draining = false;
    /**
     * Which session the queue belongs to.
     *
     * Incremented by {@link clear}. A transcription still running when it changes
     * belongs to a session nobody is listening to any more, so its outcome —
     * including the abort it is about to throw — must not reach the sink. Without
     * this, choosing another remote would report the old one's timeout.
     */
    generation = 0;
    /** The cancellation handle of the transcription in flight, if any. */
    active = null;
    /**
     * @param service - resolves the host's speech service, or undefined.
     * @param sink - where a transcript or a failure goes.
     * @param timeoutMs - how long one transcription may take.
     */
    constructor(service, sink, timeoutMs = DEFAULT_TIMEOUT_MS) {
        this.service = service;
        this.sink = sink;
        this.timeoutMs = timeoutMs;
    }
    /**
     * Queue one finished recording.
     * @param capture - the utterance whose audio is to be transcribed.
     * @param waking - whether the page was told this press is waiting for a model.
     */
    enqueue(capture, waking = false) {
        this.queue.push({ capture, waking });
        void this.drain();
    }
    /**
     * Drop the queue and cancel the transcription in flight.
     *
     * Nothing is reported for what is dropped: the caller is ending the session,
     * so there is no page left that could act on an answer. The queue stays usable
     * afterwards, because a new session starts on the same instance.
     */
    clear() {
        this.generation += 1;
        this.queue.length = 0;
        const active = this.active;
        this.active = null;
        try {
            active?.abort();
        }
        catch {
            // An abort that itself throws has already released the request.
        }
    }
    /** Transcribe queued recordings one at a time. */
    async drain() {
        if (this.draining)
            return;
        this.draining = true;
        try {
            while (this.queue.length > 0) {
                const entry = this.queue.shift();
                if (entry === undefined)
                    return;
                // The generation is read when the work starts, not when it is queued: a
                // clear between the two must silence this capture.
                try {
                    await this.run(entry.capture, entry.waking, this.generation);
                }
                catch (error) {
                    // This queue is fed from a Bluetooth frame handler, where a throw
                    // becomes a fatal host failure: one bad press must cost one press, not
                    // the whole process.
                    console.warn(`[g9n9n-remote] transcription failed unexpectedly: ${error instanceof Error ? error.message : String(error)}`);
                }
            }
        }
        finally {
            this.draining = false;
        }
    }
    /**
     * Transcribe one recording and report what happened.
     * @param capture - the utterance to recognize.
     * @param waking - whether the page is showing "waking" for this press.
     * @param generation - the session this work belongs to.
     */
    async run(capture, waking, generation) {
        const alive = () => generation === this.generation;
        let service;
        try {
            service = this.service();
        }
        catch {
            service = undefined;
        }
        if (service === undefined) {
            if (alive())
                this.sink.failed(capture, 'unavailable');
            return;
        }
        // The model behind a local recognizer may still be loading. Waiting is the
        // behaviour the page describes: it says "waking", and the words arrive when
        // the model is up instead of being reported as a failure nobody can see.
        const usable = await this.ensureReady(service, alive);
        if (!alive())
            return;
        if (!usable) {
            this.sink.failed(capture, 'not-ready');
            return;
        }
        // Only a press the page is showing as waiting needs to be told the wait is
        // over; one that was announced as recognizing already says so.
        if (waking)
            this.sink.phase?.(capture, 'recognizing');
        let spec;
        try {
            spec = service.resolve({ audio: capture.wav });
        }
        catch {
            // No provider is registered yet, or the remembered one is gone. That is a
            // recognizer that is not ready, not a recording that failed.
            this.sink.failed(capture, 'not-ready');
            return;
        }
        if (!alive())
            return;
        const controller = new AbortController();
        this.active = controller;
        // Also unreferenced: a request in flight must not hold the process open.
        const deadline = unrefTimeout(() => {
            controller.abort(new Error('transcription deadline'));
        }, this.timeoutMs);
        try {
            const result = await service.transcribe(spec, controller.signal);
            if (!alive())
                return;
            const text = typeof result?.text === 'string' ? result.text.trim() : '';
            // The recognizer answers with an empty string when it heard nothing usable;
            // reporting that apart keeps an empty insert from looking like a bug.
            if (text === '') {
                this.sink.failed(capture, 'empty');
                return;
            }
            this.sink.text(capture, text);
        }
        catch (error) {
            if (!alive())
                return;
            this.sink.failed(capture, this.reasonOf(error, controller.signal));
        }
        finally {
            clearTimeout(deadline);
            if (this.active === controller)
                this.active = null;
        }
    }
    /**
     * Wait until the recognizer this service would use can accept a recording.
     *
     * The wait follows the provider's own state and has no duration of its own: a
     * model that is downloading is still progressing, and guessing a deadline here
     * would turn a slow load into a failure the user cannot fix.
     * @param service - the host's speech service.
     * @param alive - whether this session still owns the queue.
     * @returns whether the recognizer can take this recording.
     */
    async ensureReady(service, alive) {
        const read = service.snapshot;
        const start = service.prepare;
        // A service without a readiness surface is assumed ready: the transcription
        // call reports what went wrong, and guessing here would add a second source
        // of truth about the same thing.
        if (typeof read !== 'function' || typeof start !== 'function')
            return true;
        let asked = false;
        while (alive()) {
            let view;
            try {
                view = read.call(service);
            }
            catch {
                return true;
            }
            const id = view?.selection?.providerId;
            const provider = view?.providers?.find(item => item?.id === id);
            // A provider missing from the roster, or one whose preparation step is
            // absent, is treated as ready: `resolve()` is the authority on whether a
            // recognizer can be used, and it reports `not-ready` when it cannot.
            const phase = provider?.preparation?.phase ?? 'ready';
            if (phase === 'ready' || phase === 'standby')
                return true;
            // Terminal states cannot be waited out; the page needs a sentence, not a
            // badge that never moves.
            if (phase === 'failed' || phase === 'unavailable' || phase === 'cancelled')
                return false;
            if (!asked) {
                asked = true;
                try {
                    start.call(service, id);
                }
                catch {
                    return false;
                }
            }
            await delay(READY_POLL_MS);
        }
        return false;
    }
    /**
     * Classify one thrown transcription.
     * @param error - what the service threw.
     * @param signal - the deadline signal handed to it.
     * @returns the failure the page is told about.
     */
    reasonOf(error, signal) {
        // Our own deadline is the one case where the caller can say whose fault it
        // was without reading the provider's message.
        if (signal.aborted)
            return 'timeout';
        const code = typeof error === 'object' && error !== null && 'code' in error
            ? error.code
            : undefined;
        // The recognizer exists but cannot serve this request yet: a provider that
        // withdrew, or a model that turned out unusable. Telling the user to check
        // the service is more useful than "recognition failed".
        if (code === 'service-unavailable')
            return 'not-ready';
        return 'failed';
    }
}
