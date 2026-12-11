/**
 * The caret a transcript belongs to, remembered across the focus change that
 * recording causes.
 *
 * Pressing a microphone moves focus to a button, and a rich editor's selection
 * does not survive that: the DOM selection is global, so it collapses to
 * whatever the button left behind. A text control keeps its own selection while
 * blurred, but a control that re-renders in between can report its caret at the
 * end. So the caret is recorded while it is still current — on every move and on
 * the way out of a field — and read back at insertion time.
 *
 * The newest caret is also what decides *which* editable the words belong to
 * when nothing has focus: the field the person was typing in, not the first one
 * of whichever dialog happens to be on screen.
 */
import type { EditableKind } from './targets.ts'

/** A caret inside one editable. */
export type Caret =
  | { readonly kind: 'field'; readonly start: number; readonly end: number }
  | {
      readonly kind: 'editor'
      readonly startContainer: Node
      readonly startOffset: number
      readonly endContainer: Node
      readonly endOffset: number
    }

/** An editable and the caret last seen in it. */
export interface CaretHost {
  readonly element: HTMLElement
  readonly kind: EditableKind
  readonly caret: Caret
}

/** Selector for a rich text host; the editor root survives its own re-renders. */
const EDITOR = '[contenteditable="true"], [contenteditable=""]'

/** The newest caret seen, with the editable it was in. */
let latest: CaretHost | null = null

/** @returns whether a value is a usable element in this page. */
function isElement(value: unknown): value is HTMLElement {
  return typeof HTMLElement !== 'undefined' && value instanceof HTMLElement
}

/** @returns how one element edits text, or null when it is not an editable. */
function kindOf(element: HTMLElement): EditableKind | null {
  if (typeof HTMLInputElement !== 'undefined' && element instanceof HTMLInputElement) return 'field'
  if (typeof HTMLTextAreaElement !== 'undefined' && element instanceof HTMLTextAreaElement)
    return 'field'
  return typeof element.closest === 'function' && isElement(element.closest(EDITOR))
    ? 'editor'
    : null
}

/**
 * Read a text control's own selection.
 * @param element - input or textarea.
 * @returns its caret, or null when the control reports none.
 */
function fieldCaret(element: HTMLInputElement | HTMLTextAreaElement): Caret | null {
  const start = element.selectionStart
  const end = element.selectionEnd
  if (typeof start !== 'number' || typeof end !== 'number') return null
  return { kind: 'field', start, end }
}

/**
 * Read the document selection as a caret inside one editor.
 * @param element - the editor root.
 * @returns the caret, or null when the selection is elsewhere.
 */
function editorCaret(element: HTMLElement): Caret | null {
  if (typeof document === 'undefined' || typeof document.getSelection !== 'function') return null
  const selection = document.getSelection()
  if (selection === null || selection.rangeCount === 0) return null
  const range = selection.getRangeAt(0)
  if (!element.contains(range.startContainer) || !element.contains(range.endContainer)) return null
  return {
    kind: 'editor',
    startContainer: range.startContainer,
    startOffset: range.startOffset,
    endContainer: range.endContainer,
    endOffset: range.endOffset,
  }
}

/** @returns the editable a node belongs to, or null when it is not one. */
function editableAt(node: Node | null): { element: HTMLElement; kind: EditableKind } | null {
  if (node === null) return null
  const element = isElement(node) ? node : isElement(node.parentElement) ? node.parentElement : null
  if (element === null) return null
  const kind = kindOf(element)
  if (kind !== null) return { element, kind }
  const editor = typeof element.closest === 'function' ? element.closest(EDITOR) : null
  return isElement(editor) ? { element: editor, kind: 'editor' } : null
}

/** @returns whether one element still holds the caret. */
function holdsFocus(element: HTMLElement): boolean {
  if (typeof document === 'undefined') return false
  const active = document.activeElement
  if (active === element) return true
  return isElement(active) && typeof element.contains === 'function' && element.contains(active)
}

/**
 * Record the caret the DOM reports right now.
 *
 * Called from the events that move a caret. Cheap by construction: it reads the
 * selection, never layout, and keeps one entry rather than a map — only the
 * newest caret is ever restored.
 * @param element - the editable that changed, when the caller already knows it.
 * @param kind - its classification.
 * @returns whether a caret was recorded.
 */
export function rememberCaret(element?: HTMLElement, kind?: EditableKind): boolean {
  const target =
    element !== undefined && kind !== undefined ? { element, kind } : editableAt(activeNode())
  if (target === null) return false
  const caret =
    target.kind === 'field'
      ? fieldCaret(target.element as HTMLInputElement | HTMLTextAreaElement)
      : editorCaret(target.element)
  if (caret === null) return false
  latest = { element: target.element, kind: target.kind, caret }
  return true
}

/**
 * The node the caret is in.
 *
 * A text control's caret is not part of the document selection, so the focused
 * element answers first when it is one.
 * @returns the node, or null when nothing is being edited.
 */
function activeNode(): Node | null {
  if (typeof document === 'undefined') return null
  const active = isElement(document.activeElement) ? document.activeElement : null
  if (active !== null && kindOf(active) === 'field') return active
  if (typeof document.getSelection === 'function') {
    const selection = document.getSelection()
    if (selection !== null && selection.rangeCount > 0) return selection.getRangeAt(0).endContainer
  }
  return active
}

/**
 * Resolve the caret that belongs to one editable.
 *
 * While the editable holds the caret the live one wins. Once focus has moved to
 * a microphone it does not: the caret remembered on the way out is what the
 * person was looking at, and a re-render may already have moved the control's
 * own answer to the end.
 * @param element - the editable.
 * @param kind - its classification.
 * @returns the caret to insert at, or null when none is known.
 */
export function caretFor(element: HTMLElement, kind: EditableKind): Caret | null {
  const read = (): Caret | null =>
    kind === 'field'
      ? fieldCaret(element as HTMLInputElement | HTMLTextAreaElement)
      : editorCaret(element)
  if (holdsFocus(element)) {
    const live = read()
    if (live !== null) return live
  }
  if (latest !== null && latest.element === element) return latest.caret
  return read()
}

/**
 * The editable the newest caret belonged to.
 * @returns the host, or null when nothing has been typed in, or it is gone.
 */
export function lastEditable(): { element: HTMLElement; kind: EditableKind } | null {
  if (latest === null || !latest.element.isConnected) return null
  return { element: latest.element, kind: latest.kind }
}

/** Start observing caret movement once per page. */
function install(): void {
  if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return
  document.addEventListener(
    'selectionchange',
    () => {
      rememberCaret()
    },
    true,
  )
  document.addEventListener(
    'focusin',
    () => {
      rememberCaret()
    },
    true,
  )
  // The last chance to read a field's own selection is before it loses focus;
  // after that the control is free to report whatever a re-render left behind.
  document.addEventListener(
    'focusout',
    (event: Event) => {
      const previous = (event as FocusEvent).target
      if (!isElement(previous)) return
      const kind = kindOf(previous)
      if (kind !== null) rememberCaret(previous, kind)
    },
    true,
  )
}

install()
