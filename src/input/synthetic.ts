/**
 * The one way this plugin fakes a key press.
 *
 * Three places dispatch a key the user did not type: a recorded binding, a
 * fixed key's fallback when the selection API cannot move, and OK on a card's
 * field. Every one of them has to carry the same marker, because the trigger
 * engine ignores marked events — without it the page would treat the plugin's
 * own output as user input and fire the shortcut that produced it.
 */

/** The property the trigger engine checks. */
const SYNTHETIC = 'g9n9nSynthetic'

/**
 * Dispatch one synthetic key event.
 * @param target - the element to dispatch on.
 * @param type - keydown or keyup.
 * @param init - the KeyboardEvent init; `key` and `code` travel here.
 */
export function syntheticKeyEvent(
  target: HTMLElement,
  type: 'keydown' | 'keyup',
  init: KeyboardEventInit,
): void {
  const event = new KeyboardEvent(type, init)
  Object.defineProperty(event, SYNTHETIC, { value: true })
  target.dispatchEvent(event)
}

/**
 * Press and release one synthetic key.
 * @param target - the element to dispatch on.
 * @param init - the KeyboardEvent init; `key` and `code` travel here.
 */
export function dispatchSyntheticKey(target: HTMLElement, init: KeyboardEventInit): void {
  syntheticKeyEvent(target, 'keydown', init)
  syntheticKeyEvent(target, 'keyup', init)
}
