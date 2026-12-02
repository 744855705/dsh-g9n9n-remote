/**
 * The page's side of the remote.
 *
 * Key presses and microphone sessions happen in the host, but only the page
 * has a field to write into. One server-sent stream carries what the host
 * learned, so the page never polls and a press is acted on as it happens.
 */
import type { HostEvent } from '../shared/protocol.ts'

export type { HostEvent } from '../shared/protocol.ts'

/** A subscriber the host writes into. */
export type Subscriber = (event: HostEvent) => void

/**
 * Fan one host event out to every open page.
 *
 * Subscribers are held in a set so a page that closed mid-write cannot break
 * the loop for the others, which is the failure mode of writing straight to
 * response objects.
 */
export class EventHub {
  private subscribers = new Set<Subscriber>()

  /**
   * Add a page.
   * @param subscriber - where its events go.
   * @returns the removal function.
   */
  subscribe(subscriber: Subscriber): () => void {
    this.subscribers.add(subscriber)
    return () => { this.subscribers.delete(subscriber) }
  }

  /**
   * Send one event to every page.
   *
   * A subscriber that throws is dropped rather than allowed to stop the rest: a
   * page whose stream has closed is expected, not exceptional.
   * @param event - what the host learned.
   */
  publish(event: HostEvent): void {
    for (const subscriber of this.subscribers) {
      try {
        subscriber(event)
      } catch {
        this.subscribers.delete(subscriber)
      }
    }
  }

  /** How many pages are listening. */
  get size(): number {
    return this.subscribers.size
  }
}

/**
 * Wrap one event as a server-sent message.
 * @param event - what the host learned.
 * @returns the text to write, terminator included.
 */
export function sseMessage(event: HostEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`
}
