/**
 * The host's serial transcription queue.
 *
 * The audio never leaves this process any more: the listener owns it, so the
 * recognizer runs next to it. What the page needs is the sentence, and the page
 * cannot be trusted to ask in the right order — it is a UI that can be reloaded,
 * duplicated in another tab, or slow to answer — so the order is fixed here: one
 * press is transcribed at a time, first in first out, and the words therefore
 * leave in the order the key was pressed.
 *
 * A local recognizer is a model loaded in a worker process, and after a restart
 * it is not ready yet. The first press of the day therefore waits — for as long
 * as the model takes, which is not a duration this file may guess. It follows
 * the provider's own state instead: a recognizer that is loading is asked to
 * start, and queued until it says it is ready. Reporting a load as a failure was
 * wrong in a visible way — the page said nothing, and the words turned up much
 * later, after the user had already given up and repeated themselves.
 *
 * The speech service is reached through its own name rather than declared as an
 * injected dependency. That is deliberate: a profile without a speech plugin has
 * no recognizer, and a hard dependency would keep this plugin — including the
 * keys, which have nothing to do with speech — from mounting at all. A missing
 * service is a reported failure instead.
 *
 * Only the shape this file uses is typed here, so the plugin keeps its promise
 * of declaring no runtime dependency on an official package: an upgrade that
 * changes the recognizer's signature only has to change {@link SpeechFace}.
 */
import type { TranscribingPhase, TranscriptFailure } from '../../shared/protocol.ts'
import type { FinishedCapture } from './voice-session.ts'
import { unrefTimeout } from './timers.ts'

/**
 * One recognizer in the service's snapshot.
 *
 * The shape is taken from the producer rather than assumed:
 * `snapshot()` spreads `provider.info` and adds `preparation` —
 * `speech-to-text/src/index.ts:143` (compiled: `lib/index.js:135`) — and the
 * view type extends the info type — `speech-to-text/src/types.ts:65`. So `id`
 * sits at the top level and `preparation` is always present. Reading `info.id`
 * here is what crashed the host once; it is written down so the next reader does
 * not have to rediscover it.
 */
export interface SpeechProviderView {
  readonly id: string
  readonly preparation: { readonly phase: string }
}

/** The part of the service's snapshot this file reads. */
export interface SpeechSnapshotView {
  readonly providers: readonly SpeechProviderView[]
  readonly selection: { readonly providerId: string }
}

/** The few methods this file needs from the host's speech service. */
export interface SpeechFace {
  /** Pin a provider for one recording; throws when none is usable. */
  resolve(request: { audio: Uint8Array }): unknown
  /** Recognize one pinned recording. */
  transcribe(spec: unknown, signal: AbortSignal): Promise<{ text: string }>
  /** Readiness of every registered recognizer; absent on a service without one. */
  snapshot?(): SpeechSnapshotView
  /** Start loading one recognizer; joins a load already running. */
  prepare?(id: string): void
}

/** What one outcome is reported to. */
export interface TranscriberSink {
  /** The recognizer produced words. */
  text(capture: FinishedCapture, text: string): void
  /** The press produced no words, and why. */
  failed(capture: FinishedCapture, reason: TranscriptFailure): void
  /**
   * This press moved from waiting to working.
   *
   * Sent for every press, not only one that actually waited: a press queued
   * behind another was told "waking" when it ended, and its badge would
   * otherwise stay on that word while the model had long been up.
   */
  phase?(capture: FinishedCapture, phase: TranscribingPhase): void
}

/**
 * How long one transcription may take.
 *
 * Far longer than recognition needs, so it only ever fires on a request that has
 * stopped making progress. It deliberately does not cover loading the model:
 * that is a download or a disk read whose duration this file cannot know, and
 * the provider reports its own failure if it fails.
 */
const DEFAULT_TIMEOUT_MS = 90_000

/** How often a loading recognizer is asked whether it is ready yet. */
const READY_POLL_MS = 250

/**
 * Wait this long.
 * @param ms - milliseconds.
 * @returns after the delay.
 */
function delay(ms: number): Promise<void> {
  // Unreferenced on purpose: waiting for a model must never be the reason a host
  // cannot shut down.
  return new Promise<void>(resolve => {
    unrefTimeout(resolve, ms)
  })
}

/** One serial queue of finished recordings waiting for words. */
export class Transcriber {
  /** The speech service, resolved per press because it may mount later. */
  private readonly service: () => SpeechFace | undefined
  /** Where outcomes go. */
  private readonly sink: TranscriberSink
  /** How long one transcription may take. */
  private readonly timeoutMs: number
  /** Recordings waiting their turn, oldest first. */
  private readonly queue: { readonly capture: FinishedCapture; readonly waking: boolean }[] = []
  /** Whether the queue is being drained right now. */
  private draining = false
  /**
   * Which session the queue belongs to.
   *
   * Incremented by {@link clear}. A transcription still running when it changes
   * belongs to a session nobody is listening to any more, so its outcome —
   * including the abort it is about to throw — must not reach the sink. Without
   * this, choosing another remote would report the old one's timeout.
   */
  private generation = 0
  /** The cancellation handle of the transcription in flight, if any. */
  private active: AbortController | null = null

  /**
   * @param service - resolves the host's speech service, or undefined.
   * @param sink - where a transcript or a failure goes.
   * @param timeoutMs - how long one transcription may take.
   */
  constructor(
    service: () => SpeechFace | undefined,
    sink: TranscriberSink,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  ) {
    this.service = service
    this.sink = sink
    this.timeoutMs = timeoutMs
  }

