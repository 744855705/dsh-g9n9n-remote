/**
 * Moving through a question card with the remote.
 *
 * A card is the one surface where the vertical keys do not mean "move the
 * caret": it offers options, buttons and a field, and the remote has no pointer.
 * So the card is walked as a grid — up and down change row, left and right
 * change column within a row — and OK presses whatever is highlighted.
 *
 * Nothing here reimplements the card's rules. OK presses the highlighted
 * element, which is exactly what a mouse does; the field is the exception only
 * because typing is not clicking, so it receives Return instead. Every
 * consequence — a single choice advancing, a multi choice toggling, an empty
 * answer being refused — stays in the component that already decides it.
 */
import { SELECTORS } from '../input/selectors.ts'

/** How a highlighted element is marked. */
const HIGHLIGHT = 'g9n9n-highlight'

/** A row of the card: one option, the field, or a bar of buttons. */
type Row =
  | { readonly kind: 'single'; readonly elements: [HTMLElement] }
  | { readonly kind: 'bar'; readonly elements: HTMLElement[] }

/**
 * Where the highlight sits, per card.
 *
 * Keyed by the card rather than held once, because two cards can be on screen
 * over a session and each has its own place the user left it. A single cursor
 * would carry one card's position into the other, which reads as the highlight
 * jumping to a row nobody walked to. A WeakMap also lets a closed card's entry
 * go with the node.
 */
interface Cursor {
  row: number
  column: number
}
const cursors = new WeakMap<HTMLElement, Cursor>()

/**
 * The cursor for one card, created on first use.
 * @param card - the open card.
 * @returns its cursor, which the caller may mutate.
 */
function cursorOf(card: HTMLElement): Cursor {
  const found = cursors.get(card)
  if (found !== undefined) return found
  const fresh: Cursor = { row: -1, column: 0 }
  cursors.set(card, fresh)
  return fresh
}

/**
 * The question card on screen, if any.
 * @returns the card, or null when no question is being asked.
 */
export function openCard(): HTMLElement | null {
  const card = document.querySelector<HTMLElement>(SELECTORS.questionCard)
  return card !== null && card.isConnected ? card : null
}

/**
 * The buttons that belong to the card's own furniture rather than to an option.
 *
 * Every button is taken and the option rows are then filtered out, because the
 * card gives its controls no stable names: two of them are icon-only and
 * labelled in the page's language. Position inside their bars is what the walk
 * uses, so a bar can gain a button without breaking this.
 * @param card - the open card.
 * @returns the bars, in reading order.
 */
function barsOf(card: HTMLElement): HTMLElement[][] {
  const bars: HTMLElement[][] = []
  for (const bar of card.querySelectorAll<HTMLElement>('div, footer')) {
    const direct = Array.from(bar.children).filter(
      (child): child is HTMLElement => child instanceof HTMLElement && child.tagName === 'BUTTON',
    )
    if (direct.length === 0) continue
    // A button inside an option is the option, not furniture.
    if (direct.some(button => button.closest('[role="radio"], [role="checkbox"]') !== null))
      continue
    bars.push(direct)
  }
  return bars
}

/**
 * The rows the vertical keys walk, in the order a person reads them.
 * @param card - the open card.
 * @returns one row per option, then the field, then each bar of buttons.
 */
export function rowsOf(card: HTMLElement): Row[] {
  const rows: Row[] = []
  for (const option of card.querySelectorAll<HTMLElement>('[role="radio"], [role="checkbox"]')) {
    rows.push({ kind: 'single', elements: [option] })
  }
  const field = card.querySelector<HTMLElement>(
    'textarea, input[type="text"], [contenteditable="true"]',
  )
  if (field !== null) rows.push({ kind: 'single', elements: [field] })
  for (const bar of barsOf(card)) {
    if (bar.length > 0) rows.push({ kind: 'bar', elements: bar })
  }
  return rows
}

/**
 * Take the highlight off one element, restoring what it looked like before.
 * @param element - the element to clean.
 */
function undecorate(element: HTMLElement): void {
  element.removeAttribute(HIGHLIGHT)
  element.style.outline = ''
  element.style.outlineOffset = ''
  element.style.borderRadius = ''
}

/**
 * Mark one element and clear every other mark.
 *
 * The whole card is scanned rather than a remembered list: a row that kept its
 * outline would stay ringed after the highlight moved on.
 * @param card - the open card.
 * @param element - the element to mark.
 */
