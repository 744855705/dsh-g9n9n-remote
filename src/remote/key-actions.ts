/**
 * What each ordinary key does when pressed.
 *
 * The remote is a pointing device for a text conversation, so its keys drive the
 * editing primitives the browser already has rather than new behaviour: arrows
 * move the caret, the back arrow deletes one character, OK sends, and the volume
 * pair scrolls. Everything else is bound by the user.
 *
 * Two rules keep this honest. First, the caret is moved through `Selection.modify`
 * rather than by dispatching arrow keys: a synthetic key would bubble to the page,
 * where the trigger engine would treat it as a shortcut and start a whole dictation
 * — repeated presses then stack captures until the tab dies. Second, nothing here
 * walks the editor's text: a range comparison answers "at the start?" in constant
 * time, while serialising the contents grows with the conversation.
 */
import { liveTarget } from '../input/insertion.ts'
import { activate, moveColumn, moveRow, onBar, onField, openCard } from './popup-navigation.ts'
import { planSubmit } from '../input/submit.ts'
import { classify } from '../input/targets.ts'
import { dispatchExpression, type KeyDefault } from './key-bindings.ts'

/**
 * How far one volume press scrolls.
 *
 * Small on purpose: a remote is held in the hand and pressed repeatedly, so a
 * page per press would overshoot everything the user wanted to read.
 */
const SCROLL_STEP = 120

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
  for (const type of ['keydown', 'keyup'] as const) {
    const event = new KeyboardEvent(type, {
      key,
      code,
      bubbles: true,
      cancelable: true,
      composed: true,
    })
    Object.defineProperty(event, 'g9n9nSynthetic', { value: true })
    target.dispatchEvent(event)
  }
}

/**
 * Delete one character before the caret.
 *
 * Not a synthetic Backspace: a rich editor decides for itself whether to honour
 * an untrusted key event, and the ones here do not — the key silently did
 * nothing. `execCommand('delete')` is the same primitive the transcript path
 * already uses to write text, so it reaches the editor's own model instead of
 * guessing at it. The event the command fires keeps the current key marking,
 * so it still cannot be mistaken for the user typing.
 */
function deleteBackward(): void {
  const active = document.activeElement

  // A field is edited through its value first, and only then through the
  // editing command. The command reports success even where it does nothing —
  // at the start of a line it will not remove the break — so trusting it would
  // leave the key dead exactly where a person presses it most, and a line feed
  // is one character in a value, which a slice removes like any other.
  if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
    const start = active.selectionStart ?? active.value.length
    const end = active.selectionEnd ?? start
    if (start === 0 && end === 0) return
    const from = start === end ? start - 1 : start
    const next = active.value.slice(0, from) + active.value.slice(end)
    const prototype =
      active instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
    if (setter === undefined) return
    setter.call(active, next)
    try {
      active.setSelectionRange(from, from)
    } catch {
      /* some types refuse */
    }
    active.dispatchEvent(new Event('input', { bubbles: true }))
    return
  }

  // A rich editor owns its own model. The editing command edits the DOM behind
  // its back, and an editor that reconciles on the next frame puts the text
  // back — which is why a line break deleted once would not delete again.
  // `beforeinput` is the door these editors actually listen at, and it is the
  // same one the transcript path uses to write, so the two behave alike.
  const root =
    active instanceof Element
      ? active.closest('[contenteditable="true"], [contenteditable=""]')
      : null
  const target = root ?? active
  if (!(target instanceof HTMLElement)) return

  const before = target.innerText ?? target.textContent ?? ''
  const event = new InputEvent('beforeinput', {
    inputType: 'deleteContentBackward',
    bubbles: true,
    cancelable: true,
    composed: true,
  })
  Object.defineProperty(event, 'g9n9nSynthetic', { value: true })
  target.dispatchEvent(event)

  // An editor that ignored the event left the text untouched; the editing
  // command is the only remaining option and is better than a dead key.
  const after = target.innerText ?? target.textContent ?? ''
  if (after === before) {
    try {
      document.execCommand('delete', false)
    } catch {
      // Nothing left to try: the editor refused both doors.
    }
  }
}

