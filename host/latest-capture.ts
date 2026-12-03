/**
 * The captures a page can still claim.
 *
 * The listener finishes an utterance before the page asks for it, so the two are
 * decoupled by a small store. Claiming is by press number: the page learned it
 * from the same event that started its request, and the host numbers every
 * episode in order. An earlier version kept a single unnamed slot, and any
 * request took whatever was in it — which handed a delayed recording to the next
 * sentence, and was one of the ways the voice key appeared to lose words.
 *
 * A page that asks while nothing is ready waits. That wait has to end for every
 * reason the recording itself can end, not only for the happy one: a press that
 * carried no audio, a link that dropped, a page that went away. Leaving it to the
 * deadline made one silent press cost the next ninety seconds — and, because a
 * waiting request also counted as "the microphone is taken", every press after it
 * was refused outright. That is the shape the user described as "the voice key
 * sometimes works and otherwise is stuck".
 */

/** What the host holds ready. */
export interface ReadyCapture {
  /** The press this audio belongs to. */
  readonly id: number
  readonly audioBase64: string
  readonly seconds: number
  readonly reason: string
}

/** What a wait produced. */
export type WaitOutcome =
  | { readonly kind: 'capture'; readonly capture: ReadyCapture }
  /** Someone is already waiting for this press; there is one recording to hand out. */
  | { readonly kind: 'busy' }
  /** The utterance ended without audio, so nothing is coming for this press. */
  | { readonly kind: 'empty' }
  /** Nothing arrived before the deadline. */
  | { readonly kind: 'timeout' }

/** How many finished captures may wait for a page that has not asked yet. */
const KEEP = 4

/** A store of finished captures and the requests waiting for one. */
export class LatestCapture {
  /** Captures that finished before their page asked, oldest first. */
  private readonly finished: ReadyCapture[] = []
  /**
   * The outstanding waits, one per press.
   *
   * One entry per press rather than a single value: two tabs both hear the same
   * press, while a slow transcript can leave an earlier press still waiting for
   * its own audio. Keying by the number the page asked for is what keeps those
   * apart — and what makes a request from a page that has since gone away
   * harmless, because it can only consume the press it named.
   */
  private readonly waiters = new Map<number, (outcome: WaitOutcome) => void>()
  /** Presses that ended with no audio; their request can arrive after the notice. */
  private readonly empties: number[] = []

  /**
   * Publish a finished capture.
   * @param capture - what the listener produced.
   */
  put(capture: ReadyCapture): void {
    this.forgetEmpty(capture.id)
    const settle = this.waiters.get(capture.id) ?? this.waiters.get(0)
    if (settle !== undefined) {
      // Handed straight over rather than parked: a page is already asking for
      // this very press — or, when the wait named none, for whatever comes
      // next — and storing it as well would leave the slot holding a
      // recording that has been delivered. The waiter files itself away, so
      // the one-shot guard inside it still sees itself as the current one.
      settle({ kind: 'capture', capture })
      return
    }
    // Nobody is asking yet. The page asks when the press starts, so this is a
    // page that is busy or a request that has not arrived; the newest few are
    // kept so a press survives a slow page, and the oldest is dropped because a
    // press that old will never be claimed.
    this.finished.push(capture)
    while (this.finished.length > KEEP) this.finished.shift()
  }

  /**
   * Claim a pending capture.
   * @param id - the press to claim, or omitted for the oldest one.
   * @returns the capture, or null when none is waiting.
   */
  take(id?: number): ReadyCapture | null {
    const at = id === undefined ? 0 : this.finished.findIndex(capture => capture.id === id)
    if (at < 0 || this.finished.length === 0) return null
    const value = this.finished.splice(at, 1)[0]
    return value ?? null
  }

  /** @returns whether something is waiting to be claimed. */
  get ready(): boolean {
    return this.finished.length > 0
  }

  /** @returns whether a page is already waiting. */
  get waiting(): boolean {
    return this.waiters.size > 0
  }

  /**
   * Wait for one press's recording, the deadline, or another request for it.
   *
   * The first request for a press wins and a second is told so at once; that is
   * what "two tabs, one recording" needs. Requests for different presses wait
   * independently, so a press is never refused because the page is still
   * transcribing the one before it.
   * @param timeoutMs - how long to wait.
   * @param id - the press to claim, or 0 for whichever finishes next.
   * @returns which of the outcomes happened.
   */
  wait(timeoutMs: number, id = 0): Promise<WaitOutcome> {
    // A capture for an older press is not an answer to this request: it is the
    // audio of a press its page has already given up on, and returning it would
    // put the previous sentence's words where this one belongs.
    this.dropOlder(id)
    if (id === 0) {
      const oldest = this.take()
      if (oldest !== null) return Promise.resolve({ kind: 'capture', capture: oldest })
    } else {
      const own = this.take(id)
      if (own !== null) return Promise.resolve({ kind: 'capture', capture: own })
      if (this.empties.includes(id)) {
        this.forgetEmpty(id)
        return Promise.resolve({ kind: 'empty' })
      }
    }
    if (this.waiters.has(id)) return Promise.resolve({ kind: 'busy' })
    return new Promise<WaitOutcome>((resolve) => {
      const settle = (outcome: WaitOutcome): void => {
        // Already answered, or a later request has taken over: this one is
        // history. Keeping the check here is what makes every path below safe
        // to call without asking whether this wait is still the current one.
        if (this.waiters.get(id) !== settle) return
        this.waiters.delete(id)
        clearTimeout(timer)
        resolve(outcome)
      }
      const timer = setTimeout(() => { settle({ kind: 'timeout' }) }, timeoutMs)
      this.waiters.set(id, settle)
    })
  }

  /**
   * End the wait for one press that can no longer be answered.
   *
   * Used by the listener that knows a press produced nothing. Without it the page
   * sat on the deadline, and its request counted as "the microphone is taken" for
   * the whole of that time. The press is remembered because the page learns of it
   * over a different path than the one it asks on: a request that arrives just
   * after this notice must be answered at once, not wait out its deadline.
   * @param id - the press that ended.
   * @param outcome - what the waiting caller should be told.
   */
  abandon(id: number, outcome: WaitOutcome = { kind: 'empty' }): void {
    if (outcome.kind === 'empty') this.rememberEmpty(id)
    this.waiters.get(id)?.({ ...outcome })
  }

  /** Drop anything pending; used when the plugin unloads. */
  clear(): void {
    this.finished.length = 0
    this.empties.length = 0
    for (const settle of [...this.waiters.values()]) settle({ kind: 'timeout' })
  }

  /**
   * Discard captures older than the press being asked for.
   * @param id - the press the request names; 0 keeps everything.
   */
  private dropOlder(id: number): void {
    if (id === 0) return
    while (this.finished.length > 0 && (this.finished[0]?.id ?? 0) < id) this.finished.shift()
    while (this.empties.length > 0 && (this.empties[0] ?? 0) < id) this.empties.shift()
  }

  /**
   * Remember that a press ended with nothing.
   * @param id - the press that ended.
   */
  private rememberEmpty(id: number): void {
    if (id === 0 || this.empties.includes(id)) return
    this.empties.push(id)
    while (this.empties.length > KEEP) this.empties.shift()
  }

  /**
   * Stop remembering one empty press.
   * @param id - the press whose audio did arrive after all.
   */
  private forgetEmpty(id: number): void {
    const at = this.empties.indexOf(id)
    if (at >= 0) this.empties.splice(at, 1)
  }
}
