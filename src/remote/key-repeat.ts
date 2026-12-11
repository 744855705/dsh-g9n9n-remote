/**
 * Holding a key to repeat it.
 *
 * The remote reports a press and a release and nothing in between, so a held
 * key arrives once. A caret that has to be nudged across a line, a sentence
 * that has to be erased a character at a time, or a bound shortcut the user
 * wants to fire repeatedly would then need a press per step — which is not how
 * a remote is used.
 *
 * Every key the plugin handles repeats; the voice key does not, because it is
 * not a HID key at all (it travels over ATVV and drives the microphone). The
 * repeat is driven here, at the input edge, rather than inside each action: one
 * timer per held key means every repeating key behaves the same way, and an
 * action stays a single step that the caller may call again.
 */
import { HID_KEYS } from './key-bindings.ts'

/** Keys that repeat while held: every HID key; the voice key is not one. */
export const REPEATING = new Set<string>(HID_KEYS)

/** How long a key must be held before it starts repeating. */
const HOLD_MS = 500

/** Delay between repeated actions once the hold has started. */
const REPEAT_MS = 80

/** What a hold calls once it is repeating. */
type Run = () => void

/** The one hold in progress, if any. */
let timer: ReturnType<typeof setTimeout> | null = null
/** The interval between repeats, once the delay has elapsed. */
let interval: ReturnType<typeof setInterval> | null = null
/** The hold currently running, so a release can tell whether it owns it. */
let heldKey: string | null = null

/**
 * Stop repeating, whatever is repeating.
 */
function stop(): void {
  if (timer !== null) clearTimeout(timer)
  if (interval !== null) clearInterval(interval)
  timer = null
  interval = null
  heldKey = null
}

/**
 * Schedule repeats while the key stays down.
 *
 * The press itself is the caller's to perform: it has already happened by the
 * time this is called, and running it here as well would act twice on one
 * press — a delete that removes two characters, a walk that skips every other
 * row.
 * @param key - the key that went down.
 * @param run - what one further step does.
 */
export function pressAndHold(key: string, run: Run): void {
  // A fresh press always replaces an older hold: two held keys would interleave
  // their repeats and produce movement nobody asked for.
  stop()
  if (!REPEATING.has(key)) return
  heldKey = key
  timer = setTimeout(() => {
    timer = null
    interval = setInterval(run, REPEAT_MS)
  }, HOLD_MS)
}

/**
 * Stop repeating when the key comes up.
 * @param key - the key that went up.
 */
export function release(key: string): void {
  // Only the key that owns the hold stops it: another key's release must not
  // cancel a hold that is still under the user's thumb.
  if (heldKey !== null && heldKey !== key) return
  stop()
}

/**
 * Stop any hold; used when the link drops or the page unloads.
 */
export function releaseAll(): void {
  stop()
}
