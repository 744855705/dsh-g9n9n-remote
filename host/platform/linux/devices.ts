/**
 * The remotes this machine has seen.
 *
 * A remote reaches the host twice — once as a Bluetooth device carrying its
 * microphone, once as a raw report device carrying its keys — and the two are
 * joined by the address the firmware reports. That address is also what tells
 * two identical remotes apart: the product id is the same on every unit, so a
 * plugin bound to it would mix the keys of one into the speech of another.
 *
 * Discovery reads the kernel's own view rather than asking the user to type an
 * address, because the kernel already has it and typing a colon-separated
 * string is a worse interface than picking a row.
 */
import { readdirSync, readFileSync } from 'node:fs'

/** The remote's ids, as sysfs prints them in `HID_ID`. */
export const HID_ID = '0005:000018D1:00009450'

/** Where sysfs publishes the raw report devices. */
const HIDRAW_ROOT = '/sys/class/hidraw'

/** One remote that is currently connected. */
export interface Discovered {
  /** Bluetooth address, upper-case with colons. */
  readonly address: string
  /** The name the device reports, for a person to recognise. */
  readonly name: string
  /** The sysfs node carrying its reports. */
  readonly path: string
}

/**
 * Read one hidraw device's identity.
 * @param entry - the directory name under the hidraw class.
 * @returns the identity, or null when it is not a remote.
 */
function identityOf(entry: string): Discovered | null {
  let text: string
  try {
    text = readFileSync(`${HIDRAW_ROOT}/${entry}/device/uevent`, 'utf8')
  } catch {
    return null
  }
  const id = /^HID_ID=(.+)$/m.exec(text)?.[1]?.trim()
  if (id !== HID_ID) return null
  // The address is what the microphone side knows the remote by, and the only
  // field that differs between two units of the same model.
  const address = /^HID_UNIQ=(.+)$/m.exec(text)?.[1]?.trim().toUpperCase()
  if (address === undefined || address === '') return null
  const name = /^HID_NAME=(.+)$/m.exec(text)?.[1]?.trim() ?? 'Chromecast Remote'
  return { address, name, path: `/dev/${entry}` }
}

/**
 * Every remote currently connected.
 *
 * A remote that reconnects can be given a different node number, so the same
 * address may appear twice during a handover; the first is kept and the rest
 * ignored, because they are the same remote.
 * @returns the remotes, in the order the kernel lists them.
 */
export function discover(): Discovered[] {
  let entries: string[]
  try {
    entries = readdirSync(HIDRAW_ROOT)
  } catch {
    return []
  }
  const found: Discovered[] = []
  const seen = new Set<string>()
  for (const entry of entries) {
    const device = identityOf(entry)
    if (device === null || seen.has(device.address)) continue
    seen.add(device.address)
    found.push(device)
  }
  return found
}

/**
 * The node for one remote.
 * @param address - its Bluetooth address.
 * @returns the device path, or null when it is not connected.
 */
export function deviceAt(address: string): Discovered | null {
  // A caller that forgot the argument should see "not connected", not a crash
  // inside a method call: the message it would produce names the wrong problem.
  if (typeof address !== 'string' || address === '') return null
  const wanted = address.toUpperCase()
  return discover().find(device => device.address === wanted) ?? null
}

/**
 * Which remote to use when the user has not chosen one.
 *
 * One connected remote is unambiguous, so it is adopted without asking: making
 * the user open a settings page to select the only possibility would be a
 * question with one answer. Two or more is a real choice, and guessing would
 * silently drive the wrong device.
 * @param chosen - the address last selected, if any.
 * @returns the address to use, or null when a choice is needed.
 */
export function resolveAddress(chosen: string | null | undefined): string | null {
  const remotes = discover()
  if (chosen !== null && chosen !== undefined) {
    const match = remotes.find(device => device.address === chosen.toUpperCase())
    if (match !== undefined) return match.address
  }
  if (remotes.length === 1) return remotes[0].address
  return null
}
