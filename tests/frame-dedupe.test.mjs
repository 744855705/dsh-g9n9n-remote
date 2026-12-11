/**
 * The notification dedupe: one rule, per handle, twenty milliseconds.
 *
 * It used to exist twice — once in Swift, once in Python — so these tests are the
 * first time the rule has had a single implementation to check. The clock is
 * injected, so none of this waits.
 */
import assert from 'node:assert/strict'
import { createFrameDedupe, FRAME_DEDUPE_MS } from '../dist/host/core/link/frame-dedupe.js'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

const AUDIO = '/org/bluez/hci0/dev/audio'
const CONTROL = '/org/bluez/hci0/dev/control'

// 1. The same bytes on the same handle twice in a row is one notification.
{
  const dedupe = createFrameDedupe()
  assert.equal(dedupe.accept(AUDIO, 'aabb', 1_000), true)
  assert.equal(
    dedupe.accept(AUDIO, 'aabb', 1_010),
    false,
    'the repeat inside the window is dropped',
  )
  ok('a repeated notification inside the window is dropped')
}

// 2. The window is a window, not a latch: after it, identical data passes again.
{
  const dedupe = createFrameDedupe()
  assert.equal(dedupe.accept(AUDIO, 'aabb', 1_000), true)
  assert.equal(
    dedupe.accept(AUDIO, 'aabb', 1_000 + FRAME_DEDUPE_MS),
    true,
    'the boundary is outside the window',
  )
  ok('identical data passes again once the window has gone')
}

// 3. The rule is per handle: two handles carrying the same bytes are two frames.
{
  const dedupe = createFrameDedupe()
  assert.equal(dedupe.accept(AUDIO, 'aabb', 1_000), true)
  assert.equal(
    dedupe.accept(CONTROL, 'aabb', 1_005),
    true,
    'another handle is another notification',
  )
  ok('the same bytes on another handle are not a duplicate')
}

// 4. Different bytes on one handle are two frames, however close together.
{
  const dedupe = createFrameDedupe()
  assert.equal(dedupe.accept(AUDIO, 'aabb', 1_000), true)
  assert.equal(dedupe.accept(AUDIO, 'aabc', 1_001), true)
  ok('different bytes are never a duplicate')
}

// 5. A silent frame repeating within the window is dropped only if it really is
//    identical — which is why the check is on the payload, not on the handle.
{
  const dedupe = createFrameDedupe()
  assert.equal(dedupe.accept(AUDIO, '0000', 1_000), true)
  assert.equal(
    dedupe.accept(AUDIO, '0000', 1_016),
    false,
    'an identical silent frame is a duplicate',
  )
  assert.equal(dedupe.accept(AUDIO, '0001', 1_032), true, 'the next real frame is not')
  ok('silent frames are compared by value, so real audio is not dropped')
}

// 6. A zero window keeps only strictly newer notifications.
{
  const dedupe = createFrameDedupe(0)
  assert.equal(dedupe.accept(AUDIO, 'aabb', 1_000), true)
  assert.equal(
    dedupe.accept(AUDIO, 'aabb', 1_000),
    true,
    'with no window even the same instant passes',
  )
  ok('the window is configurable')
}

console.log(`\n${passed} assertions passed`)
