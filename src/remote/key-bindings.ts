/**
 * Which keys the user has bound, and to what.
 *
 * Six keys carry no fixed meaning, so the page lets the user record a
 * combination for each and stores it beside the trigger lists. The text form is
 * the same one `trigger/expression.ts` parses, so there is one vocabulary for
 * "a key combination" in this plugin rather than two that drift apart.
 */
import { parseTrigger, type Trigger } from '../trigger/expression.ts'

const BINDINGS_KEY = 'dsh.g9n9n-remote.key-bindings'

/** Keys with no fixed behaviour; the user decides what each does. */
export const BINDABLE_KEYS = ['home', 'mute', 'youtube', 'netflix', 'input', 'power'] as const

/** One key the user may configure. */
export type BindableKey = (typeof BINDABLE_KEYS)[number]

/** Key to expression, as stored. */
export type KeyBindings = Readonly<Record<string, string>>

/**
 * Read the stored bindings.
 * @returns key to expression, or an empty map when nothing is stored.
 */
export function loadKeyBindings(): KeyBindings {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(BINDINGS_KEY) ?? '{}')
    if (raw === null || typeof raw !== 'object') return {}
    const out: Record<string, string> = {}
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof value === 'string' && value.trim() !== '') out[key] = value
    }
    return out
  } catch {
    return {}
  }
}

/**
 * Persist the bindings.
 * @param bindings - key to expression.
 */
export function saveKeyBindings(bindings: KeyBindings): void {
  try { localStorage.setItem(BINDINGS_KEY, JSON.stringify(bindings)) } catch { /* a private window keeps nothing */ }
}

/**
 * Set one key's binding, or clear it when the expression is empty.
 * @param key - the remote key.
 * @param expression - the combination, or an empty string to unbind.
 * @returns the new bindings.
 */
export function withBinding(bindings: KeyBindings, key: string, expression: string): KeyBindings {
  const next: Record<string, string> = { ...bindings }
  if (expression.trim() === '') delete next[key]
  else next[key] = expression
  return next
}

/**
 * Parse a binding into the trigger it describes.
 * @param expression - the stored text.
 * @returns the trigger, or null when it cannot be parsed.
 */
export function triggerOf(expression: string): Trigger | null {
  return parseTrigger(expression)
}

/**
 * Run the binding for one key, if it has one.
 *
 * The combination is delivered as a synthetic key event to the focused
 * element, which is what makes a remote key able to stand in for any shortcut
 * the page already understands.
 * @param key - the remote key that went down.
 * @param bindings - what the user stored.
 * @returns whether a binding ran.
 */
export function runBinding(key: string, bindings: KeyBindings): boolean {
  const expression = bindings[key]
  if (expression === undefined) return false
  const trigger = triggerOf(expression)
  if (trigger === null || trigger.kind !== 'key') return false
  const target = document.activeElement
  if (!(target instanceof HTMLElement)) return false
  const options: KeyboardEventInit = {
    key: trigger.code,
    code: trigger.code,
    ctrlKey: trigger.ctrl,
    altKey: trigger.alt,
    shiftKey: trigger.shift,
    metaKey: trigger.meta,
    bubbles: true,
    cancelable: true,
    composed: true,
  }
  for (const type of ['keydown', 'keyup'] as const) {
    const event = new KeyboardEvent(type, options)
    // Marked, so the trigger engine does not treat the plugin's own key as the
    // user pressing it again.
    Object.defineProperty(event, 'g9n9nSynthetic', { value: true })
    target.dispatchEvent(event)
  }
  return true
}

