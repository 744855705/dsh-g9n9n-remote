/**
 * The remote's voice key, as a trigger.
 *
 * The browser never sees this key. Its only job here is to ask the host for a
 * recording at the right moment and to route the result the way the keyboard
 * trigger already routes: into whichever field currently takes dictation.
 *
 * Hold-to-talk is the default because the hardware reports press and release as
 * separate HID reports; a click-to-toggle mode would have to invent a stop edge
 * that the remote does not send when its own key is released mid-silence.
 */
import { note, report } from '../core/diagnostics.ts'
import { insertTranscript, type InsertionSpan } from '../input/insertion.ts'
import { describeFailure, dictateFromRemote, type SpeechFace } from './remote-voice.ts'

/** How the voice key behaves. */
export type VoiceKeyMode = 'hold' | 'toggle'

/**
 * How long a dictation may take before it is abandoned.
 *
 * The page locks the voice key while a dictation runs, so a recognizer that
 * never answers would leave the remote unable to start another one — a silent
 * failure that looks like the hardware stopped working. The wait is far longer
 * than a normal transcription, so this only ever fires on a stuck request.
 */
const DICTATION_TIMEOUT_MS = 90_000

/** What the host reports about the remote. */
export interface RemoteHealth {
  readonly connected: boolean
  readonly address: string | null
  readonly battery: number | null
}

/** Everything a remote dictation needs from the page. */
export interface RemoteDictationHooks {
  /** The official speech face, resolved lazily because it may mount later. */
  readonly speech: () => SpeechFace | null
  /**
   * The recording ended and the words are being transcribed.
   *
   * Recording and recognition are different waits, and a page that showed one
   * indication for both would keep saying "listening" long after the remote
   * stopped. The caller swaps its indication here.
   */
  readonly onRecorded: () => void
  /** The field the transcript belongs to, captured when the key was pressed. */
  readonly span: () => InsertionSpan | null
  /** Where a failure message goes. */
  readonly notify: (level: 'info' | 'error', text: string) => void
  /** Cancel a dictation that has stopped making progress. */
  readonly abort: () => void
  /** Message text for a failure key. */
  readonly say: (key: string) => string
}

/**
 * Run one remote dictation and insert what it produced.
 * @param hooks - the page face above.
 * @param signal - cancellation from the page.
 * @param episode - the press this dictation belongs to, as the host numbered it.
 * @returns after the transcript was inserted or the failure was reported.
 */
export async function runRemoteDictation(
  hooks: RemoteDictationHooks,
  signal: AbortSignal,
  episode = 0,
): Promise<void> {
  // Capture the target before recording: by the end the caret may have moved,
  // and a transcript belongs where the key was pressed.
  const span = hooks.span()
  note({ remoteDictation: { started: true } })
  try {
    // A recognizer that stops answering must not hold the voice key hostage.
    const guard = setTimeout(() => { hooks.abort() }, DICTATION_TIMEOUT_MS)
    let result: Awaited<ReturnType<typeof dictateFromRemote>>
    try {
      result = await dictateFromRemote(hooks.speech(), signal, { onRecorded: hooks.onRecorded }, episode)
    } finally {
      clearTimeout(guard)
    }
    if (typeof result === 'string') {
      note({ remoteDictation: { failure: result } })
      // `empty` is the common case for a silent press; saying nothing learned
      // nothing, so it is reported rather than swallowed.
      hooks.notify(result === 'empty' ? 'info' : 'error', hooks.say(describeFailure(result)))
      return
    }
    let inserted = false
    try {
      inserted = insertTranscript(result.text, span)
    } catch (error) {
      // The inserter touches the document; a page without one is a bug worth
      // logging rather than a generic "insert failed".
      report('remote-dictation:insert', error)
    }
    if (!inserted) {
      hooks.notify('error', hooks.say('remote_insert_failed'))
      return
    }
    // A stream whose link ended mid-sentence is worth stating: the words
    // already received are real, but the tail may be gone.
    if (result.stopReason === 'ended') hooks.notify('info', hooks.say('remote_link_lost'))
    note({ remoteDictation: { inserted: result.text.length, seconds: result.seconds, stop: result.stopReason } })
  } catch (error) {
    report('remote-dictation', error)
    hooks.notify('error', hooks.say('remote_dictation_failed'))
  }
}
