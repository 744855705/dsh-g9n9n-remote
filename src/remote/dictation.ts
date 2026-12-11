/**
 * The remote's dictation, wired to the page.
 *
 * The host records and recognizes; this asks for the words and puts them where
 * the caret was when the key went down. Two rules live here, and both are about
 * ordering rather than about the recognizer:
 *
 * - Words are taken off the host in the order the presses happened. Waiting for
 *   one press and inserting its text is a round trip; several of them at once can
 *   come back in any order, and the loser of that race would write the second
 *   sentence in front of the first. So claims run one after another down a single
 *   chain, which is what makes the text read in the order it was spoken.
 * - The badge describes the newest press. A delayed success for an earlier press
 *   must not clear a badge that is reporting the recording happening now, or the
 *   user watches the indicator disappear while the microphone is still live.
 *
 * The badge itself is owned by `remote-indicator.ts`: showing it twice updates
 * it, and teardown clears it by name, so a caller that is torn down mid-press
 * cannot leave a node behind.
 */
import type { TranscribingPhase, TranscriptFailure } from '../../shared/protocol.ts'
import type { InsertionSpan } from '../input/insertion.ts'
import { insertTranscript } from '../input/insertion.ts'
import { clearRecording, showRecording } from './remote-indicator.ts'
import { claimText } from './remote-text.ts'

/** What the page must supply. */
export interface DictationDeps {
  /** Translate a locale key. */
  readonly t: (key: string) => string
  /** Where a transcript belongs, or null when nowhere can take it. */
  readonly span: () => InsertionSpan | null
  /** Record one outcome for diagnostics. */
  readonly record: (level: 'info' | 'error', key: string) => void
  /** Show a notice to the user. */
  readonly notify: (level: 'info' | 'error', key: string) => void
}

/**
 * How long one claim may take.
 *
 * Claiming is a local request for data that already exists, so this only ever
 * fires when the host is gone. It exists because claims are serialized: a claim
 * that never settled would hold every later sentence behind it.
 */
const CLAIM_TIMEOUT_MS = 10_000

/**
 * The locale key for one failure.
 * @param reason - what the host reported.
 * @returns the key of a sentence to show.
 */
function keyOf(reason: TranscriptFailure): string {
  switch (reason) {
    case 'unavailable':
      return 'speech_missing'
    case 'not-ready':
      return 'speech_not_ready'
    case 'empty':
      return 'remote_mic_empty'
    case 'timeout':
      return 'remote_mic_timeout'
    case 'failed':
      return 'speech_failed'
  }
}

/**
 * A deadline for one claim, when the runtime can make one.
 * @returns a signal that aborts after {@link CLAIM_TIMEOUT_MS}, or undefined.
 */
function claimDeadline(): AbortSignal | undefined {
  try {
    return typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(CLAIM_TIMEOUT_MS)
      : undefined
  } catch {
    return undefined
  }
}

/**
 * Start receiving the remote's dictation.
 * @param deps - what the page supplies.
 * @returns how to report each step of a press, and how to tear down.
 */
