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
 *
 * ## What ends an episode
 *
 * Only the firmware's own audio-stop frame, or the link going away. There is
 * deliberately no silence timer and no length cap: a dictation lasts exactly as
 * long as the key is held, and a pause in the middle of a sentence is not a
 * stop. Measured on this firmware: the stop frame arrives about a second after
 * the last audio frame and carries no session id (two bytes, `00 02`), so which
 * press it belongs to can only be counted, never read.
 */
import { AdpcmDecoder, FrameAccumulator } from '../devices/adpcm.ts'
import { getCapabilitiesFrame, parseCapabilities, parseControl } from '../devices/atvv.ts'
import { classifyFrame } from '../devices/frame-classifier.ts'
import { encodeWav } from '../devices/wav.ts'

/**
 * How long a missing stop frame is remembered before its debt is written off.
 *
 * Every press costs exactly one stop frame, and the frame carries no session
 * id, so the only way to tell a late frame from a current one is to count the
 * presses whose frame has not arrived yet. Counting has one failure mode: a
 * frame the link really lost would swallow the next press's release, and that
 * episode would then never end. The firmware's input window is about a minute,
 * so no stop frame can legitimately arrive more than two minutes late; past
 * that the debt is a lost frame, and keeping it only costs the next press.
 *
 * This is not a recording limit. Recording itself has none.
 */
const OWED_CLEANUP_MS = 120_000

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

/** One finished utterance. */
export interface FinishedCapture {
  /** The press this audio belongs to; the page claims its recording by this. */
  readonly id: number
  readonly wav: Uint8Array
  readonly seconds: number
  /**
   * How the episode ended.
   *
   * `remote` is the firmware saying the key was released. `superseded` is the
   * next press arriving before this one's stop frame did: the audio is whole,
   * only the announcement was late. `ended` is the link going away first, and
   * it is the one reason that means the tail may be missing.
   */
  readonly reason: 'remote' | 'superseded' | 'ended'
}

