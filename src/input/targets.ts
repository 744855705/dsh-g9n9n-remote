/**
 * Editable-target detection and the two text-insertion paths.
 *
 * Pure decisions live here so the browser wiring above stays about focus and
 * placement, and so the rules can be reasoned about without a mounted page.
 */

/** A field inserts through its value setter; an editor inserts through the selection. */
export type EditableKind = 'field' | 'editor'

import { SELECTORS } from './selectors.ts'
import type { Caret } from './caret.ts'

export interface EditableTarget {
  readonly element: HTMLElement
  readonly kind: EditableKind
}

/** Input types that hold free text; numbers, dates, files and passwords are excluded on purpose. */
const TEXT_INPUTS: ReadonlySet<string> = new Set(['text', 'search', 'url', 'tel', 'email'])

/** The composer owns its own microphone, so nothing inside it is ours. */

/**
 * Ignore controls that are present but unusable: hidden inputs, zero-size
 * terminal and editor textareas, and anything the composer owns.
 * @param element - candidate control.
 * @returns whether the control can receive dictated text.
 */
function usable(element: HTMLElement): boolean {
  const rect = element.getBoundingClientRect()
  return rect.width >= 60 && rect.height >= 16 && element.getClientRects().length > 0
}

/**
 * Classify the element that just received focus.
 * @param node - focus target, possibly a descendant of an editor.
 * @returns the editable to dictate into, or null when this element is not ours.
 */
export function classify(node: EventTarget | null): EditableTarget | null {
  if (!(node instanceof HTMLElement)) return null
  if (node.closest(SELECTORS.composer)) return null

  if (node instanceof HTMLInputElement) {
    if (!TEXT_INPUTS.has(node.type) || node.disabled || node.readOnly || !usable(node)) return null
    return { element: node, kind: 'field' }
  }
  if (node instanceof HTMLTextAreaElement) {
    if (node.disabled || node.readOnly || !usable(node)) return null
    return { element: node, kind: 'field' }
  }
  // Focus can land on a child span; the editor root owns the caret and survives re-renders.
  const editor = node.closest('[contenteditable="true"], [contenteditable=""]')
  if (editor instanceof HTMLElement && !editor.closest(SELECTORS.composer) && usable(editor)) {
    return { element: editor, kind: 'editor' }
  }
  return null
}

/**
 * Resolve the composer's input as a target.
 *
 * The composer is excluded from {@link classify} because its microphone is the
 * official one and this plugin must not place a second control there. That is a
 * rule about where the controller may appear, not about where dictated words
 * belong: a transcript from the remote is the user's speech and the composer is
 * where the user was typing. Resolving it separately keeps both true.
 * @returns the composer's editable, or null when it is not mounted.
 */
export function composerField(): EditableTarget | null {
  const element = document.querySelector(SELECTORS.composerInput)
  if (!(element instanceof HTMLElement)) return null
  const kind: EditableKind =
    element.isContentEditable ||
    element.closest('[contenteditable="true"], [contenteditable=""]') !== null
      ? 'editor'
      : 'field'
  return { element, kind }
}

/**
 * Write dictated text into a target at its caret.
 * @param target - editable captured when recording started.
 * @param text - transcript.
 * @returns whether the text landed in the target.
 */
export function insertText(
  target: EditableTarget,
  text: string,
  caret: Caret | null = null,
): boolean {
  if (!target.element.isConnected) return false
  return target.kind === 'field'
    ? insertField(target.element as HTMLInputElement | HTMLTextAreaElement, text, caret)
    : insertEditor(target.element, text, caret)
}

/**
 * Write a text control's value through its own setter.
 *
 * Assigning `.value` bypasses React's value tracker, so the component would
 * keep showing the old text; the prototype setter plus one bubbling `input`
 * event is what keeps the DOM and the component's own state in step. Shared by
 * the transcript insert and the delete key, so the two cannot write the DOM
 * differently.
 * @param element - input or textarea.
 * @param next - the value to write.
 * @returns whether the control accepted the write.
 */
export function writeFieldValue(
  element: HTMLInputElement | HTMLTextAreaElement,
  next: string,
): boolean {
  const prototype =
    element instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
  if (setter === undefined) return false
  setter.call(element, next)
  return true
}

/**
 * Tell a text control that its value changed, the way its framework listens.
 * @param element - input or textarea.
 */
export function notifyFieldValue(element: HTMLInputElement | HTMLTextAreaElement): void {
  element.dispatchEvent(new Event('input', { bubbles: true }))
}

/**
 * React controls read their value back from the DOM on the native `input`
 * event, so the prototype setter (which bypasses React's value tracker) plus
 * one bubbling event is the path that keeps the component's own state in sync.
 * @param element - input or textarea.
 * @param text - transcript.
 * @returns true after the event is dispatched.
 */
