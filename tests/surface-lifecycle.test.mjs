/**
 * A floating control belongs to a field: it leaves with that field. Only a
 * capture that is still recording outlives it, because unmounting cancels it.
 */
import assert from 'node:assert/strict'
import { shouldReleaseSurface } from '../src/floating/surface-lifecycle.ts'

const live = { expanded: false, ownRecording: false, hasSurface: true, elementConnected: true }

// Idle control whose field was removed: it goes with the field.
assert.equal(shouldReleaseSurface({ ...live, elementConnected: false }), true)
console.log('ok 1 - an idle control leaves with its field')

// Recording: the microphone is still open, so the handle must stay.
assert.equal(
  shouldReleaseSurface({ ...live, expanded: true, ownRecording: true, elementConnected: false }),
  false,
  'unmounting a running capture would cancel the microphone',
)
console.log('ok 2 - a running capture survives its field disappearing')

// The reported defect: a finished capture (feedback) outlived its dialog.
assert.equal(
  shouldReleaseSurface({ ...live, expanded: true, ownRecording: false, elementConnected: false }),
  true,
)
console.log('ok 3 - a finished capture does not outlive its field')

// Same rule once the dialog is gone and the surface no longer resolves.
assert.equal(
  shouldReleaseSurface({ ...live, expanded: true, ownRecording: false, hasSurface: false }),
  true,
)
console.log('ok 4 - a finished capture leaves an unresolved surface')

// A live field keeps the control, with or without its row open.
assert.equal(shouldReleaseSurface(live), false)
assert.equal(shouldReleaseSurface({ ...live, expanded: true }), false)
console.log('ok 5 - a live surface keeps the control')

console.log('\n5 assertions passed')