  /**
   * Queue one finished recording.
   * @param capture - the utterance whose audio is to be transcribed.
   * @param waking - whether the page was told this press is waiting for a model.
   */
  enqueue(capture: FinishedCapture, waking = false): void {
    this.queue.push({ capture, waking })
    void this.drain()
  }

  /**
   * Drop the queue and cancel the transcription in flight.
   *
   * Nothing is reported for what is dropped: the caller is ending the session,
   * so there is no page left that could act on an answer. The queue stays usable
   * afterwards, because a new session starts on the same instance.
   */
  clear(): void {
    this.generation += 1
    this.queue.length = 0
    const active = this.active
    this.active = null
    try {
      active?.abort()
    } catch {
      // An abort that itself throws has already released the request.
    }
  }

  /** Transcribe queued recordings one at a time. */
  private async drain(): Promise<void> {
    if (this.draining) return
    this.draining = true
    try {
      while (this.queue.length > 0) {
        const entry = this.queue.shift()
        if (entry === undefined) return
        // The generation is read when the work starts, not when it is queued: a
        // clear between the two must silence this capture.
        try {
          await this.run(entry.capture, entry.waking, this.generation)
        } catch (error) {
          // This queue is fed from a Bluetooth frame handler, where a throw
          // becomes a fatal host failure: one bad press must cost one press, not
          // the whole process.
          console.warn(
            `[g9n9n-remote] transcription failed unexpectedly: ${error instanceof Error ? error.message : String(error)}`,
          )
        }
      }
    } finally {
      this.draining = false
    }
  }

  /**
   * Transcribe one recording and report what happened.
   * @param capture - the utterance to recognize.
   * @param waking - whether the page is showing "waking" for this press.
   * @param generation - the session this work belongs to.
   */
  private async run(capture: FinishedCapture, waking: boolean, generation: number): Promise<void> {
    const alive = (): boolean => generation === this.generation
    let service: SpeechFace | undefined
    try {
      service = this.service()
    } catch {
      service = undefined
    }
    if (service === undefined) {
      if (alive()) this.sink.failed(capture, 'unavailable')
      return
    }

    // The model behind a local recognizer may still be loading. Waiting is the
    // behaviour the page describes: it says "waking", and the words arrive when
    // the model is up instead of being reported as a failure nobody can see.
    const usable = await this.ensureReady(service, alive)
    if (!alive()) return
    if (!usable) {
      this.sink.failed(capture, 'not-ready')
      return
    }
    // Only a press the page is showing as waiting needs to be told the wait is
    // over; one that was announced as recognizing already says so.
    if (waking) this.sink.phase?.(capture, 'recognizing')

    let spec: unknown
    try {
      spec = service.resolve({ audio: capture.wav })
    } catch {
      // No provider is registered yet, or the remembered one is gone. That is a
      // recognizer that is not ready, not a recording that failed.
      this.sink.failed(capture, 'not-ready')
      return
    }
    if (!alive()) return

    const controller = new AbortController()
    this.active = controller
    // Also unreferenced: a request in flight must not hold the process open.
    const deadline = unrefTimeout(() => {
      controller.abort(new Error('transcription deadline'))
    }, this.timeoutMs)
    try {
      const result = await service.transcribe(spec, controller.signal)
      if (!alive()) return
      const text = typeof result?.text === 'string' ? result.text.trim() : ''
      // The recognizer answers with an empty string when it heard nothing usable;
      // reporting that apart keeps an empty insert from looking like a bug.
      if (text === '') {
        this.sink.failed(capture, 'empty')
        return
      }
      this.sink.text(capture, text)
    } catch (error) {
      if (!alive()) return
      this.sink.failed(capture, this.reasonOf(error, controller.signal))
    } finally {
      clearTimeout(deadline)
      if (this.active === controller) this.active = null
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
  private async ensureReady(service: SpeechFace, alive: () => boolean): Promise<boolean> {
    const read = service.snapshot
    const start = service.prepare
    // A service without a readiness surface is assumed ready: the transcription
    // call reports what went wrong, and guessing here would add a second source
    // of truth about the same thing.
    if (typeof read !== 'function' || typeof start !== 'function') return true
    let asked = false
    while (alive()) {
      let view: SpeechSnapshotView | undefined
      try {
        view = read.call(service)
      } catch {
        return true
      }
      const id = view?.selection?.providerId
      const provider = view?.providers?.find(item => item?.id === id)
      // A provider missing from the roster, or one whose preparation step is
      // absent, is treated as ready: `resolve()` is the authority on whether a
      // recognizer can be used, and it reports `not-ready` when it cannot.
      const phase = provider?.preparation?.phase ?? 'ready'
      if (phase === 'ready' || phase === 'standby') return true
      // Terminal states cannot be waited out; the page needs a sentence, not a
      // badge that never moves.
      if (phase === 'failed' || phase === 'unavailable' || phase === 'cancelled') return false
      if (!asked) {
        asked = true
        try {
          start.call(service, id)
        } catch {
          return false
        }
      }
      await delay(READY_POLL_MS)
    }
    return false
  }

  /**
   * Classify one thrown transcription.
   * @param error - what the service threw.
   * @param signal - the deadline signal handed to it.
   * @returns the failure the page is told about.
   */
  private reasonOf(error: unknown, signal: AbortSignal): TranscriptFailure {
    // Our own deadline is the one case where the caller can say whose fault it
    // was without reading the provider's message.
    if (signal.aborted) return 'timeout'
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? (error as { code?: unknown }).code
        : undefined
    // The recognizer exists but cannot serve this request yet: a provider that
    // withdrew, or a model that turned out unusable. Telling the user to check
    // the service is more useful than "recognition failed".
    if (code === 'service-unavailable') return 'not-ready'
    return 'failed'
  }
}
