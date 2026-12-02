/**
 * When the floating control must let go of the field it was serving.
 *
 * The rule is the field's, not the capture's: a control belongs to a field, so
 * when that field goes away the control goes with it. A transcript has nowhere
 * to land once its dialog is closed, and a row left behind describes a field
 * that no longer exists.
 *
 * The one exception is a capture that is still running: unmounting it would
 * cancel the microphone, so it keeps the row alive until it stops on its own.
 * A capture that already finished is not protected — by then the decision that
 * matters is where the text could go, and the answer is nowhere.
 */

/** What the sweep knows about the current surface. */
export interface SurfaceLiveness {
  /** Whether the control has opened its capture row. */
  readonly expanded: boolean
  /** Whether a capture started here is still recording. */
  readonly ownRecording: boolean
  /** Whether a surface and a placement could be resolved at all. */
  readonly hasSurface: boolean
  /** Whether the field this control serves is still in the document. */
  readonly elementConnected: boolean
}

/**
 * Decide whether the control drops its target on this sweep.
 * @param liveness - the surface facts gathered by the sweep.
 * @returns true when the control must stop rendering or move to the new surface.
 */
export function shouldReleaseSurface(liveness: SurfaceLiveness): boolean {
  // Still recording: the microphone has not stopped, so unmounting would lose
  // the only handle that can stop it.
  if (liveness.expanded && liveness.ownRecording) return false
  return !liveness.hasSurface || !liveness.elementConnected
}
