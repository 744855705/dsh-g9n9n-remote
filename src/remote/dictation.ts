/**
 * The remote's dictation, wired to the page.
 *
 * The host hears the remote and streams what it heard; this decides when to ask
 * for the words and where to put them. Transcripts run one at a time — a second
 * press while a transcript is in flight would race the first for the same caret,
 * and the loser would write over the winner — but no press may be dropped: its
 * audio is already recorded on the host, and a press the page ignored was handed
 * to the next sentence instead. So presses queue and run in order, and every
 * request names the press it belongs to.
 */
import type { InsertionSpan } from '../input/insertion.ts'
import { runRemoteDictation } from './remote-trigger.ts'
import { clearRecording, showRecording } from './remote-indicator.ts'

/** What the page must supply. */
export interface DictationDeps {
  /** Translate a locale key. */
  readonly t: (key: string) => string
  /** The speech service the host exposes. */
  readonly speech: {
    transcribe(
      request: { audioBase64: string },
      signal: AbortSignal,
    ): Promise<unknown>
  }
  /** Where a finished transcript goes, or null when nowhere can take it. */
  readonly span: () => InsertionSpan | null
  /** Record one outcome for diagnostics. */
  readonly record: (level: 'info' | 'error', key: string) => void
  /** Show a notice to the user. */
  readonly notify: (level: 'info' | 'error', key: string) => void
}

/**
 * Start listening for presses.
 *
 * The host already has the audio by the time this is called: the remote's
 * microphone streams to it directly, so asking for it means claiming the result
 * rather than opening anything here.
 * @param deps - what the page supplies.
 * @returns how to take one press, and how to abandon whatever is running.
 */
export function createDictation(deps: DictationDeps): {
  start: (episode?: number) => void
  stop: () => void
} {
  const { t, speech, span, record, notify } = deps
  /** Presses still to be claimed, oldest first. */
  const queue: number[] = []
  let running = false
  let cancel: (() => void) | null = null
  let hideBadge: (() => void) | null = null

  /**
   * Claim and transcribe the oldest queued press.
   *
   * Re-entrant by design: the tail of one dictation calls it again, so a press
   * that arrived while the recognizer was thinking is served next rather than
   * forgotten.
   */
  const pump = (): void => {
    if (running) return
    const episode = queue.shift()
    if (episode === undefined) return
    running = true
    const own = new AbortController()
    cancel = () => { own.abort() }

    // The badge is the only sign the remote is listening: its audio never reaches
    // the browser, so the official capture row cannot show it.
    hideBadge = showRecording(t('remote_recording'), 'recording')

    void runRemoteDictation({
      speech: () => ({
        transcribe: async (request: { audioBase64: string }, signal: AbortSignal) => {
          const result = await speech.transcribe(request, signal)
          // The host answers with an envelope; the caller wants the value.
          if (result !== null && typeof result === 'object' && 'ok' in result) {
            if ((result as { ok: boolean }).ok !== true) throw new Error('speech refused')
            return (result as unknown as { value: { text: string } }).value
          }
          return result as { text: string }
        },
      }),
      span,
      // Recording is over the moment the audio is handed over. Swapping the badge
      // here is what keeps "listening" from outliving the recording when the
      // recognizer is slow or never answers.
      onRecorded: () => {
        hideBadge?.()
        hideBadge = showRecording(t('remote_transcribing'), 'transcribing')
      },
      notify: (level, key) => { record(level, key); notify(level, key) },
      say: key => t(key),
      abort: () => { own.abort() },
    }, own.signal, episode).finally(() => {
      running = false
      cancel = null
      hideBadge?.()
      hideBadge = null
      pump()
    })
  }

  return {
    /**
     * Take one press.
     *
     * Called for every press the host announces, including one that arrives
     * while the previous transcript is still running: the recording is already
     * being made, so dropping the press here would lose it.
     * @param episode - the press's number, for claiming its recording.
     */
    start: (episode = 0) => {
      queue.push(episode)
      pump()
    },
    /**
     * Abandon every pending press and take the badge down.
     *
     * Called when the plugin unloads: a recording that outlived its owner would
     * leave a badge claiming the remote is listening to nothing.
     */
    stop: () => {
      queue.length = 0
      cancel?.()
      clearRecording()
    },
  }
}
