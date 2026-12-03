/**
 * The one capture a page can still take.
 *
 * The listener finishes an utterance before the page asks for it, so the two
 * are decoupled by one slot rather than by a request that waits. Taking it
 * clears it: two tabs must not transcribe the same words twice.
 *
 * Only one page at a time may wait for a capture. A second waiter used to replace
 * the first one's resolver without clearing its deadline, so the request that
 * arrived first sat on a ninety-second timeout while the page showed "recording"
 * the whole time. A microphone produces one utterance at a time; saying so at
 * once is both truer and far faster than queueing the second request.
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
  /** Nothing arrived before the deadline. */
  | { readonly kind: 'timeout' }

/** A single-slot handoff between the listener and the page. */
export class LatestCapture {
  private slot: ReadyCapture | null = null
  private waiter: ((outcome: WaitOutcome) => void) | null = null

  /**
   * Publish a finished capture, replacing any unclaimed one.
   * @param capture - what the listener produced.
   */
  put(capture: ReadyCapture): void {
    this.slot = capture
    // A page already waiting gets it now; otherwise it stays for the next ask.
    // The slot is only cleared for a waiter that actually exists: taking
    // unconditionally threw away a capture nobody had asked for yet.
    const waiter = this.waiter
    if (waiter === null) return
    this.waiter = null
    const value = this.take()
    if (value === null) { waiter({ kind: 'timeout' }); return }
    waiter({ kind: 'capture', capture: value })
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
   * @param timeoutMs - how long to wait.
   * @returns which of the three happened.
   */
  wait(timeoutMs: number): Promise<WaitOutcome> {
    const ready = this.take()
    if (ready !== null) return Promise.resolve({ kind: 'capture', capture: ready })
    // One microphone, one listener. Two requests cannot both be answered, and
    // making the second wait out the deadline answered neither of them.
    if (this.waiter !== null) return Promise.resolve({ kind: 'busy' })
    return new Promise<WaitOutcome>((resolve) => {
      const settle = (outcome: WaitOutcome): void => {
        if (this.waiter !== null) this.waiter = null
        resolve(outcome)
      }
      const timer = setTimeout(() => { settle({ kind: 'timeout' }) }, timeoutMs)
      this.waiter = (outcome) => { clearTimeout(timer); settle(outcome) }
    })
  }

  /** Drop anything pending; used when the plugin unloads. */
  clear(): void {
    this.slot = null
    const waiter = this.waiter
    this.waiter = null
    waiter?.({ kind: 'timeout' })
  }
}
