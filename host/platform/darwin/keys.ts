/**
 * The remote's keys, by whichever path this machine can actually use.
 *
 * Two paths exist, and which one works is a property of the batch, not a choice:
 *
 * - Most units deliver ordinary HID reports, so `IOHIDManager` is the direct and
 *   complete answer.
 * - Some units send reports shorter than their own descriptor declares. macOS
 *   rejects those before any input API sees them, and the only place they survive
 *   is the Bluetooth log — which needs the shipped configuration profile to be
 *   readable at all.
 *
 * The transport opens the native path first and falls back to the log when it
 * stays silent, because "this machine needs the profile" is exactly what silence
 * proves. The caller sees one stream either way.
 */
import type { KeyTransport } from '../backend.ts'
import { createEndSignal } from '../../core/link/end-signal.ts'
import { startHelper } from './helper-process.ts'
import { openLogKeys } from './log-keys.ts'
import { isProfileInstalled } from './profile.ts'

/**
 * How long the native path may stay silent before the log path is tried.
 *
 * Long enough that a user who has not pressed anything yet is not moved onto the
 * fallback for no reason, short enough that the page is not left claiming a link
 * that will never carry a key.
 */
const NATIVE_PROBE_MS = 6_000

/**
 * How long to wait before re-checking whether the logging profile appeared.
 *
 * The user installs the profile from the settings page while the plugin is
 * already running, so a single check at start-up would leave the key path dead
 * until the next restart — exactly the failure the profile is meant to fix.
 */
const PROFILE_RECHECK_MS = 60_000

/**
 * Open the remote's key stream.
 *
 * The returned session reports its own end: a remote that sleeps closes the link,
 * and that is the normal case rather than an error.
 * @param address - the Bluetooth address of the chosen remote.
 * @param handlers - receives each raw report, and a note when no path produced one.
 * @returns the open session.
 * @throws when the helper is missing, or Input Monitoring has not been granted.
 */
export async function openKeys(
  address: string,
  handlers: {
    onReport: (data: Uint8Array) => void
    /** Which path ended up carrying the keys, for the settings page. */
    onPath?: (path: 'hid' | 'log') => void
    /** No path can produce a key on this machine, and why. */
    onSilent?: (reason: string) => void
  },
): Promise<KeyTransport> {
  const signal = createEndSignal()
  let closed = false
  let sawReport = false
  let active: KeyTransport | null = null

  const deliver = (data: Uint8Array): void => {
    if (closed) return
    if (!sawReport) {
      sawReport = true
      handlers.onPath?.('hid')
    }
    handlers.onReport(data)
  }

  /**
   * Switch to the log path, or wait and try again.
   *
   * Returning without a retry was the defect: the user installs the profile
   * while the plugin is running, and the single check at start-up meant the fix
   * only took effect after a restart. The recheck makes the profile self-applying.
   */
  const switchToLog = async (): Promise<void> => {
    if (closed || sawReport) return
    // A user who just installed the profile is exactly the case this recheck
    // exists for, so the answer is taken fresh rather than from the cache.
    if (!(await isProfileInstalled({ fresh: true }))) {
      handlers.onSilent?.(
        'this remote sends reports macOS drops; install the Bluetooth logging profile on the settings page to read its keys',
      )
      fallback = setTimeout(() => {
        void switchToLog()
      }, PROFILE_RECHECK_MS)
      return
    }
    try {
      native.stop()
      const logTransport = await openLogKeys(address, {
        onReport: data => {
          if (!sawReport) handlers.onPath?.('log')
          sawReport = true
          handlers.onReport(data)
        },
      })
      if (closed) {
        logTransport.close()
        return
      }
      active = logTransport
      logTransport.ended.then(() => {
        signal.end()
      })
    } catch (error) {
      handlers.onSilent?.(error instanceof Error ? error.message : String(error))
      fallback = setTimeout(() => {
        void switchToLog()
      }, PROFILE_RECHECK_MS)
    }
  }

  let fallback: ReturnType<typeof setTimeout> | null = null
  const probe = setTimeout(() => {
    void switchToLog()
  }, NATIVE_PROBE_MS)

  const native = await startHelper(
    'keys',
    [address],
    message => {
      if (message.event === 'report' && typeof message.data === 'string') {
        deliver(new Uint8Array(Buffer.from(message.data, 'hex')))
      }
    },
    () => {
      // The helper ended before producing anything: nothing left to probe.
      clearTimeout(probe)
      if (fallback !== null) clearTimeout(fallback)
      if (!closed && active === null) signal.end()
    },
  )

  const nativeTransport: KeyTransport = {
    path: address,
    // The helper owns its own end signal; reporting "already ended" here was a
    // landmine, since any caller trusting it would reconnect in a tight loop.
    ended: native.ended,
    close: (): void => {
      native.stop()
    },
  }
  active = nativeTransport

  return {
    path: address,
    ended: signal.ended,
    close(): void {
      closed = true
      clearTimeout(probe)
      if (fallback !== null) clearTimeout(fallback)
      try {
        active?.close()
      } catch {
        /* already gone */
      }
      signal.end()
    },
  }
}
