/**
 * The floating control lets go of a surface when that surface is gone, but
 * never while it is still recording: unmounting mid-capture cancels it.
 */
import assert from 'node:assert/strict'
import { shouldReleaseSurface } from '../src/floating/surface-lifecycle.ts'

const base = { expanded: false, ownRecording: false, hasSurface: true, elementConnected: true }

// Idle control whose field was removed: it goes with the field.
assert.equal(shouldReleaseSurface({ ...base, elementConnected: false }), true)
console.log('ok 1 - an idle control leaves with its field')

// A capture that is still running outlives its field on purpose.
assert.equal(shouldReleaseSurface({ ...base, expanded: true, ownRecording: true, elementConnected: false }), false,
  'unmounting a running capture would cancel the microphone')
console.log('ok 2 - a running capture survives its field disappearing')

// The reported defect: a finished capture (feedback) left the row on screen
// after the dialog closed. It is not recording, so it must leave too.
assert.equal(shouldReleaseSurface({ ...base, expanded: true, ownRecording: false, elementConnected: false }), true)
console.log('ok 3 - a finished capture does not outlive its field')

// No surface at all: nothing to point at.
assert.equal(shouldReleaseSurface({ ...base, hasSurface: false, elementConnected: false }), true)
console.log('ok 4 - an unresolved surface releases the target')

// A healthy surface keeps the control.
assert.equal(shouldReleaseSurface(base), false)
console.log('ok 5 - a live surface keeps the control')

// Recording on a live surface is also kept, by the first branch.
assert.equal(shouldReleaseSurface({ ...base, expanded: true, ownRecording: true }), false)
console.log('ok 6 - a running capture on a live surface is kept')

console.log('\n6 assertions passed')
