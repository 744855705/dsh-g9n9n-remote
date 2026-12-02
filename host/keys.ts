/**
 * The 14 ordinary keys, decoded from the G9N9N's HID reports.
 *
 * This batch (HID 0x011B) sends report 2: one 16-bit little-endian Consumer
 * Control usage per report, 2 bytes, with 00 00 meaning every key is up. It is
 * the same encoding the reference implementation reads, kept here so the
 * mapping table and the decoder cannot drift apart.
 */

/** Keys the remote can report, in the order the settings page lists them. */
export const KEYS = [
  'power', 'up', 'down', 'left', 'right', 'ok', 'back',
  'home', 'mute', 'volume_up', 'volume_down', 'youtube', 'netflix', 'input',
] as const

/** One of the remote's ordinary keys. */
export type RemoteKey = (typeof KEYS)[number]

/** Consumer-page usage for each key. */
export const USAGE: Record<number, RemoteKey> = {
  0x0041: 'ok',
  0x0042: 'up',
  0x0043: 'down',
  0x0044: 'left',
  0x0045: 'right',
  0x00e2: 'mute',
  0x00e9: 'volume_up',
  0x00ea: 'volume_down',
  0x0223: 'home',
  0x0224: 'back',
  0x0077: 'youtube',
  0x0078: 'netflix',
  0x019e: 'power',
  0x0189: 'input',
  0x0089: 'input',
}

/**
 * Decode one report into the keys it holds down.
 *
 * A zero report is the release edge, not an unknown key: it must clear the
 * held set so a pointer that never sent a second usage still settles.
 * @param data - notification body, without or with a leading report id.
 * @returns the pressed keys.
 */
export function keysOf(data: Uint8Array): Set<RemoteKey> {
  const pressed = new Set<RemoteKey>()
  let bytes = data
  // Some transports hand the report id over with the payload; a 2-byte body
  // is already complete, so only strip an id when the length proves one.
  if (bytes.length % 2 === 1 && bytes[0] === 0x02) bytes = bytes.subarray(1)
  for (let at = 0; at + 1 < bytes.length; at += 2) {
    const usage = bytes[at] | (bytes[at + 1] << 8)
    if (usage === 0) continue
    const key = USAGE[usage]
    if (key !== undefined) pressed.add(key)
  }
  return pressed
}

/** A key edge, as the mapping table consumes it. */
export interface KeyEdge {
  readonly key: RemoteKey
  readonly kind: 'down' | 'up'
}

/**
 * Turn a report into the edges it implies since the previous one.
 *
 * Reports are level-triggered snapshots, so an edge only exists in the
 * difference; a key still held across two reports produces nothing.
 * @param previous - keys held before this report.
 * @param next - keys held according to this report.
 * @returns released keys first, then newly pressed ones.
 */
export function edgesOf(previous: ReadonlySet<RemoteKey>, next: ReadonlySet<RemoteKey>): KeyEdge[] {
  const edges: KeyEdge[] = []
  for (const key of previous) if (!next.has(key)) edges.push({ key, kind: 'up' })
  for (const key of next) if (!previous.has(key)) edges.push({ key, kind: 'down' })
  return edges
}