/** What the session reports. */
export interface SessionHooks {
  /** The remote started streaming; `id` identifies this press. */
  readonly onStart: (id: number) => void
  /** An utterance ended and its audio is ready. */
  readonly onCapture: (capture: FinishedCapture) => void
  /** The press with `id` ended without audio worth transcribing. */
  readonly onEmpty: (id: number) => void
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
  /** The open episode's number, or null when the remote is not streaming. */
  private episode: number | null = null
  /** The firmware's own number for the open episode, as its start frame said. */
  private episodeSession = 0
  /** Presses whose stop frame has not arrived yet. */
  private owed = 0
  private owedTimer: ReturnType<typeof setTimeout> | null = null
  private retryTimer: ReturnType<typeof setTimeout> | null = null
  private watchdogTimer: ReturnType<typeof setTimeout> | null = null
  /** The last episode number handed out; it only ever grows. */
  private nextEpisode = 0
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
    // The owner is going away, so an episode still open has nobody left to
    // hand its audio to; keeping it would make a later start() inherit it.
    this.episode = null
    this.episodeSession = 0
    this.chunks = []
    this.samples = 0
    this.frames.reset()
    this.forgetOwed()
    this.hooks.onLink(false)
  }

  /** @returns whether a stream is being received right now. */
  get recording(): boolean {
    return this.episode !== null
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
        // The words already received are real, and this is the only stop this
        // episode will get: delivering it is what keeps a sleeping remote from
        // silently discarding the sentence it was holding.
        this.finish('ended')
        this.forgetOwed()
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
    if (this.owedTimer !== null) clearTimeout(this.owedTimer)
    if (this.retryTimer !== null) clearTimeout(this.retryTimer)
    if (this.watchdogTimer !== null) clearTimeout(this.watchdogTimer)
    this.owedTimer = null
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
      this.onPress(event.sessionId)
      return
    }
    if (event.kind === 'audio-stop') {
      this.onRelease()
      return
    }
    if (event.kind === 'sync') this.decoder.reset(event.predictor, event.stepIndex)
  }

  /**
   * The firmware says a press began.
   * @param sessionId - the number it gave this press.
   */
  private onPress(sessionId: number): void {
    if (this.episode !== null) {
      // Audio that arrived before its announcement opened the episode without
      // a number. This frame is that press's own announcement, so the number
      // is adopted rather than the first word split off into its own capture.
      if (this.episodeSession === 0) {
        this.episodeSession = sessionId
        return
      }
      // The firmware numbers its presses, and the Bluetooth stack is known to
      // deliver a notification twice (see the platform notes). A repeated
      // announcement of the press already open would otherwise end the
      // sentence mid-word, so the number is compared before splitting.
      if (sessionId !== 0 && sessionId === this.episodeSession) return

      // The previous release's stop frame has not arrived yet, and this press
      // is the one it used to cut in half. That earlier audio is complete — the
      // firmware stops sending at release — so hand it over now and remember
      // that one stop frame is still owed.
      this.finish('superseded')
      this.owe()
    }
    this.openEpisode(sessionId)
  }

  /**
   * The firmware says a press ended.
   *
   * The frame carries no session id, so the presses whose frame has not arrived
   * are counted rather than read: a frame that lands while one is owed belongs
   * to that earlier press and must not end the one being spoken now.
   */
  private onRelease(): void {
    if (this.owed > 0) {
      this.owed -= 1
      if (this.owed === 0) this.forgetOwed()
      return
    }
    this.finish('remote')
  }

  /**
   * Open the episode one press will fill.
   * @param sessionId - the firmware's number for this press, or 0 when unknown.
   */
  private openEpisode(sessionId: number): void {
    this.nextEpisode += 1
    this.episode = this.nextEpisode
    this.episodeSession = sessionId
    this.chunks = []
    this.samples = 0
    this.decoder = new AdpcmDecoder()
    this.frames.reset()
    // Without the capability reply every audio frame is dropped, and the page
    // is told a recording started that can never produce one. The reply is
    // requested once per connection and can be lost, so it is asked for again
    // at the press — the one moment the request is certainly relevant.
    if (this.frameSize === null) this.askCapabilities()
    this.hooks.onStart(this.episode)
  }

  /** Ask the firmware what it will send; a link that cannot be written ends itself. */
  private askCapabilities(): void {
    try { this.transport?.write(getCapabilitiesFrame()) } catch { /* the link ends itself */ }
  }

  /** Remember that one press's stop frame has not arrived. */
  private owe(): void {
    this.owed += 1
    // The window is restarted by the newest missing frame: a debt is only worth
    // keeping for as long as a frame could still be on its way.
    if (this.owedTimer !== null) clearTimeout(this.owedTimer)
    this.owedTimer = setTimeout(() => {
      this.owedTimer = null
      this.owed = 0
    }, OWED_CLEANUP_MS)
  }

  /** Drop every owed stop frame and its window. */
  private forgetOwed(): void {
    this.owed = 0
    if (this.owedTimer !== null) clearTimeout(this.owedTimer)
    this.owedTimer = null
  }

  /**
   * Append audio to the running episode.
   * @param data - encoded bytes.
   */
  private onAudio(data: Uint8Array): void {
    // Audio before a start frame would be a firmware oddity; adopting it
    // silently is better than dropping the first word of an utterance.
    if (this.episode === null) this.openEpisode(0)
    if (this.frameSize === null) return
    // No timer is touched here: audio arriving is not evidence of anything
    // except that the key is still held.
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
  private finish(reason: 'remote' | 'superseded' | 'ended'): void {
    const id = this.episode
    if (id === null) return
    this.episode = null
    this.episodeSession = 0
    const count = this.samples
    const merged = new Int16Array(count)
    let at = 0
    for (const chunk of this.chunks) { merged.set(chunk, at); at += chunk.length }
    this.chunks = []
    this.samples = 0
    this.frames.reset()
    // A tap produces no samples at all; handing the page an empty recording
    // would transcribe to nothing and look like a failure.
    if (count === 0) { this.hooks.onEmpty(id); return }
    this.hooks.onCapture({
      id,
      wav: encodeWav(merged, this.sampleRate),
      seconds: count / this.sampleRate,
      reason,
    })
  }
}
