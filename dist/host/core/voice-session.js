/**
 * The always-on ear on the remote.
 *
 * This file owns one link: connecting, reconnecting, the capability exchange, the
 * idle watchdog, and the clock for the debt of missing stop frames. What the
 * frames *mean* lives in `voice-episodes.ts`, and what a particular firmware
 * does lives in `voice-firmware.ts` — neither of which knows a transport exists.
 *
 * A capture cannot be started before the key is pressed: the key press is only
 * visible once audio is streaming. So the transport stays open, and every
 * streaming episode the firmware starts on its own becomes one capture.
 *
 * Reconnecting is part of the job, not an error path: the link drops when the
 * remote sleeps, and the microphone has to be there again when it wakes.
 */
import { getCapabilitiesFrame, parseCapabilities, parseControl } from "../devices/atvv.js";
import { classifyFrame } from "../devices/frame-classifier.js";
import { VoiceEpisodes } from "./voice-episodes.js";
import { REFERENCE_FIRMWARE } from "./voice-firmware.js";
/** Wait between reconnect attempts. */
const RETRY_MS = 2_000;
/**
 * Longest a connected link may go without a single frame before it is treated as
 * dead.
 *
 * A healthy link is either silent because the remote is asleep (no frames at all,
 * which is fine) or busy with an episode. What is not fine is a link that thinks
 * it is up and never delivers again: Bluetooth can leave a connection in that
 * state after a sleep, and nothing below this layer notices. Ten minutes is far
 * longer than any gap a working remote produces, so it only ever fires on a link
 * that has genuinely stopped.
 */
const IDLE_WATCHDOG_MS = 10 * 60_000;
/**
 * Keep one transport open and turn each streaming episode into a capture.
 */
