/**
 * Claiming the words the host produced for one press.
 *
 * The audio never reaches the page any more: the host records and recognizes it,
 * and what is left is a sentence waiting to be taken. Taking is atomic on the
 * host — the text is removed when it is read — so "exactly once" is decided
 * there rather than by making the page careful. What this file adds is the two
 * answers a caller must tell apart: nothing there yet (probably already taken,
 * or older than the age limit), and the host could not be asked at all.
 */

/** Where the host hands over one finished transcript. */
export const TEXT_URL = '/g9n9n-remote/text'

/** Why a claim produced no text. */
export type ClaimFailure = 'not-ready' | 'unavailable'

/** One transcript, taken off the host. */
export interface ClaimedText {
  /** The press it belongs to. */
  readonly episode: number
  readonly text: string
  /** Recording length, for diagnostics. */
  readonly seconds: number
  /** Why the recording ended: remote / superseded / ended. */
  readonly reason: string
}

/**
 * Claim the text of one press.
 * @param episode - the press to claim, as the host numbered it.
 * @param signal - cancellation; an aborted claim is reported as unreachable.
 * @returns the transcript, or why there is none.
 */
export async function claimText(
  episode: number,
  signal?: AbortSignal,
): Promise<ClaimedText | ClaimFailure> {
  let response: Response
  try {
    response = await fetch(`${TEXT_URL}?episode=${episode}`, { method: 'POST', signal })
  } catch {
    // A page generating its own local request is not subject to the web fence,
    // so a thrown fetch means the host route is not mounted, or it hung up.
    return 'unavailable'
  }
  if (!response.ok) return 'unavailable'
  let reply: unknown
  try {
    reply = await response.json()
  } catch {
    return 'unavailable'
  }
  if (reply === null || typeof reply !== 'object') return 'unavailable'
  const record = reply as Record<string, unknown>
  // Not an error: the press was already claimed, or its text has aged out. The
  // caller says nothing rather than reporting a failure the user cannot act on.
  if (record.ok !== true) return 'not-ready'
  if (typeof record.text !== 'string') return 'not-ready'
  const claimed =
    typeof record.episode === 'number' && Number.isInteger(record.episode) && record.episode > 0
      ? record.episode
      : episode
  const seconds =
    typeof record.seconds === 'number' && Number.isFinite(record.seconds) ? record.seconds : 0
  // An older host may omit the reason; the only thing it changes is whether a
  // cut tail is mentioned, so the ordinary value is the safe default.
  const reason = typeof record.reason === 'string' ? record.reason : 'remote'
  return { episode: claimed, text: record.text, seconds, reason }
}
