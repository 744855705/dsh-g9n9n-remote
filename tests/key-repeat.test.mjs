/**
 * Holding a key to repeat it.
 *
 * The remote sends one press and one release, so a hold is manufactured here.
 * These cases pin the parts that matter: a short press acts once, a long press
 * starts repeating and stops on release, and only the keys that make sense to
 * repeat are allowed to.
 */
import assert from 'node:assert/strict'

const timers = []
globalThis.setTimeout = (fn, ms) => { timers.push({ fn, ms, kind: 'timeout' }); return timers.length }
globalThis.clearTimeout = (id) => { timers[id - 1] = null }
globalThis.setInterval = (fn, ms) => { timers.push({ fn, ms, kind: 'interval' }); return timers.length }
globalThis.clearInterval = (id) => { timers[id - 1] = null }

const { pressAndHold, release, releaseAll, REPEATING } = await import('../src/remote/key-repeat.ts')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/** Run the first pending timeout, as the browser would. */
function fireTimeout() {
  const entry = timers.find((item) => item !== null && item.kind === 'timeout')
  assert.ok(entry, 'a hold scheduled its delay')
  entry.fn()
}

/** Run the first pending interval once. */
function fireInterval() {
  const entry = timers.find((item) => item !== null && item.kind === 'interval')
  assert.ok(entry, 'a hold scheduled its repeat')
  entry.fn()
}

// 1. Only the caret keys and delete repeat; consequences do not.
assert.deepEqual([...REPEATING].sort(), ['back', 'down', 'left', 'right', 'up'])
assert.equal(REPEATING.has('ok'), false, 'a held OK must not submit repeatedly')
assert.equal(REPEATING.has('volume_up'), false, 'a held volume key must not page repeatedly')
ok('only movement and deletion repeat')

// 2. Scheduling a hold does not act: the press already happened in the caller.
{
  let runs = 0
  pressAndHold('left', () => { runs += 1 })
  assert.equal(runs, 0, 'the press is the caller\'s, not this module\'s')
  release('left')
  ok('scheduling a hold does not act on its own')
}

// 3. A hold keeps acting after the delay, and stops on release.
{
  timers.length = 0
  let runs = 0
  pressAndHold('down', () => { runs += 1 })
  fireTimeout()
  fireInterval()
  fireInterval()
  assert.equal(runs, 2, 'exactly the repeats, none doubled')
  release('down')
  ok('a hold repeats until the key comes up')
}

// 4. A key that does not repeat schedules nothing extra.
{
  timers.length = 0
  let runs = 0
  pressAndHold('ok', () => { runs += 1 })
  assert.equal(runs, 0, 'nothing was run for a key that does not repeat')
  assert.equal(timers.filter((item) => item !== null && item.kind === 'interval').length, 0, 'no repeat was scheduled')
  releaseAll()
  ok('a key that should not repeat schedules no repeat')
}

// 5. Another key's release must not cancel a hold still under the thumb.
{
  timers.length = 0
  let runs = 0
  pressAndHold('up', () => { runs += 1 })
  fireTimeout()
  release('back')
  fireInterval()
  assert.equal(runs, 1, 'the hold survived an unrelated release and ran once')
  release('up')
  ok('an unrelated release does not end a hold')
}

console.log(`\n${passed} assertions passed`)
