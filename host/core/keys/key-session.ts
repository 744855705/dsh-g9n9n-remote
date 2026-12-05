/**
 * Keeping the key link alive.
 *
 * The flow is the same on every platform: open the reports, fold each one into
 * key edges, reopen after a pause when the link ends, give up on a machine that
 * refuses twice, and say which path is carrying the keys. Only the opening call
 * belongs to a platform — this file is the host's.
 *
 * It used to live in `index.js`, next to six routes and the voice wiring, which is
 * why the loop's own defect — a stop that could not interrupt the wait — went
 * unnoticed: there was nowhere to read it in isolation.
 */
import type { KeyLinkFactory, KeyPath } from '../../platform/backend.ts'
import { KeySource } from '../key-source.ts'
import { unrefTimeout } from '../timers.ts'

/** Wait before reopening a key device that went away. */
const KEY_RETRY_MS = 3_000

/** How often a stopped loop checks whether it should give up. */
const STOP_POLL_MS = 200

/** What the loop publishes, and how it learns it should stop. */
export interface KeySessionHooks {
  /** Publish one event to the page's event stream. */
  readonly publish: (event: unknown) => void
  /** Which path ended up carrying the keys, for the settings page. */
  readonly onPath?: (path: KeyPath) => void
  /** Whether this loop should end now: the plugin unloaded, or another remote was chosen. */
  readonly isStopped: () => boolean
}

/** One running key loop. */
export interface KeySession {
  /** Ask the loop to stop; the wait for the current link is broken at once. */
  readonly stop: () => void
  /** Resolves when the loop is over, for any reason. */
  readonly done: Promise<void>
}

/**
 * Keep one remote's key stream open until stopped.
 * @param backend - how this platform opens reports.
 * @param address - the chosen remote.
 * @param hooks - where events go, and how the loop learns to stop.
 * @returns the stop function and the loop's completion.
 */
export function watchKeys(backend: KeyLinkFactory, address: string, hooks: KeySessionHooks): KeySession {
  const { publish, onPath, isStopped } = hooks
  const source = new KeySource()
  let refused = 0
  let stopped = false
  const stop = (): void => { stopped = true }
  const done = (async () => {
    while (!stopped && !isStopped()) {
      let session
      try {
        // Every report goes through the same folding, whatever carried it.
        session = await backend.openKeys(address, {
          onReport: (report) => {
            if (stopped || isStopped()) return
            for (const event of source.accept(report)) publish(event)
          },
          // Which path is carrying the keys, published once per link. Some macOS
          // batches only produce reports through the log fallback, so this is the
          // one signal that tells a user whether installing the profile did
          // anything.
          onPath: (path) => {
            if (stopped || isStopped()) return
            onPath?.(path)
            publish({ kind: 'status', keys: true, keyPath: path })
          },
          // A device that opens and then never produces a report is not a link
          // that dropped; retrying says "still trying" about something that
          // cannot succeed. The reason is published once.
          onSilent: (reason) => {
            if (stopped || isStopped()) return
            console.warn(`[g9n9n-remote] keys silent: ${reason}`)
            publish({ kind: 'status', keys: false, reason })
          },
        })
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error)
        console.warn(`[g9n9n-remote] keys unavailable: ${reason}`)
        publish({ kind: 'status', keys: false })
        refused += 1
        // Two attempts tell a flaky link from a missing one; after that the
        // reason was already reported and retrying would be noise.
        if (refused > 2) {
          publish({ kind: 'status', keys: false, reason })
          return
        }
        // Unreferenced: a pause between two attempts is not a reason to keep the
        // host alive after it has decided to stop.
        await new Promise<void>(resolve => { unrefTimeout(resolve, KEY_RETRY_MS) })
        continue
      }
      refused = 0
      publish({ kind: 'status', keys: true })
      // The transport reports its own end, so the loop waits on that rather than
      // watching a clock — but a stop that arrives during the wait has to break
      // it, or choosing another remote would leave this one listening forever.
      await Promise.race([
        session.ended,
        new Promise<void>((resolve) => {
          const tick = setInterval(() => {
            if (stopped || isStopped()) { clearInterval(tick); resolve() }
          }, STOP_POLL_MS)
          void session.ended.then(() => { clearInterval(tick) })
        }),
      ])
      try { session.close() } catch { /* already gone */ }
      // The keys were not released by the user, so no release is invented.
      source.reset()
      publish({ kind: 'status', keys: false })
    }
  })()
  return { stop, done }
}