export function createDictation(deps: DictationDeps): {
  voice(episode: number): void
  transcribing(episode: number, phase?: TranscribingPhase): void
  empty(episode: number): void
  failed(episode: number, reason: TranscriptFailure): void
  ready(episode: number): void
  stop(): void
} {
  const { t, span, record, notify } = deps
  /** The caret each press belongs to, captured when the key went down. */
  const spans = new Map<number, InsertionSpan | null>()
  /** Presses whose claim is queued or running, so a repeated notice is harmless. */
  const inFlight = new Set<number>()
  /** The newest press this page has heard about. */
  let latest = 0
  /** Whether the owner has gone away; an answer after that is nobody's. */
  let stopped = false
  /** Claims, in press order: each waits for the one before it. */
  let chain: Promise<void> = Promise.resolve()

  /**
   * Say something once, to diagnostics and to the user.
   * @param level - whether it is a failure.
   * @param key - the locale key of the sentence.
   */
  const say = (level: 'info' | 'error', key: string): void => {
    record(level, key)
    notify(level, key)
  }

  /**
   * Claim one press's text and insert it.
   * @param episode - the press to claim.
   * @param replayed - whether this page never saw the press itself.
   */
  const deliver = async (episode: number, replayed: boolean): Promise<void> => {
    try {
      if (stopped) return
      const claimed = await claimText(episode, claimDeadline())
      if (stopped) return
      // Already taken, or older than the age limit. Either way there is nothing
      // to say: the sentence either went into another page or is gone on purpose.
      if (claimed === 'not-ready') return
      if (claimed === 'unavailable') {
        say('error', 'remote_dictation_failed')
        return
      }
      // A caret captured at the start is where the words belong, even if the
      // user has moved since. Null means no field was focused, and the inserter
      // then looks for one itself.
      const target = spans.get(episode) ?? null
      let inserted = false
      try {
        inserted = insertTranscript(claimed.text, target)
      } catch {
        // The inserter touches the document; a page without one is a failed
        // insert rather than a broken queue.
        inserted = false
      }
      if (!inserted) {
        say('error', 'remote_insert_failed')
        return
      }
      // The words already received are real, but a link that ended mid-sentence
      // means the tail may be missing, and saying so is more honest than silence.
      if (claimed.reason === 'ended') say('info', 'remote_link_lost')
      // This press happened while the page was not listening — a reload, a
      // reconnecting stream. Inserting is still right (the words are real), but
      // doing it silently is what makes them look like they appeared from
      // nowhere, so the page says where they came from.
      if (replayed) say('info', 'remote_replay')
    } finally {
      spans.delete(episode)
      inFlight.delete(episode)
    }
  }

  return {
    /**
     * The remote started recording this press.
     * @param episode - the press's number.
     */
    voice(episode: number): void {
      latest = episode
      // Resolved now, not at insertion time: by then the caret may have moved,
      // and a transcript belongs where the key was pressed.
      spans.set(episode, span())
      showRecording(t('remote_recording'), 'recording')
    },

    /**
     * The recording ended and the host is recognizing it.
     * @param episode - the press's number.
     * @param phase - whether the recognizer is still loading or working.
     */
    transcribing(episode: number, phase?: TranscribingPhase): void {
      // An older press must not overwrite the badge of a newer one that is
      // recording right now.
      if (episode !== latest) return
      const waking = phase === 'waking'
      showRecording(t(waking ? 'remote_waking' : 'remote_transcribing'), 'transcribing')
    },

    /**
     * The press carried no audio.
     * @param episode - the press's number.
     */
    empty(episode: number): void {
      if (episode === latest) clearRecording()
      spans.delete(episode)
      // A tap — and the extra empty press this firmware emits right after a real
      // one — is not worth a message: the badge has already gone, and the words
      // of the press that did speak are on their way. Only diagnostics keep it.
      record('info', 'remote_mic_empty')
    },

    /**
     * The host produced no words, and said why.
     * @param episode - the press's number.
     * @param reason - why it produced none.
     */
    failed(episode: number, reason: TranscriptFailure): void {
      if (episode === latest) clearRecording()
      spans.delete(episode)
      // Silence is the common case for a silent press; reporting it as an error
      // would make the ordinary way of missing a word look like a fault.
      say(reason === 'empty' ? 'info' : 'error', keyOf(reason))
    },

    /**
     * The words are ready to be claimed.
     * @param episode - the press whose text is waiting.
     */
    ready(episode: number): void {
      if (inFlight.has(episode)) return
      // A press this page never saw is one that happened while the stream was
      // down; its words are being replayed rather than delivered.
      const replayed = !spans.has(episode)
      inFlight.add(episode)
      if (episode === latest) clearRecording()
      // Appending rather than starting keeps the order of the presses, which is
      // the only ordering the user can see.
      chain = chain.then(() => deliver(episode, replayed)).catch(() => {})
    },

    /** Abandon everything: the owner is going away. */
    stop(): void {
      stopped = true
      clearRecording()
      spans.clear()
      inFlight.clear()
    },
  }
}
