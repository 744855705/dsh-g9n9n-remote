/**
 * The always-on ear on the remote.
 *
 * A capture cannot be started before the key is pressed: the key press is only
 * visible once audio is streaming, and asking the firmware for a microphone
 * first would wait for something that only happens after the answer. So the
 * transport stays open, and every streaming episode the firmware starts on its
 * own becomes one capture.
 *
 * Hold-to-talk only. A quick tap makes this firmware emit no audio at all and
 * report its stop about 1.3 s later, so a tap carries nothing to transcribe;
 * the press-and-release shape is the only one with audio behind it.
 *
 * Reconnecting is part of the job, not an error path: the link drops when the
 * remote sleeps, and the microphone has to be there again when it wakes.
 */
import { AdpcmDecoder, FrameAccumulator } from '../devices/adpcm.ts'
import { getCapabilitiesFrame, parseCapabilities, parseControl } from '../devices/atvv.ts'
import { classifyFrame } from '../devices/frame-classifier.ts'
import { encodeWav } from '../devices/wav.ts'

/**
 * Silence after which an episode is over.
 *
 * The firmware stops the audio itself at release and then sends its stop frame
 * about a second later. Waiting for that frame would keep every dictation open
 * for another second after the user stopped speaking, so the absence of packets
 * is what ends the episode; the frame only confirms it.
 */
const SILENCE_MS = 300

/** Wait between reconnect attempts. */
const RETRY_MS = 2_000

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
const IDLE_WATCHDOG_MS = 10 * 60_000

/**
 * Longest episode this plugin will hold open.
 *
 * The firmware stops streaming on its own after about a minute without ever
 * saying so. Nothing can extend it, so the cap only stops a lost link from
 * leaving a capture open forever.
 */
const MAX_EPISODE_MS = 70_000

/** One finished utterance. */
export interface FinishedCapture {
  readonly wav: Uint8Array
  readonly seconds: number
  /** Why it ended; `silence` is the firmware stopping without saying so. */
  readonly reason: 'remote' | 'silence' | 'cap'
}

/** What the session reports. */
export interface SessionHooks {
  /** The remote started streaming: an utterance is under way. */
  readonly onStart: () => void
  /** An utterance ended and its audio is ready. */
  readonly onCapture: (capture: FinishedCapture) => void
  /** An utterance ended with nothing worth transcribing. */
  readonly onEmpty: () => void
  /** The link is up, or went down. */
  readonly onLink: (connected: boolean) => void
}

/** Opens a transport; a platform backend supplies this. */
export type TransportOpener = (handlers: { onFrame: (data: Uint8Array) => void }) => Promise<{
  write(data: Uint8Array): boolean
  /**
   * Resolves when the conversation is over, for any reason.
   *
   * The remote sleeps and the link goes with it, so this is the ordinary way a
   * session ends rather than an error path. Without it the session had no way to
   * learn that the thing it was talking to had gone, and a microphone that
   * stopped working stayed stopped until the host was restarted.
   */
  readonly ended: Promise<void>
  close(): void
}>

/**
 * Keep one transport open and turn each streaming episode into a capture.
 */
export class VoiceSession {
  private readonly open: TransportOpener
  private readonly hooks: SessionHooks
  private transport: { write(data: Uint8Array): boolean; close(): void } | null = null
  private stopped = false
  private streaming = false
  private silenceTimer: ReturnType<typeof setTimeout> | null = null
  private capTimer: ReturnType<typeof setTimeout> | null = null
  private retryTimer: ReturnType<typeof setTimeout> | null = null
  private watchdogTimer: ReturnType<typeof setTimeout> | null = null
  private decoder = new AdpcmDecoder()
  private frames = new FrameAccumulator()
  private chunks: Int16Array[] = []
  private samples = 0
  private frameSize: number | null = null
  private sampleRate = 16_000

  /**
   * @param open - opens a transport for each connection attempt.
   * @param hooks - what the host tells the page.
   */
  constructor(open: TransportOpener, hooks: SessionHooks) {
    this.open = open
    this.hooks = hooks
  }

  /** Begin connecting, and keep reconnecting until {@link stop}. */
  start(): void {
    this.stopped = false
    void this.connect()
  }

  /** Close the transport and stop reconnecting. */
  stop(): void {
    this.stopped = true
    this.clearTimers()
    try { this.transport?.close() } catch { /* already gone */ }
    this.transport = null
    this.hooks.onLink(false)
  }

  /** @returns whether a stream is being received right now. */
  get recording(): boolean {
    return this.streaming
  }

  /** @returns whether the capability exchange has completed. */
  get ready(): boolean {
    return this.frameSize !== null
  }

