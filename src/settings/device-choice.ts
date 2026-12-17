/**
 * What the remote selector shows for one host reply.
 *
 * A single connected remote that is already the one in use is not a choice.
 * Anything else is: several connected remotes stay selectable even when one of
 * them is the remembered remote, or the settings page could never switch away
 * from it.
 */

/** One connected remote, as the host lists it. */
export interface FoundRemote {
  /** Bluetooth address the host accepts. */
  readonly address: string
  /** Display name reported by discovery. */
  readonly name: string
}

/** What the host answers from the devices route. */
export interface DevicesReply {
  /** Every connected remote. */
  readonly available: readonly FoundRemote[]
  /** The remembered address, or null when none was chosen. */
  readonly chosen: string | null
}

/** Locale key naming the state sentence. */
export type DeviceHint =
  'settings.deviceNone' | 'settings.deviceStale' | 'settings.deviceOnly' | 'settings.deviceMany'

/** The decision the selector block renders. */
export interface DeviceChoice {
  /** Sentence describing the choice. */
  readonly hint: DeviceHint
  /** Whether the selector has to be rendered. */
  readonly showSelector: boolean
  /** Whether the remembered remote is among the connected ones. */
  readonly chosenHere: boolean
}

/**
 * Decide whether a selector is needed and which sentence introduces it.
 * @param reply - the host's devices reply.
 * @returns the hint key, whether to show a selector, and whether the choice is present.
 */
export function deviceChoice(reply: DevicesReply): DeviceChoice {
  const none = reply.available.length === 0
  const single = reply.available.length === 1
  const chosenHere =
    reply.chosen !== null && reply.available.some(found => found.address === reply.chosen)
  const showSelector = !none && (!single || !chosenHere)
  const hint: DeviceHint = none
    ? 'settings.deviceNone'
    : showSelector
      ? single
        ? 'settings.deviceStale'
        : 'settings.deviceMany'
      : 'settings.deviceOnly'
  return { hint, showSelector, chosenHere }
}
