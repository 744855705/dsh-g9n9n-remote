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

/** Keys the plugin leaves alone, stored beside the bindings. */
const IGNORED_KEY = 'dsh.g9n9n-remote.key-ignored'

/** Keys with no fixed behaviour; the user decides what each does. */
export const BINDABLE_KEYS = ['home', 'mute', 'youtube', 'netflix', 'input', 'power'] as const

/** One key the user may configure. */
export type BindableKey = (typeof BINDABLE_KEYS)[number]

/**
 * Every key the kernel reports over HID.
 *
 * The voice key is deliberately absent: it travels over ATVV rather than HID,
 * and which microphone it drives is the microphone switch's decision.
 */
export const HID_KEYS = [
  'up',
  'down',
  'left',
  'right',
  'ok',
  'back',
  'volume_up',
  'volume_down',
  ...BINDABLE_KEYS,
] as const

/**
 * What a bindable key does when the user has not bound it to anything.
 *
 * The default is a fallback, not a binding: clearing the recorded combination
 * puts the key back on this, which is what makes "delete it" mean "restore the
 * default" rather than "make the key dead".
 */
export type KeyDefault =
  /** An editing primitive this plugin already implements. */
  | { readonly kind: 'action'; readonly action: 'backspace' }
  /** A key combination dispatched exactly like a recorded binding. */
  | { readonly kind: 'expression'; readonly expression: string }

/** The defaults the bindable keys fall back to. */
export const KEY_DEFAULTS: Readonly<Record<string, KeyDefault>> = {
  // The two keys a person reaches for while typing a reply: one erases the
  // slip of the last word, the other breaks the line instead of sending it.
  youtube: { kind: 'action', action: 'backspace' },
  netflix: { kind: 'expression', expression: 'Shift+Enter' },
}

/**
 * Read the default for one key.
 * @param key - the remote key.
 * @returns its default, or undefined when a key without one is cleared.
 */
export function defaultOf(key: string): KeyDefault | undefined {
  return KEY_DEFAULTS[key]
}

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
  try {
    localStorage.setItem(BINDINGS_KEY, JSON.stringify(bindings))
  } catch {
    /* a private window keeps nothing */
  }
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

/** Keys the plugin does not handle at all; the system keeps whatever it gets. */
export type IgnoredKeys = readonly string[]

/**
 * Read the keys the user left to the system.
 * @returns the key ids, or an empty list when nothing is stored.
 */
export function loadIgnoredKeys(): IgnoredKeys {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(IGNORED_KEY) ?? '[]')
    if (!Array.isArray(raw)) return []
    return raw.filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== '')
  } catch {
    return []
  }
}

/**
 * Persist the keys the plugin should leave alone.
 * @param keys - key ids.
 */
export function saveIgnoredKeys(keys: IgnoredKeys): void {
  try {
    localStorage.setItem(IGNORED_KEY, JSON.stringify([...keys]))
  } catch {
    /* a private window keeps nothing */
  }
}

/**
 * Set one key's pass-through state.
 * @param keys - the current list.
 * @param key - the remote key.
 * @param ignored - whether the plugin should stop handling it.
 * @returns the new list, without duplicates.
 */
export function withIgnored(keys: IgnoredKeys, key: string, ignored: boolean): IgnoredKeys {
  const rest = keys.filter(entry => entry !== key)
  return ignored ? [...rest, key] : rest
}

/**
 * Whether the plugin should leave one key alone.
 * @param key - the remote key that went down.
 * @param keys - the stored list.
 * @returns whether the key is the system's.
 */
export function isIgnored(key: string, keys: IgnoredKeys): boolean {
  return keys.includes(key)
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
  return dispatchExpression(expression)
}

/**
 * Deliver one key combination to the focused element.
 *
 * Shared by a recorded binding and by an expression default, so the two can
 * never disagree about what "run this combination" means.
 * @param expression - the text form, e.g. `Ctrl+Shift+Space`.
 * @returns whether an event was dispatched.
 */
export function dispatchExpression(expression: string): boolean {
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
