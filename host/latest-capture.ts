/**
 * The one capture a page can still take.
 *
 * The listener finishes an utterance before the page asks for it, so the two are
 * decoupled by one slot. Taking it clears it: two tabs must not transcribe the
 * same words twice.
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
  readonly audioBase64: string
  readonly seconds: number
  readonly reason: string
}

/** What a wait produced. */
export type WaitOutcome =
  | { readonly kind: 'capture'; readonly capture: ReadyCapture }
  /** Someone else is already waiting; there is no second recording to hand out. */
  | { readonly kind: 'busy' }
  /** The utterance ended without audio, so nothing is coming for this press. */
  | { readonly kind: 'empty' }
  /** Nothing arrived before the deadline. */
  | { readonly kind: 'timeout' }

/** A single-slot handoff between the listener and the page. */
export class LatestCapture {
  private slot: ReadyCapture | null = null
  /**
   * The outstanding wait, as one closure that both settles and files itself away.
   *
   * Keeping the two in one value is what makes "settled exactly once" hold: every
   * path calls `this.waiter?.(outcome)`, and the closure refuses to run twice or
   * to run after it has been replaced. Two separate fields (a resolver and a
   * timer) drifted apart in the previous version, and a waiter could be swapped
   * out while its deadline stayed armed.
   */
  private waiter: ((outcome: WaitOutcome) => void) | null = null

  /**
   * Publish a finished capture, replacing any unclaimed one.
   * @param capture - what the listener produced.
   */
  put(capture: ReadyCapture): void {
    const waiter = this.waiter
    if (waiter !== null) {
      // Handed straight over rather than parked: a page is already asking, and
      // storing it as well would leave the slot holding a recording that has
      // been delivered.
      waiter({ kind: 'capture', capture })
      return
    }
    // Nobody is asking yet; the newest recording is the one worth keeping.
    this.slot = capture
  }

  /**
   * Claim the pending capture.
   * @returns the capture, or null when none is waiting.
   */
  take(): ReadyCapture | null {
    const value = this.slot
    this.slot = null
    return value
  }

  /** @returns whether something is waiting to be claimed. */
  get ready(): boolean {
    return this.slot !== null
  }

  /** @returns whether a page is already waiting for the next utterance. */
  get waiting(): boolean {
    return this.waiter !== null
  }

  /**
   * Wait for the next finished capture, the deadline, or another waiter.
   *
   * The first waiter wins and the second is told so at once. The previous version
   * of this rule refused *any* second request while one was outstanding, which is
   * not the same thing: one page holds an outstanding request for the whole of a
   * press, so the rule turned every overlapping press into an instant refusal.
   * What it was meant to stop is two different pages claiming one recording.
   * @param timeoutMs - how long to wait.
   * @returns which of the outcomes happened.
   */
  wait(timeoutMs: number): Promise<WaitOutcome> {
    const ready = this.take()
    if (ready !== null) return Promise.resolve({ kind: 'capture', capture: ready })
    if (this.waiter !== null) return Promise.resolve({ kind: 'busy' })
    return new Promise<WaitOutcome>((resolve) => {
      const timer = setTimeout(() => { settle({ kind: 'timeout' }) }, timeoutMs)
      const settle = (outcome: WaitOutcome): void => {
        // Already answered, or a later waiter has taken over: this one is history.
        if (this.waiter !== settle) return
        this.waiter = null
        clearTimeout(timer)
        resolve(outcome)
      }
      this.waiter = settle
    })
  }

  /**
   * End a wait that can no longer be answered.
   *
   * Used by the listener that knows a press produced nothing. Without it the page
   * sat on the deadline, and its request counted as "the microphone is taken" for
   * the whole of that time.
   * @param outcome - what the waiting caller should be told.
   */
  abandon(outcome: WaitOutcome = { kind: 'empty' }): void {
    this.waiter?.(outcome)
  }

  /** Drop anything pending; used when the plugin unloads. */
  clear(): void {
    this.slot = null
    this.abandon({ kind: 'timeout' })
  }
}
