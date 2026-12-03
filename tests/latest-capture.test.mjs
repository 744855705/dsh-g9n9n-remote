/**
 * The one-slot handoff between the listener and a page.
 */
import assert from 'node:assert/strict'
import { LatestCapture } from '../dist/host/latest-capture.js'

const slot = new LatestCapture()
const a = { audioBase64: 'AA', seconds: 1, reason: 'remote' }
slot.put(a)
assert.equal(slot.ready, true)
assert.deepEqual(slot.take(), a)
assert.equal(slot.ready, false, 'taking clears the slot')
assert.equal(slot.take(), null)
console.log('ok 1 - a capture is claimed exactly once')

// Two tabs must never transcribe the same words twice.
slot.put(a)
slot.put({ audioBase64: 'BB', seconds: 2, reason: 'silence' })
assert.equal(slot.take().audioBase64, 'BB', 'the newest replaces an unclaimed one')
assert.equal(slot.take(), null)
console.log('ok 2 - a newer capture replaces an unclaimed one')

// A page already waiting is handed the next capture.
const waiting = slot.wait(1000)
slot.put(a)
assert.deepEqual(await waiting, a)
console.log('ok 3 - a waiting page receives the next capture')

// A capture that arrives while nobody waits is still claimable afterwards.
slot.put(a)
assert.deepEqual(await slot.wait(1000), a, 'a pending capture is returned at once')
console.log('ok 4 - a pending capture is returned without waiting')

// The deadline must answer, not hang.
const empty = new LatestCapture()
assert.equal(await empty.wait(30), null)
console.log('ok 5 - an empty slot times out instead of hanging')

console.log('\n5 assertions passed')
