/**
 * A short record of what the remote last did.
 *
 * Dictation happens while the user is looking at the composer, so a failure there
 * leaves no visible trace. This keeps the last few outcomes reachable from the
 * console, which is the difference between "the remote did nothing" and being able
 * to say why.
 *
 * Nothing renders it today. It is recorded because the events are cheap and the
 * question they answer is not: a page that silently ignores the remote is the
 * hardest failure to diagnose from the outside.
 */

/** One line of remote activity. */
export interface RemoteEvent {
  readonly at: number
  readonly level: 'info' | 'error'
  /** Locale key, not a finished sentence: the page translates it. */
  readonly key: string
}

/** How many events are kept; older ones say nothing new. */
const LIMIT = 8

/** The recent outcomes, newest first. */
const events: RemoteEvent[] = []

/**
 * Record one event.
 * @param level - how much it matters.
 * @param key - locale key describing what happened.
 */
export function recordRemoteEvent(level: 'info' | 'error', key: string): void {
  events.unshift({ at: Date.now(), level, key })
  if (events.length > LIMIT) events.length = LIMIT
}

/**
 * Read the recent outcomes.
 * @returns a copy, newest first.
 */
export function remoteEvents(): RemoteEvent[] {
  return events.slice()
}
