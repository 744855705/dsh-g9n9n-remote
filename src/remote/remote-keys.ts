/**
 * Listening for the remote's keys in the page.
 *
 * The host owns the Bluetooth link and streams what it decodes; the page only
 * subscribes. One long-lived connection rather than polling, because a key
 * press that arrives a second late is worse than one that never arrives.
 */

/** Where the host streams decoded key events. */
export const KEY_EVENTS_URL = '/g9n9n-remote/events'

/** How long to wait before reconnecting after the stream drops. */
const RETRY_MS = 3_000

/**
 * The event shape and its reader come from the shared contract.
 *
 * Defined once because the two halves have to agree: a field the host sends and
 * the page rebuilds by hand is a field that silently disappears the day one side
 * changes. `reason` was lost that way — the host explained every disconnect and
 * the page threw the explanation away.
 */
import { parseHostEvent, type HostEvent } from '../../shared/protocol.ts'

export type { HostEvent } from '../../shared/protocol.ts'
export const parseEvent = parseHostEvent

/**
 * Subscribe to the host's key stream.
 * @param onEvent - receives every decoded event.
 * @param onStatus - receives connection changes, including failed attempts.
 * @returns the unsubscribe function.
 */
export function watchRemoteKeys(
  onEvent: (event: HostEvent) => void,
  onStatus: (connected: boolean) => void,
): () => void {
  let source: EventSource | null = null
  let retry: ReturnType<typeof setTimeout> | null = null
  let closed = false

  const connect = (): void => {
    if (closed) return
    try {
      source = new EventSource(KEY_EVENTS_URL)
    } catch {
      onStatus(false)
      return
    }
    source.onopen = () => { onStatus(true) }
    source.onmessage = (message: MessageEvent<string>) => {
      const event = parseEvent(message.data)
      if (event !== null) onEvent(event)
    }
    source.onerror = () => {
      onStatus(false)
      // EventSource retries on its own, but it retries the same broken request
      // forever; closing and scheduling keeps one attempt per interval instead
      // of a tight loop when the host has no route at all.
      source?.close()
      source = null
      if (closed) return
      if (retry !== null) clearTimeout(retry)
      retry = setTimeout(connect, RETRY_MS)
    }
  }

  connect()
  return () => {
    closed = true
    if (retry !== null) clearTimeout(retry)
    source?.close()
    source = null
  }
}
