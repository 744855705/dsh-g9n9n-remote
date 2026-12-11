/**
 * Listen for the next key or mouse press, in the capture phase.
 *
 * Both recording controls — the trigger lists and the key binding — have to take
 * the event before the page can act on it, or the combination being recorded
 * would fire the action it is meant to configure.
 */

/** What a recording control does with one candidate event. */
export type CaptureHandler = (event: KeyboardEvent | MouseEvent) => void

/**
 * Listen for the next key or mouse press.
 * @param handler - receives every candidate event, in the capture phase.
 * @returns the unsubscribe function.
 */
export function listenForCapture(handler: CaptureHandler): () => void {
  window.addEventListener('keydown', handler, true)
  window.addEventListener('mousedown', handler, true)
  return () => {
    window.removeEventListener('keydown', handler, true)
    window.removeEventListener('mousedown', handler, true)
  }
}
