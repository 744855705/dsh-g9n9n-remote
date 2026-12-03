/**
 * The one-slot handoff between the listener and a page.
 *
 * Every wait now answers with a reason as well as a capture: a page that gets
 * nothing needs to know whether nothing was said (timeout) or whether another
 * page is already holding the microphone (busy). The two are different problems
 * and the old single slot collapsed them into ninety seconds of silence.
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
assert.deepEqual(await waiting, { kind: 'capture', capture: a })
console.log('ok 3 - a waiting page receives the next capture')

// A capture that arrives while nobody waits is still claimable afterwards.
slot.put(a)
assert.deepEqual(await slot.wait(1000), { kind: 'capture', capture: a }, 'a pending capture is returned at once')
console.log('ok 4 - a pending capture is returned without waiting')

// The deadline must answer, not hang.
const empty = new LatestCapture()
assert.deepEqual(await empty.wait(30), { kind: 'timeout' })
console.log('ok 5 - an empty slot times out instead of hanging')

// 6. The defect this replaces: two pages asking at once. The second wait used to
//    overwrite the first one's resolver without clearing its deadline, so the
//    first request sat on the full timeout while its page showed "recording".
//    One microphone means one waiter, and the second request is told so at once.
{
  const shared = new LatestCapture()
  const first = shared.wait(5000)
  const started = Date.now()
  const second = await shared.wait(5000)
  assert.deepEqual(second, { kind: 'busy' }, 'a second waiter is told the microphone is taken')
  assert.ok(Date.now() - started < 1000, 'and is told at once, not after the deadline')

  // The first request is still the one that receives the capture.
  shared.put(a)
  assert.deepEqual(await first, { kind: 'capture', capture: a },
    'the request that arrived first still gets the recording')
  console.log('ok 6 - a second concurrent request is answered busy, not queued')
}

// 7. Busy is a state, not a one-way door: once the first waiter is settled by a
//    capture, the slot accepts the next request normally.
{
  const shared = new LatestCapture()
  const first = shared.wait(5000)
  shared.put(a)
  await first
  const next = shared.wait(5000)
  shared.put({ audioBase64: 'CC', seconds: 3, reason: 'remote' })
  assert.deepEqual((await next).capture.audioBase64, 'CC', 'the slot serves the next request')
  assert.equal(shared.waiting, false)
  console.log('ok 7 - the slot is usable again after a waiter is served')
}

// 8. Clearing a waiting slot answers it instead of leaving it to the deadline:
//    an unload must not keep a request open for ninety seconds.
{
  const shared = new LatestCapture()
  const pending = shared.wait(5000)
  shared.clear()
  assert.deepEqual(await pending, { kind: 'timeout' }, 'a cleared wait settles at once')
  assert.equal(shared.waiting, false)
  console.log('ok 8 - clearing settles a waiting request instead of stranding it')
}

// 9. A timeout frees the slot for the next request; a deadline that left the
//    waiter behind would report busy forever.
{
  const shared = new LatestCapture()
  assert.deepEqual(await shared.wait(20), { kind: 'timeout' })
  assert.equal(shared.waiting, false, 'the deadline releases the slot')
  const next = shared.wait(50)
  assert.equal(shared.waiting, true, 'and the next request is accepted')
  shared.put(a)
  assert.deepEqual((await next).kind, 'capture')
  console.log('ok 9 - a timed-out wait releases the slot')
}

console.log('\n9 assertions passed')