function paint(card: HTMLElement, element: HTMLElement): void {
  for (const marked of card.querySelectorAll<HTMLElement>(`[${HIGHLIGHT}]`)) undecorate(marked)
  for (const marked of document.querySelectorAll<HTMLElement>(`[${HIGHLIGHT}]`)) undecorate(marked)
  element.setAttribute(HIGHLIGHT, '')
  // A ring rather than a background: an option already uses its background to
  // show whether it is selected, and the two states must stay distinguishable.
  element.style.outline = '2px solid #3b82f6'
  element.style.outlineOffset = '2px'
  element.style.borderRadius = '6px'
}

/**
 * Forget where the highlight was and clear it from the page.
 */
function reset(): void {
  for (const marked of document.querySelectorAll<HTMLElement>(`[${HIGHLIGHT}]`)) undecorate(marked)
}

/**
 * The element the highlight is on.
 * @param card - the open card.
 * @returns the element, or null when nothing is highlighted.
 */
export function highlighted(card: HTMLElement): HTMLElement | null {
  const rows = rowsOf(card)
  const cursor = cursorOf(card)
  const row = rows[cursor.row]
  return row?.elements[cursor.column] ?? null
}

/**
 * Move the highlight one row, keeping the column when the row is wide enough.
 * @param card - the open card.
 * @param step - +1 for down, -1 for up.
 * @returns whether something is highlighted afterwards.
 */
export function moveRow(card: HTMLElement, step: 1 | -1): boolean {
  const rows = rowsOf(card)
  if (rows.length === 0) return false
  // A remembered row belongs to the card it was taken on; a shorter card would
  // otherwise open with the highlight past its end.
  const cursor = cursorOf(card)
  if (cursor.row >= rows.length) {
    cursor.row = -1
    cursor.column = 0
  }
  cursor.row =
    cursor.row === -1
      ? step === 1
        ? 0
        : rows.length - 1
      : (cursor.row + step + rows.length) % rows.length
  const row = rows[cursor.row]
  cursor.column = Math.min(cursor.column, row.elements.length - 1)
  if (cursor.column < 0) cursor.column = 0
  const element = row.elements[cursor.column]
  if (element === undefined) return false
  paint(card, element)
  // Focus follows the highlight, so the field is ready to type into the moment
  // it is reached and the horizontal keys fall back to moving its caret.
  try {
    element.focus({ preventScroll: true })
  } catch {
    /* a radio ignores focus */
  }
  return true
}

/**
 * Move the highlight within the current bar.
 *
 * Only a bar has columns. An option and the field are single, so the horizontal
 * keys mean nothing there — the caller moves the caret instead.
 * @param card - the open card.
 * @param step - +1 for right, -1 for left.
 * @returns whether the highlight moved.
 */
export function moveColumn(card: HTMLElement, step: 1 | -1): boolean {
  const rows = rowsOf(card)
  const cursor = cursorOf(card)
  const row = rows[cursor.row]
  if (row === undefined || row.kind !== 'bar') return false
  const next = (cursor.column + step + row.elements.length) % row.elements.length
  cursor.column = next
  const element = row.elements[next]
  if (element === undefined) return false
  paint(card, element)
  try {
    element.focus({ preventScroll: true })
  } catch {
    /* a bar button need not focus */
  }
  return true
}

/**
 * Whether the highlight is on a bar of buttons.
 * @param card - the open card.
 * @returns whether the current row is a bar.
 */
export function onBar(card: HTMLElement): boolean {
  return rowsOf(card)[cursorOf(card).row]?.kind === 'bar'
}

/**
 * Whether the highlight is on the card's custom field.
 * @param card - the open card.
 * @returns whether the current row is the field.
 */
export function onField(card: HTMLElement): boolean {
  const row = rowsOf(card)[cursorOf(card).row]
  const element = row?.elements[0]
  return element !== undefined && !element.hasAttribute('role') && element.tagName !== 'BUTTON'
}

/**
 * Act on the highlighted element, the way the user would.
 *
 * A button is pressed and so is an option; the field is given Return, because
 * typing is not clicking. Whatever the card does next is its own business.
 * @param card - the open card.
 * @returns whether anything was activated.
 */
export function activate(card: HTMLElement): boolean {
  const element = highlighted(card)
  if (element === null) return false
  if (onField(card)) {
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      bubbles: true,
      cancelable: true,
      composed: true,
    })
    Object.defineProperty(event, 'g9n9nSynthetic', { value: true })
    element.dispatchEvent(event)
    return true
  }
  element.click()
  return true
}

/**
 * Drop the highlight from a card and forget where it was left.
 *
 * The card is named because the position belongs to it: clearing one card must
 * not move the highlight in another that is still open.
 * @param card - the card to clear.
 */
export function clearRows(card: HTMLElement): void {
  reset()
  cursors.delete(card)
}
