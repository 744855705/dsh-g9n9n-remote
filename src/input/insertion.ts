/**
 * Where a transcript lands, and what to do when the original target is gone.
 *
 * The rule is append, never lose: the captured element first, then whatever can
 * take text right now, and only when nothing can does the caller report failure
 * so the official component keeps the transcript pending instead of dropping it.
 */
import { findSurface } from './surfaces.ts'
import { classify, composerField, insertText, type EditableKind, type EditableTarget } from './targets.ts'

/** The element captured when the recording started. */
export interface InsertionSpan {
  readonly element: HTMLElement
  readonly kind: EditableKind
}

/**
 * Resolve a target that exists right now.
 *
 * The caret is only one of three places words can belong, and the weakest: the
 * remote is used while the user is looking at the conversation, not necessarily
 * while they are typing in it. So the order is focus, then whatever surface is
 * on screen, then the composer itself — which is always mounted and is where a
 * reply goes. This mirrors how the shortcut resolves its target, so both
 * microphones land in the same place.
 * @returns the focused editable, the visible surface's field, or the composer.
 */
export function liveTarget(): EditableTarget | null {
  const focused = classify(document.activeElement)
  if (focused !== null) return focused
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
  if (span !== null && span.element.isConnected && insertText({ element: span.element, kind: span.kind }, text)) {
    return true
  }
  const target = liveTarget()
  return target !== null && insertText(target, text)
}
