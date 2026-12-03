/**
 * The store between the listener and a page.
 *
 * Every wait answers with a reason as well as a capture, because a page that gets
 * nothing needs to know why. Two failures are pinned here, and both of them cost
 * the user words:
 *
 * - a wait that was never settled. A press that carried no audio left its request
 *   outstanding, and an outstanding request counted as "the microphone is taken",
 *   so every press after it was refused until the deadline expired.
 * - a capture handed to the wrong press. The store used to keep one unnamed
 *   recording, and any request took whatever was in it — which put a delayed
 *   sentence where the next one belonged. Claiming is by press number now.
 */
import assert from 'node:assert/strict'
import { LatestCapture } from '../dist/host/latest-capture.js'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

const a = { id: 1, audioBase64: 'AA', seconds: 1, reason: 'remote' }
const b = { id: 2, audioBase64: 'BB', seconds: 2, reason: 'remote' }

// 1. A capture is claimed exactly once.
{
  const slot = new LatestCapture()
  slot.put(a)
  assert.equal(slot.ready, true)
  assert.deepEqual(slot.take(1), a, 'the press named gets its own recording')
  assert.equal(slot.ready, false, 'taking clears it')
  assert.equal(slot.take(1), null)
  assert.equal(slot.take(2), null, 'and a different press gets nothing')
  ok('a capture is claimed exactly once, by the press that names it')
}

// 2. Two presses are two recordings, not a last-one-wins slot: the older one is
//    claimed first, because that is the order they were spoken in.
{
  const slot = new LatestCapture()
  slot.put(a)
  slot.put(b)
  assert.deepEqual(slot.take(), a, 'the first press is claimed first')
  assert.deepEqual(slot.take(), b, 'and the second one is still there')
  ok('consecutive presses are both kept, in the order they were spoken')
}

// 3. The defect behind a misplaced transcript: a recording that finished after
//    its request gave up must not be handed to the next request as if it were
//    the sentence just spoken.
{
  const slot = new LatestCapture()
  slot.put(a)
  const waiting = slot.wait(1000, 2)
  assert.equal(slot.ready, false, 'the older recording is dropped, not returned')
  slot.put(b)
  assert.deepEqual(await waiting, { kind: 'capture', capture: b }, 'the request gets its own press')
  ok('a request never receives another press\'s recording')
}

// 4. A page already waiting is handed the capture it asked for.
{
  const slot = new LatestCapture()
  const waiting = slot.wait(1000, 1)
  slot.put(a)
  assert.deepEqual(await waiting, { kind: 'capture', capture: a })
  ok('a waiting page receives its press\'s capture')
}

// 5. A capture that arrives while nobody waits is still claimable afterwards,
//    which is what lets a press survive a slow page.
{
  const slot = new LatestCapture()
  slot.put(a)
  assert.deepEqual(await slot.wait(1000, 1), { kind: 'capture', capture: a }, 'a pending capture is returned at once')
  ok('a pending capture is returned without waiting')
}

// 6. The deadline must answer, not hang, and must free the store for the next
//    request.
{
  const slot = new LatestCapture()
  assert.deepEqual(await slot.wait(30, 1), { kind: 'timeout' })
  assert.equal(slot.waiting, false, 'the deadline releases the wait')
  ok('an unanswered request times out and frees the next one')
}

// 7. A tap announces a press and carries no audio. The request has to end with
//    that press — including one that arrives just after the notice, because the
//    page hears about the press and its emptiness on different paths.
{
  const slot = new LatestCapture()
  const first = slot.wait(90_000, 3)
  slot.abandon(3)
  assert.deepEqual(await first, { kind: 'empty' }, 'the press that carried nothing ends its own request')
  assert.equal(slot.waiting, false, 'and nothing is left waiting')
  assert.deepEqual(await slot.wait(90_000, 3), { kind: 'empty' }, 'a request that arrives after the notice is answered at once')
  ok('a tap answers its own request, late or early')
}

// 8. Several empty presses in a row are each their own answer; none of them
//    accumulates into a refusal.
{
  const slot = new LatestCapture()
  for (let i = 1; i <= 5; i += 1) {
    const waiting = slot.wait(90_000, i)
    slot.abandon(i)
    assert.deepEqual(await waiting, { kind: 'empty' }, `empty press ${i} is answered`)
  }
  const last = slot.wait(90_000, 6)
  slot.put({ id: 6, audioBase64: 'CC', seconds: 1, reason: 'remote' })
  assert.equal((await last).kind, 'capture', 'and a real press still works')
  ok('repeated empty presses never lock the microphone')
}

// 9. Two pages asking for the same press is one recording, and the second is told
//    so at once. Two requests for different presses are not a conflict: the page
//    serialises its transcripts, so the later request arrives while the earlier
//    one is still waiting.
{
  const slot = new LatestCapture()
  const first = slot.wait(1000, 1)
  const started = Date.now()
  assert.deepEqual(await slot.wait(1000, 1), { kind: 'busy' }, 'the second request for one press is refused')
  assert.ok(Date.now() - started < 500, 'and is told at once, not after the deadline')
  const second = slot.wait(1000, 2)
  slot.put(b)
  assert.deepEqual(await second, { kind: 'capture', capture: b }, 'a later press waits on its own')
  slot.put(a)
  assert.deepEqual(await first, { kind: 'capture', capture: a }, 'and the first still gets its recording')
  ok('one recording per press, and presses do not block each other')
}

// 10. Clearing answers a waiting request instead of leaving it to the deadline:
//     an unload must not keep a request open.
{
  const slot = new LatestCapture()
  const pending = slot.wait(90_000, 1)
  slot.clear()
  assert.deepEqual(await pending, { kind: 'timeout' }, 'a cleared wait settles at once')
  assert.equal(slot.waiting, false)
  ok('clearing settles a waiting request instead of stranding it')
}

// 11. A waiter is settled exactly once, whichever path gets there first. The
//     original defect was two fields drifting apart so that a replaced waiter's
//     deadline stayed armed and fired into a request that had already answered.
{
  const slot = new LatestCapture()
  const first = slot.wait(30, 1)
  assert.deepEqual(await slot.wait(30, 1), { kind: 'busy' }, 'a second wait for one press is refused while one is outstanding')
  assert.deepEqual(await first, { kind: 'timeout' }, 'and the first still gets its own answer')

  // Answering a wait that is already settled must be ignored, not answer twice.
  slot.abandon(1)
  assert.equal(slot.waiting, false, 'nothing is left outstanding')

  const late = slot.wait(40, 2)
  slot.abandon(2)
  assert.deepEqual(await late, { kind: 'empty' }, 'abandoning answers the outstanding wait')
  ok('a waiter is settled exactly once, by whichever path arrives first')
}

console.log(`\n${passed} assertions passed`)
