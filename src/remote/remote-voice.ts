/**
 * One dictation taken from the remote's microphone.
 *
 * The browser cannot record it, so this asks the host, then hands the audio to
 * the same speech service the official button uses. Nothing about the
 * recognizer changes between microphones: only where the bytes came from.
 */
import { captureFromRemote, isCapture } from './remote-capture.ts'

/** The calls this path needs from the speech face. */
export interface SpeechFace {
  transcribe(request: { audioBase64: string }, signal: AbortSignal): Promise<{ text: string }>
}

/** Why a remote dictation produced no text. */
export type RemoteVoiceFailure =
  | 'busy'
  | 'unavailable'
  | 'timeout'
  | 'empty'
  | 'not-ready'
  | 'speech-failed'

/** One finished dictation. */
export interface Dictation {
  readonly text: string
  readonly seconds: number
  /**
   * How the audio stream ended, so a cut can be surfaced.
   *
   * `remote` is the firmware reporting the release. `ended` is the link
   * going away first, which means the end of the sentence may be missing.
   */
  readonly stopReason: string
}

/** What a caller may observe while a dictation runs. */
export interface DictationHooks {
  /**
   * The recording has been handed over: the remote is no longer listening.
   *
   * This is the moment the "recording" indication stops being true. It fires
   * before transcription, which can take seconds or never answer at all, and a
   * badge that outlived the recording would be describing something finished.
   */
  readonly onRecorded: () => void
}

/**
 * Record from the remote and transcribe the result.
 * @param speech - the official speech face, or null when it is not mounted.
 * @param signal - cancellation from the caller.
 * @param hooks - lifecycle notifications; optional so tests stay simple.
 * @param episode - the press to claim, as the host numbered it.
 * @returns the transcript, or why there is none.
 */
export async function dictateFromRemote(
  speech: SpeechFace | null,
  signal: AbortSignal,
  hooks: DictationHooks = { onRecorded: () => {} },
  episode = 0,
): Promise<Dictation | RemoteVoiceFailure> {
  if (speech === null) return 'not-ready'
  const capture = await captureFromRemote(signal, episode)
  // Whether audio arrived or the attempt failed, the remote has stopped by
  // here: the microphone is released and nothing is being recorded any more.
  hooks.onRecorded()
  if (!isCapture(capture)) return capture
  try {
    const transcript = await speech.transcribe({ audioBase64: capture.audioBase64 }, signal)
    const text = transcript.text.trim()
    // The recognizer answers with an empty string when it heard nothing usable;
    // reporting that as a failure keeps an empty insert from looking like a bug.
    if (text === '') return 'empty'
    return { text, seconds: capture.seconds, stopReason: capture.reason }
  } catch {
    return 'speech-failed'
  }
}

/**
 * Say what a failure means, in the plugin's own words.
 * @param failure - the reason a dictation produced nothing.
 * @returns a message suitable for the feedback row.
 */
export function describeFailure(failure: RemoteVoiceFailure): string {
  switch (failure) {
    case 'busy': return 'remote_mic_busy'
    case 'unavailable': return 'remote_mic_unavailable'
    case 'timeout': return 'remote_mic_timeout'
    case 'empty': return 'remote_mic_empty'
    case 'not-ready': return 'speech_not_ready'
    case 'speech-failed': return 'speech_failed'
  }
}
