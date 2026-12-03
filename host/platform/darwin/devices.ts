/**
 * The remotes this Mac can see.
 *
 * A remote reaches this host twice — once as a Bluetooth device carrying its
 * microphone, once as a raw report device carrying its keys — and the two are
 * joined by the address the firmware reports. That address is also what tells
 * two identical remotes apart: every unit shares the model's vendor and product
 * ids, so a plugin bound to those alone would mix the keys of one into the
 * speech of another.
 *
 * Where the answer comes from is the platform's business, and this is where
 * macOS differs from Linux. Linux reads the kernel's hidraw class, which already
 * holds the identity and the node. macOS exposes no such file: a BLE HID device
 * belongs to `bluetoothd`, and the system's own view is the only one this
 * process can read without a native helper. `system_profiler` prints that view
 * as JSON and answers in a fraction of a second, so it is asked on demand.
 *
 * The system's report is parsed by a pure function so the matching itself can be
 * tested: a test that needed a paired remote would only ever run on one machine.
 *
 * The probe is asynchronous and its answer is reused for a few seconds. The
 * command measures about 200 ms here, and it used to run synchronously on every
 * settings-page open: that blocked the event loop, and with it every key frame
 * and audio packet the host was in the middle of handling.
 */
import { execFile } from 'node:child_process'

/** The model's ids, as the system reports them. */
export const VENDOR_ID = '0x18d1'
export const PRODUCT_ID = '0x9450'

/** What a person sees when the firmware reports no name. */
export const FALLBACK_NAME = 'Chromecast Remote'

/**
 * How long a discovery answer stays usable.
 *
 * Long enough that the settings page's several reads in one open cost one probe,
 * short enough that plugging a remote in is noticed without a restart. Discovery
 * is also the thing a user waits for when they press "Check again", which asks
 * for a fresh answer explicitly.
 */
export const DISCOVERY_TTL_MS = 5_000

/** One remote that is currently connected. */
export interface Discovered {
  /** Bluetooth address, upper-case with colons. */
  readonly address: string
  /** The name the device reports, for a person to recognise. */
  readonly name: string
  /** The device that carries its reports; on macOS the address is the handle. */
  readonly path: string
}

/**
 * Normalise an address printed by the system.
 * @param raw - the address as reported.
 * @returns the canonical upper-case colon form, or null when unusable.
 */
export function canonical(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const hex = raw.replace(/[^0-9a-fA-F]/gu, '').toUpperCase()
  if (hex.length !== 12) return null
  return hex.match(/.{2}/gu)?.join(':') ?? null
}

/**
 * Pick the remotes out of one `system_profiler` report.
 *
 * A remote that reconnects can be listed twice during a handover, so an address
 * is kept once: the two entries are the same remote.
 * @param report - the parsed JSON the system printed.
 * @returns every connected remote, in the order the system listed them.
 */
export function remotesFrom(report: unknown): Discovered[] {
  const controllers = (report as { SPBluetoothDataType?: unknown } | null)?.SPBluetoothDataType
  if (!Array.isArray(controllers)) return []
  const found: Discovered[] = []
  const seen = new Set<string>()
  for (const controller of controllers) {
    const connected = (controller as { device_connected?: unknown } | null)?.device_connected
    if (!Array.isArray(connected)) continue
    for (const entry of connected) {
      if (entry === null || typeof entry !== 'object') continue
      for (const [name, info] of Object.entries(entry as Record<string, unknown>)) {
        if (info === null || typeof info !== 'object') continue
        const device = info as Record<string, unknown>
        // Identity, not the name: a name is something a user can change and
        // another device can share, so it is not a contract.
        if (String(device.device_vendorID ?? '').toLowerCase() !== VENDOR_ID) continue
        if (String(device.device_productID ?? '').toLowerCase() !== PRODUCT_ID) continue
        const address = canonical(device.device_address)
        if (address === null || seen.has(address)) continue
        seen.add(address)
        // macOS hands out no hidraw-style node: the address is what every later
        // call is made with, so that is the handle the settings page reports.
        found.push({ address, name: name || FALLBACK_NAME, path: address })
      }
    }
  }
  return found
}

/**
 * Ask the system which Bluetooth devices are connected, without blocking.
 * @param timeoutMs - how long the system may take to answer.
 * @returns the parsed report, or null when the system could not be asked.
 */
function readReport(timeoutMs: number): Promise<unknown> {
  return new Promise((resolve) => {
    execFile('system_profiler', ['SPBluetoothDataType', '-json'], { encoding: 'utf8', timeout: timeoutMs }, (_error, stdout) => {
      try {
        resolve(JSON.parse(stdout))
      } catch {
        // "Nothing found" is the honest answer when the system will not say;
        // a probe that failed must not paint its own output over the plugin log.
        resolve(null)
      }
    })
  })
}

/** How long the system may take to answer a discovery probe. */
const DISCOVERY_TIMEOUT_MS = 10_000

/** A cached discovery answer and when it was taken. */
let cached: { value: Discovered[]; at: number } | null = null

/**
 * Every remote currently connected.
 * @param options - `fresh` skips the cache, for a user who just pressed "Check again".
 * @returns the remotes, in the order the system lists them.
 */
export async function discover(options: { fresh?: boolean } = {}): Promise<Discovered[]> {
  const now = Date.now()
  if (options.fresh !== true && cached !== null && now - cached.at < DISCOVERY_TTL_MS) {
    return cached.value
  }
  const value = remotesFrom(await readReport(DISCOVERY_TIMEOUT_MS))
  cached = { value, at: now }
  return value
}

/**
 * Forget the cached answer; used by tests and when a choice has to be re-checked.
 */
export function forgetDiscoveryCache(): void {
  cached = null
}

/**
 * Which remote to use when the user has not chosen one.
 *
 * One connected remote is unambiguous, so it is adopted without asking: making
 * the user open a settings page to select the only possibility would be a
 * question with one answer. Two or more is a real choice, and guessing would
 * silently drive the wrong device.
 * @param chosen - the address last selected, if any.
 * @param available - the remotes on hand; defaults to asking the system.
 * @returns the address to use, or null when a choice is needed.
 */
export async function resolveAddress(
  chosen: string | null | undefined,
  available?: readonly Discovered[],
): Promise<string | null> {
  const remotes = available ?? await discover()
  if (remotes.length === 0) return null
  const wanted = canonical(chosen)
  if (wanted !== null && remotes.some(remote => remote.address === wanted)) return wanted
  return remotes.length === 1 ? remotes[0].address : null
}