export class VoiceSession {
    open;
    hooks;
    profile;
    episodes;
    transport = null;
    stopped = false;
    retryTimer = null;
    watchdogTimer = null;
    debtTimer = null;
    frameSize = null;
    /**
     * @param open - opens a transport for each connection attempt.
     * @param hooks - what the host tells the page.
     * @param profile - the firmware this remote runs; defaults to the measured one.
     */
    constructor(open, hooks, profile = REFERENCE_FIRMWARE) {
        this.open = open;
        this.hooks = hooks;
        this.profile = profile;
        this.episodes = new VoiceEpisodes(profile, {
            onStart: (id) => {
                // Without the capability reply every audio frame is dropped, and the page
                // is told a recording started that can never produce one. Asking again at
                // the press is the one moment the request is certainly relevant.
                if (this.frameSize === null)
                    this.askCapabilities();
                this.hooks.onStart(id);
            },
            onCapture: (episode) => { this.hooks.onCapture(episode); },
            onEmpty: (id) => { this.hooks.onEmpty(id); },
            onDebtDeadline: (at) => { this.armDebt(at); },
        });
    }
    /** Begin connecting, and keep reconnecting until {@link stop}. */
    start() {
        this.stopped = false;
        void this.connect();
    }
    /** Close the transport and stop reconnecting. */
    stop() {
        this.stopped = true;
        this.clearTimers();
        try {
            this.transport?.close();
        }
        catch { /* already gone */ }
        this.transport = null;
        // The owner is going away, so an episode still open has nobody left to hand
        // its audio to; keeping it would make a later start() inherit it.
        this.episodes.reset();
        this.frameSize = null;
        this.hooks.onLink(false);
    }
    /** @returns whether a stream is being received right now. */
    get recording() {
        return this.episodes.open;
    }
    /** @returns whether the capability exchange has completed. */
    get ready() {
        return this.frameSize !== null;
    }
    /**
     * Connect once; on failure, schedule another attempt.
     * @returns after the attempt settles.
     */
    async connect() {
        if (this.stopped)
            return;
        try {
            const transport = await this.open({ onFrame: (data) => { this.onFrame(data); } });
            if (this.stopped) {
                try {
                    transport.close();
                }
                catch { /* gone */ }
                ;
                return;
            }
            this.transport = transport;
            // The link ending is the ordinary way a session finishes, not a failure:
            // the remote goes to sleep and takes its microphone with it. Waiting on it
            // is what makes the next press work without a restart.
            this.armWatchdog(transport);
            void transport.ended.then(() => {
                if (this.stopped)
                    return;
                // Already dropped: a refused write takes this path itself, and the link
                // has been reported down and the retry armed once. Reporting it twice
                // would make the page flicker through a disconnect that never happened.
                if (this.transport !== transport)
                    return;
                // Drop the transport first, so a late frame from the old link cannot be
                // decoded into the new episode.
                this.transport = null;
                // The words already received are real, and this is the only stop this
                // episode will get: delivering it is what keeps a sleeping remote from
                // silently discarding the sentence it was holding.
                this.episodes.linkEnded();
                this.hooks.onLink(false);
                this.scheduleRetry();
            });
            // The capability reply is what makes audio decodable at all: it carries
            // the frame size, and without it every audio frame is dropped.
            //
            // A write the link refuses is a link that is already gone, and announcing
            // it as up was the second half of a silent failure: the page showed a live
            // microphone, the remote never received the request, the capability reply
            // never came, and every audio frame was then dropped for want of a frame
            // size. The session would sit like that until the idle watchdog fired, ten
            // minutes later. Treating the refusal as the end of this attempt reconnects
            // within RETRY_MS instead.
            if (!transport.write(getCapabilitiesFrame())) {
                this.dropTransport(transport);
                return;
            }
            this.hooks.onLink(true);
        }
        catch {
            this.hooks.onLink(false);
            this.scheduleRetry();
        }
    }
    /**
     * Treat one transport as dead and arrange the next attempt.
     *
     * The transport is cleared before anything else is reported, so a late frame
     * from a link that just refused a write cannot be decoded into the episode the
     * replacement will start.
     * @param transport - the link that failed.
     */
    dropTransport(transport) {
        if (this.transport === transport)
            this.transport = null;
        try {
            transport.close();
        }
        catch { /* already gone */ }
        this.hooks.onLink(false);
        this.scheduleRetry();
    }
    /** Try again after {@link RETRY_MS}. */
    scheduleRetry() {
        if (this.stopped || this.retryTimer !== null)
            return;
        this.retryTimer = setTimeout(() => {
            this.retryTimer = null;
            void this.connect();
            // A fresh connection must re-state what the previous one negotiated.
            this.frameSize = null;
        }, RETRY_MS);
    }
    /**
     * Restart the idle watchdog for this transport.
     *
     * The check is deliberately blunt: any frame proves the link still carries
     * data. A link that has delivered nothing for far longer than any real gap is
     * replaced rather than trusted, because "connected but silent forever" is the
     * one state this layer cannot tell apart from a working idle link by looking at
     * the transport alone.
     * @param transport - the link being watched.
     */
    armWatchdog(transport) {
        if (this.watchdogTimer !== null)
            clearTimeout(this.watchdogTimer);
        this.watchdogTimer = setTimeout(() => {
            this.watchdogTimer = null;
            if (this.stopped || this.transport !== transport)
                return;
            // Close it so the ended handler takes over and the retry path runs.
            try {
                transport.close();
            }
            catch { /* already gone */ }
        }, IDLE_WATCHDOG_MS);
    }
    /**
     * Arm, move or cancel the debt deadline.
     * @param at - the instant the debt should be written off, or null for none.
     */
    armDebt(at) {
        if (this.debtTimer !== null) {
            clearTimeout(this.debtTimer);
            this.debtTimer = null;
        }
        if (at === null || this.stopped)
            return;
        this.debtTimer = setTimeout(() => {
            this.debtTimer = null;
            this.episodes.expireDebt();
        }, Math.max(0, at - Date.now()));
    }
    /** Drop every pending timer; used by both stop paths. */
    clearTimers() {
        if (this.retryTimer !== null)
            clearTimeout(this.retryTimer);
        if (this.watchdogTimer !== null)
            clearTimeout(this.watchdogTimer);
        if (this.debtTimer !== null)
            clearTimeout(this.debtTimer);
        this.retryTimer = null;
        this.watchdogTimer = null;
        this.debtTimer = null;
    }
    /**
     * Handle one notification.
     * @param data - the raw frame.
     */
    onFrame(data) {
        if (this.stopped)
            return;
        // Any frame proves the link still carries data, so the watchdog restarts.
        if (this.watchdogTimer !== null && this.transport !== null)
            this.armWatchdog(this.transport);
        if (this.frameSize === null) {
            const caps = parseCapabilities(data);
            if (caps !== null) {
                this.frameSize = caps.frameSize;
                this.episodes.setCapabilities(caps.frameSize, caps.sampleRate);
                return;
            }
        }
        if (classifyFrame(data, this.frameSize) === 'audio') {
            this.episodes.audio(data);
            return;
        }
        this.episodes.accept(parseControl(data, this.profile.control));
    }
    /** Ask the firmware what it will send; a link that cannot be written ends itself. */
    askCapabilities() {
        try {
            this.transport?.write(getCapabilitiesFrame());
        }
        catch { /* the link ends itself */ }
    }
}
