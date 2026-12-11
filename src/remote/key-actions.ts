/**
 * What each ordinary key does when pressed.
 *
 * The remote is a pointing device for a text conversation, so its keys drive the
 * editing primitives the browser already has rather than new behaviour: arrows
 * move the caret, the back arrow deletes one character, OK sends, and the volume
 * pair scrolls. Everything else is bound by the user.
 *
 * The DOM work lives in caret-ops.ts; this file only decides which primitive a
 * key runs.
 */
import {
  atEdge,
  caretToEdge,
  deleteOneCharacter,
  focusTarget,
  moveCaret,
  SCROLL_STEP,
  scrollBy,
} from './caret-ops.ts'
import { dispatchSyntheticKey } from '../input/synthetic.ts'
import { planSubmit } from '../input/submit.ts'
import { dispatchExpression, type KeyDefault } from './key-bindings.ts'
import { activate, moveColumn, moveRow, onBar, onField, openCard } from './popup-navigation.ts'

/**
 * Shortest gap between two actions of the same key.
 *
 * A remote is not a keyboard: a held or bouncing key can repeat faster than a
 * person can read the result, and every repeat that starts work is wasted.
 */
const REPEAT_MS = 100

/** When each key last acted, used to fold an accidental repeat. */
const lastRun = new Map<string, number>()

/**
 * Dispatch one synthetic key with the marker that keeps it out of the trigger
 * engine.
 *
 * Without the marker the page sees its own output as user input, and a key bound
 * to the same combination would fire again — the loop that made repeated presses
 * unresponsive.
 * @param key - the `key` value to send.
 * @param code - the matching `code` value.
 */
function sendKey(key: string, code: string): void {
  const target = document.activeElement
  if (!(target instanceof HTMLElement)) return
  dispatchSyntheticKey(target, { key, code, bubbles: true, cancelable: true, composed: true })
}

/**
 * Run the action for one fixed key.
 *
 * @param key - the key that went down.
 * @param source - a real press or the repeat timer, which skips the debounce.
 * @returns whether the key did anything.
 */
export function runFixedKey(key: string, source: 'down' | 'repeat' = 'down'): boolean {
  // A hold repeats on its own clock, so only a real press is folded here: two
  // presses that arrive together are a bounce, while a repeat is intended.
  if (source === 'down') {
    const now = Date.now()
    const previous = lastRun.get(key) ?? 0
    if (now - previous < REPEAT_MS) return true
    lastRun.set(key, now)
  }

  switch (key) {
    case 'left':
    case 'right': {
      // While a card's option is highlighted, the horizontal keys have nothing
      // to move: there is no caret there. The field is reached with up/down.
      const card = openCard()
      // A bar has columns, so the horizontal keys walk it. An option has none
      // and the field has a caret, so each keeps its own meaning.
      if (card !== null) {
        if (onBar(card)) {
          moveColumn(card, key === 'right' ? 1 : -1)
          return true
        }
        if (!onField(card)) return true
      }
      if (focusTarget() === null) return true
      // One frame for a rich editor to install its own selection after focus.
      requestAnimationFrame(() => {
        if (!moveCaret(key === 'left' ? 'backward' : 'forward', 'character')) {
          sendKey(
            key === 'left' ? 'ArrowLeft' : 'ArrowRight',
            key === 'left' ? 'ArrowLeft' : 'ArrowRight',
          )
        }
      })
      return true
    }
    case 'up':
    case 'down': {
      // A question card is the one surface where these keys are not about the
      // caret: they walk its rows. The card decides what OK then means.
      const card = openCard()
      if (card !== null) {
        moveRow(card, key === 'down' ? 1 : -1)
        return true
      }
      if (focusTarget() === null) return true
      requestAnimationFrame(() => {
        // At an end the browser clamps instead of wrapping; a remote's up arrow
        // on the first line should reach the start, not stay put.
        const edge = atEdge(key === 'up' ? 'start' : 'end')
        if (edge === true) {
          caretToEdge(key === 'down')
          return
        }
        if (!moveCaret(key === 'up' ? 'backward' : 'forward', 'line')) {
          sendKey(key === 'up' ? 'ArrowUp' : 'ArrowDown', key === 'up' ? 'ArrowUp' : 'ArrowDown')
        }
      })
      return true
    }
    case 'back': {
      deleteOneCharacter()
      return true
    }
    case 'ok': {
      // In a card, OK presses whatever is highlighted: an option toggles or is
      // chosen, the field receives Return. Both are the card's own gestures.
      const card = openCard()
      if (card !== null && activate(card)) return true
      const run = planSubmit()
      if (run === null) return true
      run()
      return true
    }
    case 'volume_up':
    case 'volume_down': {
      // A card gives these keys meanings of its own — collapsing and dismissing —
      // so the plugin stays out of the way while one is open. Overriding them
      // paged the questionnaire and collapsed it at the same time.
      if (openCard() !== null) return false
      scrollBy(key === 'volume_up' ? -SCROLL_STEP : SCROLL_STEP)
      return true
    }
    default:
      lastRun.delete(key)
      return false
  }
}

/**
 * Run a bindable key's default.
 *
 * Called only after the key has no usable recorded binding, which is what makes
 * clearing a binding restore the key's own meaning instead of leaving it dead.
 * An action default goes through the same primitive the fixed keys use, so the
 * back key and the YouTube key cannot behave differently.
 * @param fallback - the default to run.
 * @returns whether it acted.
 */
export function runKeyDefault(fallback: KeyDefault): boolean {
  if (fallback.kind === 'action') {
    if (fallback.action !== 'backspace') return false
    deleteOneCharacter()
    return true
  }
  return dispatchExpression(fallback.expression)
}
