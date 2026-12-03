/**
 * The helper's line protocol, as a pure function over bytes.
 *
 * The framing rules are the part that breaks silently: a chunk that ends mid-line
 * must not lose its tail, two lines in one chunk must both arrive, and a line
 * that is not JSON must be skipped rather than take the stream down with it.
 * Putting that in a function keeps it testable without a remote or a subprocess.
 */

/** One decoded message, as the helper sends it. */
export interface HelperMessage {
  /**
   * `ended` is a link that finished, `error` is a helper that failed.
   *
   * The two used to be the same event, which meant a remote going to sleep looked
   * like a broken helper and had the host kill a process that was working fine.
   */
  readonly event: 'ready' | 'frame' | 'report' | 'devices' | 'access' | 'ended' | 'error'
  /** Hex payload of a frame or report. */
  readonly data?: string
  /** Why the helper failed, or why the link ended. */
  readonly reason?: string
  /** What `list` found. */
  readonly devices?: ReadonlyArray<{ name?: string; serial?: string }>
  /** Input Monitoring, as the system answers it. */
  readonly inputMonitoring?: 'granted' | 'denied' | 'undecided'
}

/** What a chunk of stdout yielded. */
export interface ParsedChunk {
  /** Whole messages, in the order they arrived. */
  readonly messages: readonly HelperMessage[]
  /** The unfinished tail, to be prefixed to the next chunk. */
  readonly rest: string
}

/**
 * Split one chunk of a line protocol into whole messages.
 * @param buffer - what was pending from earlier plus the new chunk.
 * @returns the messages and the tail that is not a whole line yet.
 */
export function parseChunk(buffer: string): ParsedChunk {
  const messages: HelperMessage[] = []
  let rest = buffer
  let cut = rest.indexOf('\n')
  while (cut !== -1) {
    const line = rest.slice(0, cut)
    rest = rest.slice(cut + 1)
    cut = rest.indexOf('\n')
    // A blank line is the helper's spacing, not a message.
    if (line.trim() === '') continue
    try {
      const value = JSON.parse(line) as unknown
      // An object with a known event name is a message; anything else is not,
      // and skipping it keeps a stray print from breaking the stream.
      if (value !== null && typeof value === 'object' && typeof (value as { event?: unknown }).event === 'string') {
        messages.push(value as HelperMessage)
      }
    } catch { /* not JSON: skip the line, keep the stream */ }
  }
  return { messages, rest }
}
