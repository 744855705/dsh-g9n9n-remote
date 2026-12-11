/**
 * Where a transcript lands, and what to do when the original target is gone.
 *
 * The rule is append, never lose: the captured element first, then whatever can
 * take text right now, and only when nothing can does the caller report failure
 * so the official component keeps the transcript pending instead of dropping it.
 */
import { findSurface } from './surfaces.ts'
import type { Caret, EditableKind } from './editable-types.ts'
import { caretFor, lastEditable } from './caret.ts'
import { classify, composerField, insertText, type EditableTarget } from './targets.ts'

/** The element captured when the recording started, and the caret it held. */
export interface InsertionSpan {
  readonly element: HTMLElement
  readonly kind: EditableKind
  /** Where the caret was; absent when none could be read. */
  readonly caret?: Caret | null
}

/**
 * Take the insertion snapshot a recording needs.
 *
 * The caret is part of the snapshot for the same reason the element is: it
 * describes where the words belong, and by the time the words exist the
 * microphone has taken focus away from the field.
 * @param target - the editable to capture.
 * @returns the snapshot.
 */
export function captureSpan(target: EditableTarget): InsertionSpan {
  return {
    element: target.element,
    kind: target.kind,
    caret: caretFor(target.element, target.kind),
  }
}

/**
 * Resolve a target that exists right now.
 *
 * The caret is only one of four places words can belong, and the weakest of
 * them is the composer: the remote is used while the user is looking at the
 * conversation, not necessarily while they are typing in it. So the order is
 * focus, then the editable the caret was last in, then whatever surface is on
 * screen, then the composer itself — which is always mounted and is where a
 * reply goes. The second step is what a popup needs: pressing its microphone
 * takes focus from the field, and the field the person was typing in is still
 * where their words belong.
 * @returns the focused editable, the last edited one, the visible surface's field, or the composer.
 */
export function liveTarget(): EditableTarget | null {
  const focused = classify(document.activeElement)
  if (focused !== null) return focused
  const last = lastEditable()
  if (last !== null && classify(last.element) !== null) return last
  const surface = findSurface()
  if (surface !== null) return { element: surface.field, kind: surface.fieldKind }
  return composerField()
}

/**
 * Append a transcript, falling back to a live target.
 * @param text - transcript.
 * @param span - element captured at recording start, or null when it had none.
 * @returns whether the text was written somewhere.
 */
export function insertTranscript(text: string, span: InsertionSpan | null): boolean {
  if (
    span !== null &&
    span.element.isConnected &&
    insertText({ element: span.element, kind: span.kind }, text, span.caret ?? null)
  ) {
    return true
  }
  const target = liveTarget()
  return target !== null && insertText(target, text)
}
