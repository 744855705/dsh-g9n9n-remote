/**
 * One job at a time, and no job dropped.
 *
 * The page transcribes one remote press at a time — two transcripts racing for
 * the same caret would overwrite each other — but a press that arrives during a
 * transcript must still be served: its audio is already recorded on the host,
 * and a press the page ignores is one the user spoke and never got back.
 *
 * Small on purpose: the rule is the whole point, so it lives where it can be
 * tested without a browser or a recognition service.
 */

/** A queue that runs one job at a time, in order, until it is stopped. */
export interface SerialQueue<T> {
  /**
   * Add a job. Runs at once when nothing is running, otherwise after the rest.
   * @param job - what to run.
   */
  push(job: T): void
  /** Drop what is waiting and stop taking more; the running job is left alone. */
  stop(): void
  /** @returns queued jobs plus the running one, for diagnostics. */
  readonly depth: number
}

/**
 * Build a serial queue.
 * @param run - does one job; a rejection is the job's own business and must not
 *   stall the queue.
 * @returns the queue.
 */
export function createSerialQueue<T>(run: (job: T) => Promise<void>): SerialQueue<T> {
  const waiting: T[] = []
  let running = false
  let stopped = false

  const pump = (): void => {
    if (running || stopped) return
    const job = waiting.shift()
    if (job === undefined) return
    running = true
    void run(job)
      // A job reports its own failure; one that throws must not stop the queue,
      // or a single bad press would end dictation for the rest of the session.
      .catch(() => { /* reported by the job */ })
      .finally(() => {
        running = false
        pump()
      })
  }

  return {
    push(job: T): void {
      if (stopped) return
      waiting.push(job)
      pump()
    },
    stop(): void {
      stopped = true
      waiting.length = 0
    },
    get depth(): number {
      return waiting.length + (running ? 1 : 0)
    },
  }
}
