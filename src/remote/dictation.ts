/**
 * The remote's dictation, wired to the page.
 *
 * The host hears the remote and streams what it heard; this decides when to ask
 * for the words and where to put them. It is a state machine with one episode at
 * a time — a second press while a transcript is in flight would race the first
 * for the same caret — so it lives on its own rather than inside the composition
 * root, where it was the one part of the wiring that could not be read in
 * isolation.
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
 * Start listening for one utterance.
 *
 * The host already has the audio by the time this is called: the remote's
 * microphone streams to it directly, so asking for it means claiming the result
 * rather than opening anything here.
 * @param deps - what the page supplies.
 * @returns how to start one, and how to abandon whatever is running.
 */
export function createDictation(deps: DictationDeps): {
  start: () => void
  stop: () => void
} {
  const { t, speech, span, record, notify } = deps
  let running = false
  let cancel: (() => void) | null = null
  let hideBadge: (() => void) | null = null

  /**
   * Ask for the utterance the host just captured.
   */
  const start = (): void => {
    // One episode at a time: a second press during a transcript would race the
    // first for the caret, and the loser would write over the winner.
    if (running) return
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
    }, own.signal).finally(() => {
      running = false
      cancel = null
      hideBadge?.()
      hideBadge = null
    })
  }

  return {
    start,
    /**
     * Abandon the current episode and take the badge down.
     *
     * Called when the plugin unloads: a recording that outlived its owner would
     * leave a badge claiming the remote is listening to nothing.
     */
    stop: () => {
      cancel?.()
      clearRecording()
    },
  }
}


