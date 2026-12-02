/**
 * The last thing the remote did, as the settings page shows it.
 *
 * Dictation happens while the user is looking at the composer, not at this
 * page, so the only durable trace is this record: it answers the question
 * "why did nothing happen?" without requiring a console.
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

let events: RemoteEvent[] = []
const listeners = new Set<() => void>()

/**
 * Read the current events, newest first.
 * @returns a copy the caller may render.
 */
export function remoteEvents(): RemoteEvent[] {
  return events.slice()
}

/**
 * Subscribe to changes.
 * @param listener - called after every recorded event.
 * @returns the removal function.
 */
export function onRemoteEvent(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/**
 * Record one event.
 * @param level - severity the page renders.
 * @param key - locale key describing what happened.
 */
export function recordRemoteEvent(level: 'info' | 'error', key: string): void {
  events = [{ at: Date.now(), level, key }, ...events].slice(0, LIMIT)
  for (const listener of listeners) {
    try { listener() } catch { /* one failing listener must not stop the rest */ }
  }
}

/** Remove every listener and event; used when the plugin unmounts. */
export function resetRemoteStatus(): void {
  events = []
  listeners.clear()
}
