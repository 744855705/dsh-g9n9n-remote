/**
 * Asking the host for one recording from the remote.
 *
 * The remote's microphone is a vendor GATT characteristic, unreachable from a
 * page. The host armed it and returns canonical WAV; this turns that into the
 * same shape the speech service already accepts, so both microphones share
 * one transcription path.
 */

/** Where the host serves the capture route. */
export const CAPTURE_URL = '/g9n9n-remote/capture'

/** What the host answers with. */
interface CaptureReply {
  readonly ok: boolean
  readonly audioBase64?: string
  readonly seconds?: number
  readonly reason?: string
  readonly detail?: string
}

/** Why a remote capture produced no audio. */
export type RemoteCaptureFailure = 'busy' | 'unavailable' | 'timeout' | 'empty'

/** One finished remote utterance. */
export interface RemoteCapture {
  readonly audioBase64: string
  readonly seconds: number
  /**
   * Why the stream ended: `remote` is the firmware reporting the release,
   * `superseded` is the next press arriving first (the audio is still whole),
   * and `ended` means the link went away, so the tail may be missing.
   */
  readonly reason: string
}

/**
 * Ask the host for one press's recording.
 *
 * The request names the press: the host may still be holding a recording from
 * an earlier one, and an unnamed request would be given that instead of the
 * sentence just spoken. A press of 0 asks for whichever finishes next.
 * @param signal - cancellation from the caller.
 * @param episode - the press being claimed, as the host numbered it.
 * @returns the recording, or why there is none.
 */
export async function captureFromRemote(
  signal: AbortSignal,
  episode = 0,
): Promise<RemoteCapture | RemoteCaptureFailure> {
  const url = episode > 0 ? `${CAPTURE_URL}?episode=${episode}` : CAPTURE_URL
  let response: Response
  try {
    response = await fetch(url, { method: 'POST', signal })
  } catch (error) {
    // A page generating its own local request is not subject to the web fence,
    // so a thrown fetch means the host route is not mounted at all.
    return signal.aborted ? 'timeout' : 'unavailable'
  }
  if (!response.ok) return 'unavailable'
  let reply: CaptureReply
  try {
    reply = await response.json() as CaptureReply
  } catch {
    return 'unavailable'
  }
  if (reply.ok !== true) {
    const reason = reply.reason
    return reason === 'busy' || reason === 'timeout' || reason === 'unavailable' ? reason : 'empty'
  }
  const audioBase64 = reply.audioBase64 ?? ''
  const seconds = reply.seconds ?? 0
  // The host refuses empty captures, but a truncated reply would slip through
  // here, and transcribing a header alone produces a confident empty string.
  if (audioBase64 === '' || seconds <= 0) return 'empty'
  return { audioBase64, seconds, reason: reply.reason ?? 'remote' }
}

/**
 * Tell the difference between a recording and a reason.
 * @param value - result of {@link captureFromRemote}.
 * @returns whether a recording came back.
 */
export function isCapture(value: RemoteCapture | RemoteCaptureFailure): value is RemoteCapture {
  return typeof value === 'object'
}