/**
 * Focus a target so caret operations have somewhere to land.
 *
 * Focus is not enough for a rich editor: Lexical reconciles its selection on the
 * frame after it gains focus, and a caret move issued before that is discarded.
 * @returns the focused element, or null when there is nothing to focus.
 */
function focusTarget(): HTMLElement | null {
  const focused = classify(document.activeElement)
  if (focused !== null) return focused.element
  const target = liveTarget()
  if (target === null) return null
  try {
    target.element.focus({ preventScroll: true })
  } catch {
    return null
  }
  return target.element
}

/**
 * Move the caret with the selection API.
 *
 * `modify` is what a caret is for: it moves without producing any event, so the
 * page can never react to its own movement. Boundaries are handled by the caller,
 * because the browser clamps at the ends instead of wrapping.
 * @param direction - which way the caret should travel.
 * @param unit - `character` for left and right, `line` for up and down.
 * @returns whether the selection was moved.
 */
function moveCaret(
  direction: 'forward' | 'backward',
  unit: 'character' | 'line',
  extend = false,
): boolean {
  const selection = document.getSelection()
  if (selection === null) return false
  const modify = (selection as unknown as { modify?: (a: string, b: string, c: string) => void })
    .modify
  if (typeof modify !== 'function') return false
  try {
    modify.call(selection, extend ? 'extend' : 'move', direction, unit)
    return true
  } catch {
    return false
  }
}

/**
 * The editor the caret is inside, if any.
 * @returns the contenteditable root, or null.
 */
function caretEditor(): Element | null {
  const selection = document.getSelection()
  if (selection === null || selection.rangeCount === 0) return null
  const node: Node = selection.getRangeAt(0).startContainer
  const element = node instanceof Element ? node : node.parentElement
  return element?.closest('[contenteditable="true"], [contenteditable=""]') ?? null
}

/**
 * Whether the caret sits at one end of its editor.
 *
 * A range comparison answers this without touching the text, so the cost does not
 * grow with the length of the conversation.
 * @param where - which end to test.
 * @returns whether the caret is there, or null when there is no caret to test.
 */
function atEdge(where: 'start' | 'end'): boolean | null {
  const selection = document.getSelection()
  if (selection === null || selection.rangeCount === 0) return null
  const editor = caretEditor()
  if (editor === null) return null
  const caret = selection.getRangeAt(0)
  const edge = document.createRange()
  edge.selectNodeContents(editor)
  if (where === 'start') {
    edge.setEnd(caret.startContainer, caret.startOffset)
    return edge.toString().length === 0
  }
  edge.setStart(caret.endContainer, caret.endOffset)
  return edge.toString().length === 0
}

/**
 * Put the caret at one end of an editor.
 * @param atEnd - true for the end, false for the start.
 */
function caretToEdge(atEnd: boolean): void {
  const editor = caretEditor()
  const selection = document.getSelection()
  if (editor === null || selection === null) return
  const range = document.createRange()
  range.selectNodeContents(editor)
  range.collapse(!atEnd)
  selection.removeAllRanges()
  selection.addRange(range)
}

/**
 * Scroll the nearest scrollable ancestor, or the window.
 *
 * The message list is its own scroll container, so `window.scrollBy` alone would
 * move the wrong thing whenever the list has focus.
 * @param delta - pixels to move; negative goes up.
 */
function scrollBy(delta: number): void {
  let node: Element | null =
    document.activeElement instanceof Element ? document.activeElement : null
  while (node !== null && node !== document.body && node !== document.documentElement) {
    const style = getComputedStyle(node)
    const scrollable =
      (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight
    if (scrollable) {
      node.scrollBy({ top: delta, behavior: 'auto' })
      return
    }
    node = node.parentElement
  }
  window.scrollBy({ top: delta, behavior: 'auto' })
}

/**
 * Delete one character before the caret, in whatever is being edited.
 *
 * Focus first: a remote press arrives while the eye is on the conversation, and
 * a caret operation with nothing focused would land nowhere. The frame of grace
 * is for rich editors, which install their own selection after gaining focus.
 */
function deleteOneCharacter(): void {
  if (focusTarget() === null) return
  requestAnimationFrame(() => {
    deleteBackward()
  })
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
