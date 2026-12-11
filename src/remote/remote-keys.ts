/**
 * Listening for the remote's keys in the page.
 *
 * The host owns the Bluetooth link and streams what it decodes; the page only
 * subscribes. One long-lived connection rather than polling, because a key
 * press that arrives a second late is worse than one that never arrives.
 *
 * A connection can also die without saying so: after a host restart the socket
 * may stay half-open, the browser never fires `error`, and the page sits on a
 * subscription the host has already forgotten. The host heartbeats, and silence
 * is treated here as a dead stream.
 */

/** Where the host streams decoded key events. */
export const KEY_EVENTS_URL = '/g9n9n-remote/events'

/**
 * The same stream, addressed to one page.
 *
 * The host sends a press's words to one page only, so it has to know which
 * connection belongs to which page. The id is the page's own, generated when the
 * plugin mounts; two tabs are two pages, and that is the point.
 * @param pageId - the page's id.
 * @returns the stream URL.
 */
export function eventsUrl(pageId: string): string {
  return `${KEY_EVENTS_URL}?page=${encodeURIComponent(pageId)}`
}

/** How long to wait before reconnecting after the stream drops. */
const RETRY_MS = 3_000

/**
 * How long the stream may be silent before it is reopened.
 *
 * The host heartbeats every fifteen seconds, so a healthy stream is never quiet
 * for three of them. Anything older is a stream the host has stopped writing to,
 * whatever the browser believes about the socket.
 */
const SILENCE_MS = 45_000

/** How often that silence is measured. */
const SILENCE_CHECK_MS = 10_000

/** The timings the watcher uses; tests shrink them rather than wait. */
export interface WatchLimits {
  /** Delay before a reconnect attempt. */
  readonly retryMs: number
  /** Silence that marks the stream dead. */
  readonly silenceMs: number
  /** How often the silence is measured. */
  readonly checkMs: number
}

/** Production timings. */
const DEFAULT_LIMITS: WatchLimits = {
  retryMs: RETRY_MS,
  silenceMs: SILENCE_MS,
  checkMs: SILENCE_CHECK_MS,
}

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
 *
 * Every reason to lose the stream — an error, a silence, a teardown — goes
 * through one path, so none of them can leak a socket or an interval.
 * @param onEvent - receives every decoded event.
 * @param onStatus - receives connection changes, including failed attempts.
 * @param pageId - this page's id, so the host can address it alone.
 * @param limits - timings; the defaults are the production ones.
 * @returns the unsubscribe function.
 */
export function watchRemoteKeys(
  onEvent: (event: HostEvent) => void,
  onStatus: (connected: boolean) => void,
  pageId: string,
  limits: WatchLimits = DEFAULT_LIMITS,
): () => void {
  let source: EventSource | null = null
  let retry: ReturnType<typeof setTimeout> | null = null
  let watchdog: ReturnType<typeof setInterval> | null = null
  /** When the stream last said anything, heartbeat included. */
  let lastSeen = 0
  let closed = false

  const stopWatchdog = (): void => {
    if (watchdog !== null) clearInterval(watchdog)
    watchdog = null
  }

  const schedule = (): void => {
    if (closed) return
    if (retry !== null) clearTimeout(retry)
    retry = setTimeout(connect, limits.retryMs)
  }

  /**
   * Drop the current stream and arrange another.
   */
  const drop = (): void => {
    stopWatchdog()
    const dead = source
    source = null
    try {
      dead?.close()
    } catch {
      /* already gone */
    }
    onStatus(false)
    schedule()
  }

  const connect = (): void => {
    if (closed) return
    let opened: EventSource
    try {
      opened = new EventSource(eventsUrl(pageId))
    } catch {
      onStatus(false)
      return
    }
    source = opened
    lastSeen = Date.now()
    opened.onopen = () => {
      lastSeen = Date.now()
      onStatus(true)
    }
    opened.onmessage = (message: MessageEvent<string>) => {
      lastSeen = Date.now()
      const event = parseEvent(message.data)
      if (event !== null) onEvent(event)
    }
    opened.onerror = () => {
      if (source === opened) drop()
    }
    // EventSource retries the same broken request forever and says nothing about
    // a stream the host has stopped writing to, so the silence is watched here.
    watchdog = setInterval(() => {
      if (closed || source !== opened) return
      if (Date.now() - lastSeen < limits.silenceMs) return
      drop()
    }, limits.checkMs)
  }

  connect()
  return () => {
    closed = true
    if (retry !== null) clearTimeout(retry)
    retry = null
    stopWatchdog()
    const open = source
    source = null
    try {
      open?.close()
    } catch {
      /* already gone */
    }
  }
}
