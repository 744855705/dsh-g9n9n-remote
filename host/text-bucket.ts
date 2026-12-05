/**
 * The transcripts a page can still claim.
 *
 * The listener finishes an utterance and the recognizer turns it into words on
 * the host, but only the page has a field to write into — and the page may not
 * be there when that happens: it can be reloading, closed, or in a window that
 * has not been focused yet. So the words wait here instead of being pushed into
 * the void, and the page takes them when it can.
 *
 * There is no promise and no timer in this file. The old capture store waited
 * for a page and had to be told about every way a recording could end; text has
 * nothing to wait for, because the answer already exists. What is needed is only
 * a shape that can be taken exactly once, kept briefly, and listed for a page
 * that just arrived.
 *
 * Claiming is by press number. The host numbers every episode in order, and the
 * page learned its number from the same event that announced the press, so a
 * stale claim can only ever consume the text it named.
 */

/** One finished transcript waiting for its page. */
export interface ReadyText {
  /** The press this text belongs to. */
  readonly episode: number
  readonly text: string
  /** Recording length, for diagnostics. */
  readonly seconds: number
  /** Why the recording ended: remote / superseded / ended. */
  readonly reason: string
  /** When it became claimable, for the age limit. */
  readonly createdAt: number
}

/** What a finished utterance contributes. */
export interface WaitingText {
  readonly episode: number
  readonly text: string
  readonly seconds: number
  readonly reason: string
}

/**
 * How many transcripts may wait for a page that has not asked yet.
 *
 * Deeper than it needs to be for one user pressing a key: the interesting case
 * is a window that was closed while someone kept dictating, and the numbers are
 * small enough that keeping them is free.
 */
const KEEP = 16

/**
 * How long a transcript stays claimable.
 *
 * Words from five minutes ago are no longer where the caret was, and the field
 * they belonged to may not even be on screen. Keeping them forever would make a
 * closed window return to a pile of stale sentences.
 */
const TTL_MS = 5 * 60_000

/** A store of finished transcripts, oldest first. */
export class TextBucket {
  /** Clock, injected so the age limit can be tested without waiting. */
  private readonly now: () => number
  /** Transcripts nobody has taken yet, oldest first. */
  private readonly waiting: ReadyText[] = []

  /**
   * @param now - the current time, in milliseconds.
   */
  constructor(now: () => number = Date.now) {
    this.now = now
  }

  /**
   * Publish one transcript.
   *
   * Expired entries are dropped first so the limit counts live ones only, and
   * the oldest live one goes when the bucket is full: a page that is this far
   * behind will never ask for that press anyway.
   * @param value - what the recognizer produced.
   */
  put(value: WaitingText): void {
    this.prune()
    this.waiting.push({ ...value, createdAt: this.now() })
    while (this.waiting.length > KEEP) this.waiting.shift()
  }

  /**
   * Claim one transcript.
   * @param episode - the press to claim, or omitted for the oldest waiting one.
   * @returns the transcript, or null when there is nothing for that press.
   */
  take(episode?: number): ReadyText | null {
    this.prune()
    if (this.waiting.length === 0) return null
    const at = episode === undefined ? 0 : this.waiting.findIndex(item => item.episode === episode)
    if (at < 0) return null
    return this.waiting.splice(at, 1)[0] ?? null
  }

  /**
   * List what is waiting, without taking it.
   *
   * Used to tell a page that has just connected which presses it missed. The
   * list is a copy: the caller may publish events while iterating it.
   * @returns the waiting transcripts, oldest first.
   */
  peek(): readonly ReadyText[] {
    this.prune()
    return [...this.waiting]
  }

  /** Drop everything; used when the remote session ends. */
  clear(): void {
    this.waiting.length = 0
  }

  /** How many transcripts are waiting to be claimed. */
  get size(): number {
    this.prune()
    return this.waiting.length
  }

  /** Discard everything that is older than the limit. */
  private prune(): void {
    while (this.waiting.length > 0) {
      const oldest = this.waiting[0]
      if (oldest === undefined || this.now() - oldest.createdAt < TTL_MS) return
      this.waiting.shift()
    }
  }
}
