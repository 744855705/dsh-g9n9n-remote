/**
 * A place to put things that must be taken back.
 *
 * Every registration in this plugin — a listener, a timer, a DOM node, a stream —
 * has to be undone when the thing that made it goes away. Written by hand, that
 * pairing is a promise to remember, and the one that gets forgotten leaks: a
 * listener that outlives its owner fires on behalf of a state that no longer
 * exists.
 *
 * A scope makes the pairing structural. Things are added as they are created and
 * released together, and releasing twice is allowed, because a teardown that
 * runs twice is normal — an effect that is disposed and then re-disposed must not
 * throw.
 */

/** What a scope holds: anything with a way to be taken back. */
export interface Releasable {
  release(): void
}

/** The scope's own handle. */
export interface Scope extends Releasable {
  /**
   * Take ownership of a way to undo something.
   * @param undo - called once, when the scope is released.
   * @returns the same function, so a caller may release one item early.
   */
  add(undo: () => void): () => void
  /**
   * Listen for an event, and stop listening when the scope is released.
   * @param target - whatever dispatches the event.
   * @param type - the event name.
   * @param handler - the listener.
   * @param options - passed through to `addEventListener`.
   */
  listen(
    target: EventTarget,
    type: string,
    handler: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): () => void
  /**
   * Run something once, then stop it, on a cadence.
   * @param run - what to run.
   * @param everyMs - how often.
   */
  every(run: () => void, everyMs: number): void
  /** Whether the scope has been released. */
  readonly closed: boolean
}

/**
 * Create a scope.
 * @returns the new scope.
 */
export function createScope(): Scope {
  const undos: Array<() => void> = []
  let closed = false

  const releaseAll = (): void => {
    if (closed) return
    closed = true
    // Reverse order, so a thing is undone before whatever it was built on.
    for (let index = undos.length - 1; index >= 0; index -= 1) {
      try {
        undos[index]()
      } catch {
        /* a failed undo must not strand the rest */
      }
    }
    undos.length = 0
  }

  return {
    get closed() {
      return closed
    },
    add(undo: () => void): () => void {
      // Adding to a released scope undoes immediately: the owner is already gone,
      // and holding the resource would be the very leak this exists to stop.
      if (closed) {
        try {
          undo()
        } catch {
          /* nothing left to do */
        }
        return () => {}
      }
      undos.push(undo)
      let done = false
      return () => {
        if (done) return
        done = true
        const at = undos.indexOf(undo)
        if (at !== -1) undos.splice(at, 1)
        try {
          undo()
        } catch {
          /* already released */
        }
      }
    },
    listen(target, type, handler, options): () => void {
      target.addEventListener(type, handler, options)
      return this.add(() => {
        target.removeEventListener(type, handler, options)
      })
    },
    every(run: () => void, everyMs: number): void {
      const id = setInterval(run, everyMs)
      this.add(() => {
        clearInterval(id)
      })
    },
    release: releaseAll,
  }
}