  /**
   * Connect once; on failure, schedule another attempt.
   * @returns after the attempt settles.
   */
  private async connect(): Promise<void> {
    if (this.stopped) return
    try {
      const transport = await this.open({ onFrame: (data) => { this.onFrame(data) } })
      if (this.stopped) { try { transport.close() } catch { /* gone */ } ; return }
      this.transport = transport
      // The link ending is the ordinary way a session finishes, not a failure:
      // the remote goes to sleep and takes its microphone with it. Waiting on it
      // is what makes the next press work without a restart.
      this.armWatchdog(transport)
      void transport.ended.then(() => {
        if (this.stopped) return
        // Already dropped: a refused write takes this path itself, and the link
        // has been reported down and the retry armed once. Reporting it twice
        // would make the page flicker through a disconnect that never happened.
        if (this.transport !== transport) return
        // Drop the transport first, so a late frame from the old link cannot be
        // decoded into the new episode.
        this.transport = null
        this.hooks.onLink(false)
        this.scheduleRetry()
      })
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
        this.dropTransport(transport)
        return
      }
      this.hooks.onLink(true)
    } catch {
      this.hooks.onLink(false)
      this.scheduleRetry()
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
  private dropTransport(transport: { close(): void }): void {
    if (this.transport === transport) this.transport = null
    try { transport.close() } catch { /* already gone */ }
    this.hooks.onLink(false)
    this.scheduleRetry()
  }

  /** Try again after {@link RETRY_MS}. */
  private scheduleRetry(): void {
    if (this.stopped || this.retryTimer !== null) return
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null
      void this.connect()
      // A fresh connection must re-state what the previous one negotiated.
      this.frameSize = null
    }, RETRY_MS)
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
  private armWatchdog(transport: { close(): void }): void {
    if (this.watchdogTimer !== null) clearTimeout(this.watchdogTimer)
    this.watchdogTimer = setTimeout(() => {
      this.watchdogTimer = null
      if (this.stopped || this.transport !== transport) return
      // Close it so the ended handler takes over and the retry path runs.
      try { transport.close() } catch { /* already gone */ }
    }, IDLE_WATCHDOG_MS)
  }

  /** Drop every pending timer; used by both stop paths. */
  private clearTimers(): void {
    if (this.silenceTimer !== null) clearTimeout(this.silenceTimer)
    if (this.capTimer !== null) clearTimeout(this.capTimer)
    if (this.retryTimer !== null) clearTimeout(this.retryTimer)
    if (this.watchdogTimer !== null) clearTimeout(this.watchdogTimer)
    this.silenceTimer = null
    this.capTimer = null
    this.retryTimer = null
    this.watchdogTimer = null
  }

  /**
   * Handle one notification.
   * @param data - the raw frame.
   */
  private onFrame(data: Uint8Array): void {
    if (this.stopped) return
    // Any frame proves the link still carries data, so the watchdog restarts.
    if (this.watchdogTimer !== null && this.transport !== null) this.armWatchdog(this.transport)
    if (this.frameSize === null) {
      const caps = parseCapabilities(data)
      if (caps !== null) {
        this.frameSize = caps.frameSize
        this.sampleRate = caps.sampleRate
        return
      }
    }
    if (classifyFrame(data, this.frameSize) === 'audio') {
      this.onAudio(data)
      return
    }
    const event = parseControl(data)
    if (event.kind === 'audio-start') {
      // The firmware announces every press. It also opens its own microphone,
      // so nothing is requested here: a host MIC_OPEN on this firmware only
      // races the stream it is already sending.
      this.begin()
      return
    }
    if (event.kind === 'audio-stop') {
      // A release, arriving about a second after the audio actually stopped.
      // Anything already collected is complete by now.
      this.finish('remote')
      return
    }
    if (event.kind === 'sync') this.decoder.reset(event.predictor, event.stepIndex)
  }

  /** Start a new episode: the firmware opened its own microphone. */
  private begin(): void {
    if (this.streaming) return
    this.streaming = true
    this.chunks = []
    this.samples = 0
    this.decoder = new AdpcmDecoder()
    this.frames.reset()
    this.capTimer = setTimeout(() => { this.finish('cap') }, MAX_EPISODE_MS)
    this.hooks.onStart()
  }

  /**
   * Append audio to the running episode.
   * @param data - encoded bytes.
   */
  private onAudio(data: Uint8Array): void {
    // Audio before a start frame would be a firmware oddity; adopting it
    // silently is better than dropping the first word of an utterance.
    if (!this.streaming) this.begin()
    if (this.frameSize === null) return
    if (this.silenceTimer !== null) clearTimeout(this.silenceTimer)
    this.silenceTimer = setTimeout(() => { this.finish('silence') }, SILENCE_MS)
    for (const frame of this.frames.append(data, this.frameSize)) {
      const pcm = this.decoder.decode(frame)
      this.chunks.push(pcm)
      this.samples += pcm.length
    }
  }

  /**
   * End the episode and hand over what arrived.
   * @param reason - why it ended.
   */
  private finish(reason: 'remote' | 'silence' | 'cap'): void {
    if (!this.streaming) return
    this.streaming = false
    if (this.silenceTimer !== null) clearTimeout(this.silenceTimer)
    if (this.capTimer !== null) clearTimeout(this.capTimer)
    this.silenceTimer = null
    this.capTimer = null
    const count = this.samples
    const merged = new Int16Array(count)
    let at = 0
    for (const chunk of this.chunks) { merged.set(chunk, at); at += chunk.length }
    this.chunks = []
    this.samples = 0
    this.frames.reset()
    // A tap produces no samples at all; handing the page an empty recording
    // would transcribe to nothing and look like a failure.
    if (count === 0) { this.hooks.onEmpty(); return }
    this.hooks.onCapture({
      wav: encodeWav(merged, this.sampleRate),
      seconds: count / this.sampleRate,
      reason,
    })
  }
}
