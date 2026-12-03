/**
 * The one-slot handoff between the listener and a page.
 *
 * Every wait answers with a reason as well as a capture, because a page that gets
 * nothing needs to know why. The failure this file exists to pin down is not a
 * wrong answer but a missing one: a press that carried no audio used to leave its
 * request outstanding, and an outstanding request counted as "the microphone is
 * taken", so every press after it was refused until the deadline expired.
 */
import assert from 'node:assert/strict'
import { LatestCapture } from '../dist/host/latest-capture.js'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

const a = { audioBase64: 'AA', seconds: 1, reason: 'remote' }

// 1. A capture is claimed exactly once.
{
  const slot = new LatestCapture()
  slot.put(a)
  assert.equal(slot.ready, true)
  assert.deepEqual(slot.take(), a)
  assert.equal(slot.ready, false, 'taking clears the slot')
  assert.equal(slot.take(), null)
  ok('a capture is claimed exactly once')
}

// 2. Two tabs must never transcribe the same words twice.
{
  const slot = new LatestCapture()
  slot.put(a)
  slot.put({ audioBase64: 'BB', seconds: 2, reason: 'silence' })
  assert.equal(slot.take().audioBase64, 'BB', 'the newest replaces an unclaimed one')
  assert.equal(slot.take(), null)
  ok('a newer capture replaces an unclaimed one')
}

// 3. A page already waiting is handed the next capture.
{
  const slot = new LatestCapture()
  const waiting = slot.wait(1000)
  slot.put(a)
  assert.deepEqual(await waiting, { kind: 'capture', capture: a })
  ok('a waiting page receives the next capture')
}

// 4. A capture that arrives while nobody waits is still claimable afterwards.
{
  const slot = new LatestCapture()
  slot.put(a)
  assert.deepEqual(await slot.wait(1000), { kind: 'capture', capture: a }, 'a pending capture is returned at once')
  ok('a pending capture is returned without waiting')
}

// 5. The deadline must answer, not hang, and must free the slot for the next ask.
{
  const slot = new LatestCapture()
  assert.deepEqual(await slot.wait(30), { kind: 'timeout' })
  assert.equal(slot.waiting, false, 'the deadline releases the slot')
  ok('an empty slot times out and frees the next request')
}

// 6. The defect, in the shape it actually happened: a press announces an episode
//    and then carries no audio. The page's request has to end with that press,
//    and the next press has to be accepted — not answered busy for ninety seconds
//    while the page shows a recording badge.
{
  const slot = new LatestCapture()
  const first = slot.wait(90_000)
  slot.abandon()
  assert.deepEqual(await first, { kind: 'empty' }, 'the press that carried nothing ends its own request')
  assert.equal(slot.waiting, false, 'and nothing is left waiting')

  const second = slot.wait(90_000)
  slot.put(a)
  assert.deepEqual(await second, { kind: 'capture', capture: a }, 'the next press gets the recording instead of busy')
  ok('an empty press does not lock the microphone for the next one')
}

// 7. Several empty presses in a row are each their own answer; none of them
//    accumulates into a refusal.
{
  const slot = new LatestCapture()
  for (let i = 0; i < 5; i += 1) {
    const waiting = slot.wait(90_000)
    slot.abandon()
    assert.deepEqual(await waiting, { kind: 'empty' }, `empty press ${i + 1} is answered`)
  }
  const last = slot.wait(90_000)
  slot.put(a)
  assert.deepEqual(await last, { kind: 'capture', capture: a }, 'and a real press still works')
  ok('repeated empty presses never lock the microphone')
}

// 8. Two requests at the same instant are two tabs, and only one recording
//    exists. The second is told so at once — this is the behaviour the previous
//    fix was aiming at, and it has to survive the loosening above.
{
  const slot = new LatestCapture()
  const first = slot.wait(1000)
  const started = Date.now()
  assert.deepEqual(await slot.wait(1000), { kind: 'busy' }, 'the second concurrent request is refused')
  assert.ok(Date.now() - started < 500, 'and is told at once, not after the deadline')
  slot.put(a)
  assert.deepEqual(await first, { kind: 'capture', capture: a }, 'the first request still gets the recording')
  ok('a genuinely concurrent request is answered busy, not queued')
}

// 9. Clearing a waiting slot answers it instead of leaving it to the deadline:
//    an unload must not keep a request open.
{
  const slot = new LatestCapture()
  const pending = slot.wait(90_000)
  slot.clear()
  assert.deepEqual(await pending, { kind: 'timeout' }, 'a cleared wait settles at once')
  assert.equal(slot.waiting, false)
  ok('clearing settles a waiting request instead of stranding it')
}

// 10. A waiter is settled exactly once, whichever path gets there first. The
//     original defect was two fields drifting apart so that a replaced waiter's
//     deadline stayed armed and fired into a request that had already answered.
{
  const slot = new LatestCapture()
  const first = slot.wait(30)
  assert.deepEqual(await slot.wait(30), { kind: 'busy' }, 'a second wait is refused while one is outstanding')
  assert.deepEqual(await first, { kind: 'timeout' }, 'and the first still gets its own answer')

  // A second settle attempt must be ignored rather than answer a settled wait.
  slot.abandon({ kind: 'empty' })
  assert.equal(slot.waiting, false, 'nothing is left outstanding')

  // A timer that fired after its waiter was replaced would leave the process
  // holding a handle; the deadline is cleared with the waiter it belongs to.
  const late = slot.wait(40)
  slot.abandon({ kind: 'empty' })
  assert.deepEqual(await late, { kind: 'empty' }, 'abandoning answers the outstanding wait')
  ok('a waiter is settled exactly once, by whichever path arrives first')
}

console.log(`\n${passed} assertions passed`)