function insertField(
  element: HTMLInputElement | HTMLTextAreaElement,
  text: string,
  caret: Caret | null = null,
): boolean {
  // Insert at the caret, which is where the user was typing. The snapshot
  // captured when the recording started outranks the control's own selection:
  // pressing the microphone moved focus away, and a control that re-rendered
  // while blurred can report its caret at the end. A field opened with its
  // contents fully selected would replace them, so a selection is collapsed to
  // its end first: appending beats deleting what was there.
  const current = element.value
  const captured = caret !== null && caret.kind === 'field' ? caret : null
  // A control that reports no selection (number-typed, or detached) has no
  // caret to honour, so the end of the value is the only safe position.
  const start = captured === null ? element.selectionStart : captured.start
  const end = captured === null ? element.selectionEnd : captured.end
  const hasCaret = typeof start === 'number' && typeof end === 'number'
  const hasSelection = hasCaret && start !== end
  const at = hasCaret
    ? Math.max(0, Math.min(hasSelection ? end : start, current.length))
    : current.length
  const before = current.slice(0, at)
  const after = current.slice(at)
  const lead = before.length > 0 && !/\s$/u.test(before) ? ' ' : ''
  const trail = after.length > 0 && !/^\s/u.test(after) ? ' ' : ''
  const inserted = lead + text + trail
  const next = before + inserted + after
  if (!writeFieldValue(element, next)) return false
  element.focus({ preventScroll: true })
  const afterCaret = before.length + inserted.length
  try {
    element.setSelectionRange(afterCaret, afterCaret)
  } catch {
    // Some input types reject selection writes; the value still landed.
  }
  notifyFieldValue(element)
  return true
}

/**
 * Rich editors (Lexical among them) commit a `beforeinput` insertion in a
 * microtask, so a synchronous "unchanged" reading proves nothing: insert once,
 * and only a still-unchanged editor after three macrotasks gets one plain DOM
 * insert, which must not dispatch `input` or the text lands twice.
 * @param element - contenteditable host.
 * @param text - transcript.
 * @returns true after the first insertion attempt.
 */
function insertEditor(element: HTMLElement, text: string, caret: Caret | null = null): boolean {
  // Refocusing an already focused editor can reset the caret to the start.
  if (document.activeElement !== element) element.focus({ preventScroll: true })
  // The editor's selection did not survive the microphone taking focus, so the
  // caret captured when the recording started is put back first. Without this a
  // popup's editor could only ever be appended to.
  restoreEditorCaret(element, caret)
  // Keep the caret the user left: it is where the words belong. Only a stale
  // caret (one outside this editor) is moved to the end, because inserting at
  // position zero would reverse the sentence.
  const selection = document.getSelection()
  const inside =
    selection !== null &&
    selection.rangeCount > 0 &&
    element.contains(selection.getRangeAt(0).endContainer)
  if (selection !== null && !inside) {
    const range = document.createRange()
    range.selectNodeContents(element)
    range.collapse(false)
    selection.removeAllRanges()
    selection.addRange(range)
  }
  const before = readEditor(element)
  let executed = false
  try {
    executed = document.execCommand('insertText', false, text)
  } catch {
    executed = false
  }
  if (!executed) {
    appendPlain(element, text)
    return true
  }
  setTimeout(
    () =>
      setTimeout(
        () =>
          setTimeout(() => {
            if (element.isConnected && readEditor(element) === before) appendPlain(element, text)
          }, 0),
        0,
      ),
    0,
  )
  return true
}

/**
 * Put a caret captured at recording start back into an editor.
 *
 * A selection is collapsed to its end first, for the same reason the field path
 * does: appending never deletes what the user wrote.
 * @param element - the editor root.
 * @param caret - the snapshot, when one was captured.
 */
function restoreEditorCaret(element: HTMLElement, caret: Caret | null): void {
  if (caret === null || caret.kind !== 'editor') return
  if (typeof document.getSelection !== 'function' || typeof document.createRange !== 'function')
    return
  const selection = document.getSelection()
  if (selection === null) return
  // A re-render can detach the nodes the snapshot names; a range built from
  // them would land nowhere.
  if (!element.contains(caret.startContainer) || !element.contains(caret.endContainer)) return
  try {
    const range = document.createRange()
    range.setStart(caret.startContainer, caret.startOffset)
    range.setEnd(caret.endContainer, caret.endOffset)
    if (range.collapsed === false) range.collapse(false)
    selection.removeAllRanges()
    selection.addRange(range)
  } catch {
    // A detached or oddly nested node: the caller's fallback still appends.
  }
}

/**
 * Read editor text without relying on layout.
 * @param element - contenteditable host.
 * @returns its current text.
 */
function readEditor(element: HTMLElement): string {
  return element.innerText ?? element.textContent ?? ''
}

/**
 * Insert at the caret without touching the editor's event pipeline.
 * @param element - contenteditable host.
 * @param text - transcript.
 */
function appendPlain(element: HTMLElement, text: string): void {
  const selection = document.getSelection()
  const range = document.createRange()
  const current = selection !== null && selection.rangeCount > 0 ? selection.getRangeAt(0) : null
  if (current !== null && element.contains(current.endContainer)) {
    range.setStart(current.endContainer, current.endOffset)
    range.collapse(true)
  } else {
    // No caret inside the editor: append rather than prepend, which is what a
    // `collapse(true)` on the whole contents would silently do.
    range.selectNodeContents(element)
    range.collapse(false)
  }
  range.insertNode(document.createTextNode(text))
  const caret = document.createRange()
  caret.selectNodeContents(element)
  caret.collapse(false)
  selection?.removeAllRanges()
  selection?.addRange(caret)
}
