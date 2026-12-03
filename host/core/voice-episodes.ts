/**
 * One press's audio, from the announcement to the capture.
 *
 * This is the whole meaning of a voice-key press, with no transport, no timer and
 * no I/O: frames go in, episodes come out. The measured firmware model lives in
 * `voice-firmware.ts`; this file only applies it.
 *
 * The rules, in order of how often they matter:
 *
 * 1. An episode starts on the press announcement — or on audio, when the firmware
 *    sends none — and ends on the stop frame, on the link ending, or on the next
 *    press. **Nothing is ended by the absence of data**: the customer measured
 *    continuous audio through three-second pauses and fifteen seconds of silence.
 * 2. On the reference firmware a stop frame carries no press number, so a stop
 *    that lands while a press is owed belongs to that earlier press. That is the
 *    only reason a stop frame is ever ignored.
 * 3. A press that arrives while an episode is open ends it: the audio already
 *    sent is complete, and the new press is what the user is speaking now.
 * 4. When a firmware does number its stop frames, correlation is exact and no
 *    debt is needed at all.
 */
import { AdpcmDecoder, FrameAccumulator } from '../devices/adpcm.ts'
import type { ControlEvent } from '../devices/atvv.ts'
import { encodeWav } from '../devices/wav.ts'
import type { FirmwareProfile } from './voice-firmware.ts'

/** Why an episode ended. */
export type EpisodeEnd =
  /** The firmware said the key was released. */
  | 'remote'
  /** The next press arrived before this one's stop frame; the audio is whole. */
  | 'superseded'
  /** The link went away first, so the tail may be missing. */
  | 'ended'

/** One finished utterance. */
export interface FinishedEpisode {
  /** The press this audio belongs to; the page claims its recording by this. */
  readonly id: number
  readonly wav: Uint8Array
  readonly seconds: number
  readonly reason: EpisodeEnd
}

/** What the state machine reports. */
export interface EpisodeSink {
  /** The remote started streaming; `id` identifies this press. */
  readonly onStart: (id: number) => void
  /** An utterance ended and its audio is ready. */
  readonly onCapture: (episode: FinishedEpisode) => void
  /** The press with `id` ended without audio worth transcribing. */
  readonly onEmpty: (id: number) => void
  /**
   * When the debt of missing stop frames should be written off, or null when
   * nothing is owed.
   *
   * The state machine owns the rule; the caller owns the timer. That split is
   * what keeps this file synchronous and testable without waiting two minutes.
   */
  readonly onDebtDeadline: (at: number | null) => void
}

/**
 * How long a stop frame the link really lost is remembered.
 *
 * Every press costs exactly one stop frame, and on the reference firmware the
 * frame carries no press number, so the way to tell a late frame from a current
 * one is to count the presses whose frame has not arrived. Counting has one
 * failure mode: a frame the link lost would swallow the next press's release, and
 * that episode would then never end. The firmware's input window is about a
 * minute, so no stop frame can legitimately be more than two minutes late; past
 * that the debt is a lost frame.
 *
 * This is not a recording limit. Recording has none.
 */
export const OWED_CLEANUP_MS = 120_000

/** One episode in progress. */
interface OpenEpisode {
  readonly id: number
  /** The firmware's number for this press, when it sent one. */
  session: number | null
  readonly chunks: Int16Array[]
  samples: number
}

/**
 * Turn a firmware's frames into numbered episodes.
 */
export class VoiceEpisodes {
  private readonly profile: FirmwareProfile
  private readonly sink: EpisodeSink
  private readonly now: () => number
  private frameSize: number | null = null
  private sampleRate = 16_000
  private decoder = new AdpcmDecoder()
  private frames = new FrameAccumulator()
  private episode: OpenEpisode | null = null
  private owed = 0
  private owedAt: number | null = null
  private nextId = 0

  /**
   * @param profile - the firmware this remote runs.
   * @param sink - where starts, captures, empties and the debt deadline go.
   * @param now - the clock, injected so a test can age the debt without waiting.
   */
  constructor(profile: FirmwareProfile, sink: EpisodeSink, now: () => number = Date.now) {
    this.profile = profile
    this.sink = sink
    this.now = now
  }

  /** @returns whether a press is being recorded right now. */
  get open(): boolean {
    return this.episode !== null
  }

  /** @returns how many presses are still owed their stop frame. */
  get owedStopFrames(): number {
    return this.owed
  }

  /**
   * Adopt the negotiated audio format.
   * @param frameSize - bytes per audio frame, or null when not negotiated yet.
   * @param sampleRate - samples per second of the decoded audio.
   */
  setCapabilities(frameSize: number | null, sampleRate: number): void {
    this.frameSize = frameSize
    this.sampleRate = sampleRate
  }

