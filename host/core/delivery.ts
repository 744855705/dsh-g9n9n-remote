/**
 * Which page owns a press, and how it is told.
 *
 * The host, not the page, decides where a press's words belong: the caret the
 * user was typing in is a fact of the moment the key went down, and a window
 * that takes focus while the recording runs must not inherit the sentence. This
 * file keeps that bookkeeping — the owner of each press, the page in front, and
 * the page that connected last — and the three ways an event leaves it.
 *
 * It owns no timers and no DOM: every decision is a synchronous answer to a
 * call, which is what lets it be reasoned about without a page.
 */
import type { HostEvent } from '../../shared/protocol.ts'

/** What the delivery needs from the open page streams. */
export interface PageStreams {
  /** Send one event to every page. */
  publish(event: HostEvent): void
  /** Send one event to one page; false when that page is not there. */
  publishTo(page: string, event: HostEvent): boolean
}

/** One transcript still waiting for a page, as far as flushing needs it. */
export interface WaitingTranscript {
  /** The press it belongs to. */
  readonly episode: number
  /** Recording length, for diagnostics. */
  readonly seconds: number
}

/** How many presses are remembered; the oldest is dropped first. */
const OWNER_LIMIT = 64

/**
 * Where a press's events go.
 */
export class Delivery {
  /** The pages listening right now. */
  private readonly hub: PageStreams
  /** The transcripts a page that arrives late should be told about. */
  private readonly waiting: () => readonly WaitingTranscript[]
  /** Press number to the page that owns it. */
  private readonly owners = new Map<number, string>()
  /** The page that reported being in front, if any. */
  private focused: string | null = null
  /** The page whose stream connected last. */
  private last: string | null = null

  /**
   * @param hub - the open page streams.
   * @param waiting - the transcripts a late page should learn about.
   */
  constructor(hub: PageStreams, waiting: () => readonly WaitingTranscript[]) {
    this.hub = hub
    this.waiting = waiting
  }

  /**
   * Forget one press's page.
   * @param episode - the press whose words are done with.
   */
  forget(episode: number): void {
    this.owners.delete(episode)
  }

  /**
   * Send one press's event to one page.
   *
   * The owner first, then the page in front, then the page that connected last.
   * `publishTo` answers false for a stream that has ended, so a dead connection
   * is skipped instead of swallowing the event.
   * @param episode - the press.
   * @param event - what the page is told.
   */
  send(episode: number, event: HostEvent): void {
    const owner = this.ownerOf(episode)
    if (owner !== null && this.hub.publishTo(owner, event)) return
    for (const page of [this.focused, this.last]) {
      if (page === null || page === owner) continue
      if (this.hub.publishTo(page, event)) {
        this.remember(episode, page)
        return
      }
    }
  }

  /**
   * Send one event to the page in front, broadcast only when there is none.
   *
   * A microphone toggle must reach exactly one page: two pages starting their
   * own capture is not twice as useful. With no page at all the event is
   * broadcast, so a single tab still works.
   * @param event - what the page is told.
   */
  front(event: HostEvent): void {
    const front = this.focused ?? this.last
    if (front !== null && this.hub.publishTo(front, event)) return
    this.hub.publish(event)
  }

  /**
   * A page reported whether it is in front.
   *
   * Taking focus also hands it every transcript still waiting: the page that
   * owned them may be gone, and this one can still put them where the caret is.
   * @param page - the page reporting.
   * @param focused - whether it is in front.
   */
  focus(page: string, focused: boolean): void {
    if (focused) {
      this.focused = page
      this.flush(page)
      return
    }
    if (this.focused === page) this.focused = null
  }

  /**
   * A page's stream opened.
   *
   * It is now the page that connected last; when nothing is in front, or it is
   * the page in front, it also learns what is waiting.
   * @param page - the page whose stream opened.
   */
  connected(page: string): void {
    this.last = page
    if (this.focused === null || this.focused === page) this.flush(page)
  }

  /**
   * A page's stream is gone.
   * @param page - the page whose stream closed.
   */
  disconnected(page: string | null): void {
    if (this.last === page) this.last = null
    if (this.focused === page) this.focused = null
  }

  /**
   * Forget every press, keeping the page records.
   *
   * Only the delivery's own state. The caller that replaces the link also clears
   * the waiting text and the transcriber queue, in that order: episode numbers
   * restart at 1 on a new link, so old text must not be claimable again. The
   * pages themselves do not change when the link does: dropping focused/last
   * here would leave voice events with nobody to deliver to, while the broadcast
   * keys would keep working, which is exactly how a remote switch silenced the
   * microphone until the page was reloaded.
   */
  reset(): void {
    this.owners.clear()
  }

  /**
   * @param episode - the press.
   * @returns the page that owns it, or null when there is none to give it to.
   */
  private ownerOf(episode: number): string | null {
    const known = this.owners.get(episode)
    if (known !== undefined) return known
    const chosen = this.focused ?? this.last
    if (chosen !== null) this.remember(episode, chosen)
    return chosen
  }

  /**
   * Remember which page one press belongs to.
   *
   * Press numbers only grow within a session, so the oldest entry is the least
   * likely to be asked for again; the cap keeps a long session from turning
   * this bookkeeping into a leak.
   * @param episode - the press.
   * @param page - the page that took it.
   */
  private remember(episode: number, page: string): void {
    this.owners.set(episode, page)
    while (this.owners.size > OWNER_LIMIT) {
      const oldest = this.owners.keys().next()
      if (oldest.done === true) return
      this.owners.delete(oldest.value)
    }
  }

  /**
   * Tell one page about every transcript still waiting.
   * @param page - the page to tell.
   */
  private flush(page: string): void {
    for (const item of this.waiting()) {
      this.hub.publishTo(page, { kind: 'textReady', episode: item.episode, seconds: item.seconds })
    }
  }
}
