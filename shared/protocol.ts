/**
 * The one thing the two halves of this plugin must agree on.
 *
 * The host learns what the remote said; the page has the field to put it in. A
 * single server-sent stream carries the former to the latter, and this file is
 * the contract that stream speaks. It lives outside both `host/` and `src/`
 * because neither owns it: a shape defined twice is a shape that drifts, and the
 * drift is silent — the host goes on sending a field the page quietly drops.
 */

/** What the host tells the page. */
export type HostEvent =
  /**
   * The remote opened its microphone: an utterance is starting.
   *
   * `episode` is the press's number, assigned by the host in order. The page
   * sends it back when it claims the recording, because a finished capture can
   * still be in hand from an earlier press and must never be transcribed as the
   * sentence being spoken now.
   */
  | { readonly kind: 'voice'; readonly episode: number }
  /** The remote stopped without producing any audio: a tap rather than a hold. */
  | { readonly kind: 'voiceEmpty' }
  /** A key was pressed or released; `down` is what acts. */
  | { readonly kind: 'key'; readonly key: string; readonly edge: 'down' | 'up' }
  /** The links changed state; `reason` explains a disconnect in words. */
  | {
      readonly kind: 'status'
      readonly connected?: boolean
      readonly keys?: boolean
      readonly reason?: string
      /**
       * Which path is carrying the keys, when a platform has more than one.
       *
       * Some macOS batches send reports the system drops, so the plugin falls back
       * to reading them out of the Bluetooth log — and which one is in use is exactly
       * what tells a user whether the profile they just installed did anything.
       */
      readonly keyPath?: KeyPath
    }

/**
 * How a key report reached the host.
 *
 * `hid` is the ordinary device path; `log` is the recovery path for the batches
 * macOS rejects before any input API sees them, which only works once the logging
 * profile is installed. The two are worth distinguishing on the settings page: it
 * is the difference between "this remote works" and "this remote works because a
 * profile is installed"."
 */
export type KeyPath = 'hid' | 'log'

/**
 * Read one event off the wire.
 *
 * Both halves use this: the host to check what it publishes, the page to trust
 * what it receives. Unknown shapes are dropped rather than guessed at, so a host
 * from a newer version cannot make an older page misbehave.
 * @param line - the `data:` payload.
 * @returns the event, or null when the line is not one this contract defines.
 */
export function parseHostEvent(line: string): HostEvent | null {
  let value: unknown
  try {
    value = JSON.parse(line)
  } catch {
    return null
  }
  if (value === null || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  switch (record.kind) {
    case 'voice': {
      // A host that does not number its presses still announces them; 0 means
      // "unpaired", which the capture route answers with whatever is ready.
      const episode = typeof record.episode === 'number' && Number.isInteger(record.episode) && record.episode > 0
        ? record.episode
        : 0
      return { kind: 'voice', episode }
    }
    case 'voiceEmpty':
      return { kind: 'voiceEmpty' }
    case 'key': {
      const key = record.key
      const edge = record.edge
      if (typeof key !== 'string' || (edge !== 'down' && edge !== 'up')) return null
      return { kind: 'key', key, edge }
    }
    case 'status': {
      // Every field is optional in the contract, so the object is rebuilt rather
      // than cast: a field added later cannot arrive as an unknown key.
      const connected = typeof record.connected === 'boolean' ? record.connected : undefined
      const keys = typeof record.keys === 'boolean' ? record.keys : undefined
      const reason = typeof record.reason === 'string' ? record.reason : undefined
      // Only the two values a platform can actually report: a host from the
      // future naming a third path must not make this page render it.
      const keyPath = record.keyPath === 'hid' || record.keyPath === 'log' ? record.keyPath : undefined
      return {
        kind: 'status',
        ...(connected === undefined ? {} : { connected }),
        ...(keys === undefined ? {} : { keys }),
        ...(reason === undefined ? {} : { reason }),
        ...(keyPath === undefined ? {} : { keyPath }),
      }
    }
    default:
      return null
  }
}

/**
 * The one message the page sends back: which remote the user wants.
 */
export interface RemoteChoice {
  /** The Bluetooth address, or null to clear the choice. */
  readonly address: string | null
}

/** One remote the host can see, as the settings page lists it. */
export interface RemoteInfo {
  readonly address: string
  readonly name: string
}

/** What the devices route answers. */
export interface DevicesReply {
  readonly available: readonly RemoteInfo[]
  readonly chosen: string | null
}
