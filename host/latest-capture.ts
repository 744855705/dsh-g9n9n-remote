/**
 * The one capture a page can still take.
 *
 * The listener finishes an utterance before the page asks for it, so the two
 * are decoupled by one slot rather than by a request that waits. Taking it
 * clears it: two tabs must not transcribe the same words twice.
 */

/** What the host holds ready. */
export interface ReadyCapture {
  readonly audioBase64: string
  readonly seconds: number
  readonly reason: string
}

/** A single-slot handoff between the listener and the page. */
export class LatestCapture {
  private slot: ReadyCapture | null = null
  private waiter: ((capture: ReadyCapture | null) => void) | null = null

  /**
   * Publish a finished capture, replacing any unclaimed one.
   * @param capture - what the listener produced.
   */
  put(capture: ReadyCapture): void {
    this.slot = capture
    // A page already waiting gets it now; otherwise it stays for the next ask.
    const waiter = this.waiter
    this.waiter = null
    waiter?.(this.take())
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

  /**
   * Wait for the next finished capture, or for the deadline.
   * @param timeoutMs - how long to wait.
   * @returns the capture, or null on timeout.
   */
  wait(timeoutMs: number): Promise<ReadyCapture | null> {
    const ready = this.take()
    if (ready !== null) return Promise.resolve(ready)
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (this.waiter === resolve) this.waiter = null
        resolve(null)
      }, timeoutMs)
      this.waiter = (capture) => { clearTimeout(timer); resolve(capture) }
    })
  }

  /** Drop anything pending; used when the plugin unloads. */
  clear(): void {
    this.slot = null
    const waiter = this.waiter
    this.waiter = null
    waiter?.(null)
  }
}
