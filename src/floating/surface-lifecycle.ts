/**
 * When the floating control must let go of the field it was serving.
 *
 * The rule that matters is one distinction: a capture that is still running
 * must survive the field disappearing, because unmounting would cancel the
 * microphone; anything else belongs to a surface that is gone and has to go
 * with it. Collapsing only while recording used to keep a finished capture's
 * feedback row on screen after its dialog was closed: the row outlived the
 * field it described, and the trigger could reopen it from nowhere.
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
  // A running capture owns the microphone: no surface change may unmount it,
  // or the recording is lost and the row never reports why.
  if (liveness.expanded && liveness.ownRecording) return false
  return !liveness.hasSurface || !liveness.elementConnected
}