  /**
   * Handle one control frame.
   * @param event - the frame, already classified.
   */
  accept(event: ControlEvent): void {
    if (event.kind === 'audio-start') { this.press(event.sessionId); return }
    if (event.kind === 'audio-stop') { this.release(event.sessionId); return }
    if (event.kind === 'sync') this.decoder.reset(event.predictor, event.stepIndex)
  }

  /**
   * Append one audio notification.
   * @param data - encoded bytes.
   */
  audio(data: Uint8Array): void {
    // Audio before an announcement is a firmware oddity; adopting it silently is
    // better than dropping the first word of an utterance.
    if (this.episode === null) this.startEpisode(null)
    const episode = this.episode
    if (episode === null || this.frameSize === null) return
    for (const frame of this.frames.append(data, this.frameSize)) {
      const pcm = this.decoder.decode(frame)
      episode.chunks.push(pcm)
      episode.samples += pcm.length
    }
  }

  /** The link is gone: hand over what arrived, and forget the debt. */
  linkEnded(): void {
    this.close('ended')
    this.clearDebt()
  }

  /** The debt deadline passed: write the missing stop frames off. */
  expireDebt(): void {
    this.clearDebt()
  }

  /**
   * Forget everything without reporting it; used when the session stops.
   */
  reset(): void {
    this.episode = null
    this.decoder = new AdpcmDecoder()
    this.frames.reset()
    this.clearDebt()
  }

  /**
   * The firmware says a press began.
   * @param session - its number for the press, or null when it sent none.
   */
  private press(session: number | null): void {
    const current = this.episode
    if (current !== null) {
      // Audio that arrived before its announcement opened the episode without a
      // number; this frame is that press's own announcement, so the number is
      // adopted rather than the first word split off into its own capture.
      if (current.session === null) { current.session = session; return }
      // A duplicated notification would otherwise end the sentence mid-word.
      if (session !== null && session === current.session) return
      this.close('superseded')
      // A numbered stop frame needs no counting: it names the press it ends.
      if (this.profile.control.stopEpisodeOffset === null) this.owe()
    }
    this.startEpisode(session)
  }

  /**
   * The firmware says a press ended.
   * @param session - the press it names, or null when the frame carries none.
   */
  private release(session: number | null): void {
    const current = this.episode
    if (session !== null) {
      if (current === null) return
      // A numbered stop is trustworthy: if it names another press, it is not
      // this one's. An episode opened by stray audio has no number to compare,
      // so it takes the frame rather than hanging.
      if (current.session !== null && current.session !== session) return
      this.close('remote')
      return
    }
    if (this.owed > 0) {
      this.owed -= 1
      this.emitDeadline()
      return
    }
    this.close('remote')
  }

  /**
   * Start recording a press.
   * @param session - the firmware's number for it, or null.
   */
  private startEpisode(session: number | null): void {
    this.nextId += 1
    this.episode = { id: this.nextId, session, chunks: [], samples: 0 }
    this.decoder = new AdpcmDecoder()
    this.frames.reset()
    this.sink.onStart(this.nextId)
  }

  /**
   * End the open episode and hand over what arrived.
   * @param reason - why it ended.
   */
  private close(reason: EpisodeEnd): void {
    const episode = this.episode
    if (episode === null) return
    this.episode = null
    const count = episode.samples
    const merged = new Int16Array(count)
    let at = 0
    for (const chunk of episode.chunks) { merged.set(chunk, at); at += chunk.length }
    this.frames.reset()
    // A tap produces no samples at all; handing the page an empty recording would
    // transcribe to nothing and look like a failure.
    if (count === 0) { this.sink.onEmpty(episode.id); return }
    this.sink.onCapture({
      id: episode.id,
      wav: encodeWav(merged, this.sampleRate),
      seconds: count / this.sampleRate,
      reason,
    })
  }

  /** Remember that one press's stop frame has not arrived. */
  private owe(): void {
    this.owed += 1
    this.owedAt = this.now()
    this.emitDeadline()
  }

  /** Drop every owed stop frame. */
  private clearDebt(): void {
    this.owed = 0
    this.owedAt = null
    this.emitDeadline()
  }

  /** Tell the caller when the debt should be written off, if it is owed. */
  private emitDeadline(): void {
    this.sink.onDebtDeadline(this.owed > 0 && this.owedAt !== null ? this.owedAt + OWED_CLEANUP_MS : null)
  }
}
