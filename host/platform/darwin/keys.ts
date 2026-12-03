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
  let finish: () => void = () => {}
  const ended = new Promise<void>((resolve) => { finish = resolve })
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

  const native = await startHelper('keys', [address], (message) => {
    if (message.event === 'report' && typeof message.data === 'string') {
      deliver(new Uint8Array(Buffer.from(message.data, 'hex')))
    }
  }, () => { if (!closed && active === nativeTransport) finish() })

  const nativeTransport: KeyTransport = {
    path: address,
    ended: Promise.resolve(),
    close: (): void => { native.stop() },
  }
  active = nativeTransport

  // If the native path produces nothing, the batch is one of the short-report ones
  // and the log is the only remaining source.
  const fallback = setTimeout(() => {
    if (closed || sawReport) return
    void (async () => {
      if (!isProfileInstalled()) {
        handlers.onSilent?.(
          'this remote sends reports macOS drops; install the Bluetooth logging profile on the settings page to read its keys',
        )
        return
      }
      try {
        native.stop()
        const logTransport = await openLogKeys(address, {
          onReport: (data) => {
            if (!sawReport) handlers.onPath?.('log')
            sawReport = true
            handlers.onReport(data)
          },
        })
        if (closed) { logTransport.close(); return }
        active = logTransport
        logTransport.ended.then(() => { finish() })
      } catch (error) {
        handlers.onSilent?.(error instanceof Error ? error.message : String(error))
      }
    })()
  }, NATIVE_PROBE_MS)

  return {
    path: address,
    ended,
    close(): void {
      closed = true
      clearTimeout(fallback)
      try { active?.close() } catch { /* already gone */ }
      finish()
    },
  }
}
