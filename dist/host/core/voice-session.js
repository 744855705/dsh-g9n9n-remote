/**
 * The always-on ear on the remote.
 *
 * This file owns one link: connecting, reconnecting, the capability exchange and
 * the idle watchdog. What the frames *mean* lives in `voice-episodes.ts`, and
 * what a particular firmware does lives in `voice-firmware.ts` — neither of which
 * knows a transport exists.
 *
 * A capture cannot be started before the key is pressed: the key press is only
 * visible once audio is streaming. So the transport stays open, and every
 * streaming episode the firmware starts on its own becomes one capture.
 *
 * Reconnecting is part of the job, not an error path: the link drops when the
 * remote sleeps, and the microphone has to be there again when it wakes.
 */
import { getCapabilitiesFrame, microphoneExtendFrame, parseCapabilities, parseControl, } from "../devices/atvv.js";
import { classifyFrame } from "../devices/frame-classifier.js";
import { VoiceEpisodes } from "./voice-episodes.js";
import { REFERENCE_FIRMWARE } from "./voice-firmware.js";
import { unrefInterval, unrefTimeout } from "./timers.js";
import { frameBelongsTo } from "./device-assignment.js";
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
    selectedAddress;
    episodes;
    transport = null;
    stopped = false;
    retryTimer = null;
    watchdogTimer = null;
    frameSize = null;
    mode;
    /** A press the system-microphone mode is waiting for audio to confirm. */
    pressPending = false;
    /** Whether that press already asked the page to toggle. */
    pressSent = false;
    /** Protocol version the capability reply negotiated, or null before it. */
    version = null;
    /** Session number of the press whose stream is open, or null. */
    sessionId = null;
    /** Re-arms the open press; null when no press is streaming. */
    keepAliveTimer = null;
    /** How often the keepalive timer fires; 0 disables it. */
    keepAliveMs;
    /**
     * @param open - opens a transport for each connection attempt.
     * @param hooks - what the host tells the page.
     * @param profile - the firmware this remote runs; defaults to the measured one.
     * @param mode - which microphone a press drives; defaults to the remote's own.
     * @param keepAliveMs - how often a streaming press is re-armed; defaults to the
     * firmware's own interval, and 0 disables it.
     * @param selectedAddress - the remote this session is bound to; frames attributed
     * to another address are ignored by the shared device-assignment rule.
     */
    constructor(open, hooks, profile = REFERENCE_FIRMWARE, mode = 'remote', keepAliveMs = profile.keepAliveMs, selectedAddress) {
        this.open = open;
        this.hooks = hooks;
        this.profile = profile;
        this.selectedAddress = selectedAddress;
        this.mode = mode;
        this.keepAliveMs = keepAliveMs;
        this.episodes = new VoiceEpisodes({
            onStart: id => {
                // Without the capability reply every audio frame is dropped, and the page
                // is told a recording started that can never produce one. Asking again at
                // the press is the one moment the request is certainly relevant.
                if (this.frameSize === null)
                    this.askCapabilities();
                this.hooks.onStart(id);
            },
            onCapture: episode => {
                this.hooks.onCapture(episode);
            },
            onEmpty: id => {
                this.hooks.onEmpty(id);
            },
        });
    }
    /** Begin connecting, and keep reconnecting until {@link stop}. */
    start() {
        this.stopped = false;
        void this.connect();
    }
    /** @returns which microphone a press of the voice key drives right now. */
    get micMode() {
        return this.mode;
    }
    /**
     * Change which microphone a press drives.
     *
     * Takes effect on the live link: switching to the system microphone discards
     * a remote recording in progress, because delivering half a sentence the user
     * abandoned is worse than dropping it.
     * @param next - the mode to use from now on.
     */
    setMicMode(next) {
        if (next === this.mode)
            return;
        this.mode = next;
        this.stopKeepAlive();
        this.sessionId = null;
        this.resetPress();
        if (next === 'system')
            this.episodes.reset();
    }
    /** Close the transport and stop reconnecting. */
    stop() {
        this.stopped = true;
        this.stopKeepAlive();
        this.sessionId = null;
        this.version = null;
        this.clearTimers();
        try {
            this.transport?.close();
        }
        catch {
            /* already gone */
        }
        this.transport = null;
        // The owner is going away, so an episode still open has nobody left to hand
        // its audio to; keeping it would make a later start() inherit it.
        this.episodes.reset();
        this.resetPress();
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
        // A press confirmed on the previous link says nothing about this one.
        this.resetPress();
        try {
            const transport = await this.open({
                onFrame: (data, source) => {
                    if (this.selectedAddress !== undefined && !frameBelongsTo(this.selectedAddress, source))
                        return;
                    this.onFrame(data);
                },
            });
            if (this.stopped) {
                try {
                    transport.close();
                }
                catch {
                    /* gone */
                }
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
                this.stopKeepAlive();
                this.sessionId = null;
                this.version = null;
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
        this.stopKeepAlive();
        this.sessionId = null;
        this.version = null;
        try {
            transport.close();
        }
        catch {
            /* already gone */
        }
        this.hooks.onLink(false);
        this.scheduleRetry();
    }
    /** Try again after {@link RETRY_MS}. */
    scheduleRetry() {
        if (this.stopped || this.retryTimer !== null)
            return;
        this.retryTimer = unrefTimeout(() => {
            this.retryTimer = null;
            void this.connect();
            // A fresh connection must re-state what the previous one negotiated.
            this.frameSize = null;
            this.version = null;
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
        this.watchdogTimer = unrefTimeout(() => {
            this.watchdogTimer = null;
            if (this.stopped || this.transport !== transport)
                return;
            // Close it so the ended handler takes over and the retry path runs.
            try {
                transport.close();
            }
            catch {
                /* already gone */
            }
        }, IDLE_WATCHDOG_MS);
    }
    /** Drop every pending timer; used by both stop paths. */
    clearTimers() {
        if (this.retryTimer !== null)
            clearTimeout(this.retryTimer);
        if (this.watchdogTimer !== null)
            clearTimeout(this.watchdogTimer);
        this.retryTimer = null;
        this.watchdogTimer = null;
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
        if (this.mode === 'system') {
            this.onKeyFrame(data);
            return;
        }
        if (this.adoptCapabilities(data)) {
            // A start may have arrived before the reply; it waited for the version
            // that addresses the extend command, so arm its timer now.
            if (this.episodes.open)
                this.armKeepAlive();
            return;
        }
        if (classifyFrame(data, this.frameSize) === 'audio') {
            this.episodes.audio(data);
            return;
        }
        const event = parseControl(data, this.profile.control);
        if (event.kind === 'audio-start') {
            this.sessionId = event.sessionId;
            this.armKeepAlive();
        }
        else if (event.kind === 'audio-stop') {
            this.endPress();
        }
        this.episodes.accept(event);
    }
    /**
     * Handle one notification while the system microphone is the one in use.
     *
     * The remote still streams on every press and none of that audio is wanted.
     * What is wanted is the press, and the press is confirmed by audio rather than
     * by its announcement: this firmware follows a real press with a phantom,
     * zero-audio pair of start and stop frames, so toggling on the announcement
     * alone would switch the recording on and immediately back off. A press that
     * never carries a frame is silence, not a key.
     * @param data - the raw frame.
     */
    onKeyFrame(data) {
        if (this.adoptCapabilities(data))
            return;
        if (classifyFrame(data, this.frameSize) === 'audio') {
            if (!this.pressPending || this.pressSent)
                return;
            this.pressSent = true;
            this.hooks.onVoiceKey?.();
            return;
        }
        const event = parseControl(data, this.profile.control);
        if (event.kind === 'audio-start') {
            this.pressPending = true;
            this.pressSent = false;
            return;
        }
        if (event.kind === 'audio-stop')
            this.resetPress();
    }
    /** Forget the press waiting to be confirmed. */
    resetPress() {
        this.pressPending = false;
        this.pressSent = false;
    }
    /**
     * Adopt a capability reply, when this frame is one.
     *
     * The reply is what makes audio decodable at all: it carries the frame size,
     * and without it every audio frame is dropped. Both receive paths need the
     * same adoption; only the remote-microphone path re-arms an open press.
     * @param data - the raw frame.
     * @returns whether the frame was a capability reply.
     */
    adoptCapabilities(data) {
        if (this.frameSize !== null)
            return false;
        const caps = parseCapabilities(data);
        if (caps === null)
            return false;
        this.frameSize = caps.frameSize;
        this.version = caps.version;
        this.episodes.setCapabilities(caps.frameSize, caps.sampleRate);
        return true;
    }
    /**
     * Keep the streaming press alive for as long as the remote keeps sending.
     *
     * The 26.2/A0 batch closes a press at 60.0 s unless the host sends
     * MIC_EXTEND with the session number; the reference app re-arms every ten
     * seconds. A batch that ignores the command simply keeps its old behavior,
     * so the timer is armed for every remote-microphone press once the
     * capability reply has named the protocol version.
     */
    armKeepAlive() {
        if (this.keepAliveTimer !== null)
            return;
        if (!(this.keepAliveMs > 0))
            return;
        if (this.mode !== 'remote' || this.version === null || this.sessionId === null)
            return;
        this.keepAliveTimer = unrefInterval(() => {
            this.sendKeepAlive();
        }, this.keepAliveMs);
    }
    /** Re-arm the open press, or drop the timer when the link or press is gone. */
    sendKeepAlive() {
        if (this.stopped || this.mode !== 'remote') {
            this.stopKeepAlive();
            return;
        }
        if (this.transport === null || this.version === null || this.sessionId === null) {
            this.stopKeepAlive();
            return;
        }
        const frame = microphoneExtendFrame(this.version, this.sessionId);
        if (frame === null || !this.transport.write(frame))
            this.stopKeepAlive();
    }
    /** Stop the keepalive timer; safe to call when it is not running. */
    stopKeepAlive() {
        if (this.keepAliveTimer !== null)
            clearInterval(this.keepAliveTimer);
        this.keepAliveTimer = null;
    }
    /** A press ended: stop re-arming it and forget its session number. */
    endPress() {
        this.stopKeepAlive();
        this.sessionId = null;
    }
    /** Ask the firmware what it will send; a link that cannot be written ends itself. */
    askCapabilities() {
        try {
            this.transport?.write(getCapabilitiesFrame());
        }
        catch {
            /* the link ends itself */
        }
    }
}
