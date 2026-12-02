/**
 * Turning the remote's reports into the events a page can act on.
 *
 * The hardware sends level snapshots, not events: a report says which keys are
 * down now. Everything here exists to turn that into the edges the mapping
 * table needs, and to fold repeated snapshots so a held key does not fire on
 * every notification.
 *
 * Deliberately transport-free and DOM-free: what to do with an edge is decided
 * elsewhere, so this can be tested without a device or a browser.
 */
import { edgesOf, keysOf, type KeyEdge, type RemoteKey } from './keys.ts'

/** What the page subscribes to. */
export type RoutedEvent =
  /** The voice key, which the firmware reports over ATVV rather than HID. */
  | { readonly kind: 'voice' }
  | { readonly kind: 'key'; readonly key: RemoteKey; readonly edge: 'down' | 'up' }

/**
 * Fold report snapshots into edges.
 *
 * State lives here rather than in the caller so a reconnect that starts from a
 * clean slate cannot fire a release for every key the user was holding.
 */
export class KeyRouter {
  private held: Set<RemoteKey> = new Set()

  /**
   * Feed one report.
   * @param data - the notification body, with or without a report id.
   * @returns the edges this report produced, releases first.
   */
  accept(data: Uint8Array): RoutedEvent[] {
    const next = keysOf(data)
    const edges: KeyEdge[] = edgesOf(this.held, next)
    this.held = next
    return edges.map(edge => ({ kind: 'key', key: edge.key, edge: edge.kind }) as RoutedEvent)
  }

  /** @returns the keys currently held, as far as this router knows. */
  get heldKeys(): ReadonlySet<RemoteKey> {
    return this.held
  }

  /**
   * Forget what is held, without reporting releases.
   *
   * Used when the link drops: the keys were not released by the user, and
   * inventing a release would fire an action they never asked for.
   */
  reset(): void {
    this.held = new Set()
  }
}
