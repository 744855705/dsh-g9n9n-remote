/**
 * Reports are snapshots; the router turns them into edges, once each.
 */
import assert from 'node:assert/strict'
import { KeySource as KeyRouter } from '../dist/host/core/key-source.js'

const report = (...bytes) => Uint8Array.from(bytes)

const router = new KeyRouter()
assert.deepEqual(router.accept(report(0x42, 0x00)), [{ kind: 'key', key: 'up', edge: 'down' }])
console.log('ok 1 - the first report presses')

// The same snapshot twice must not fire twice: a held key is not a new press.
assert.deepEqual(router.accept(report(0x42, 0x00)), [])
console.log('ok 2 - a repeated snapshot produces nothing')

assert.deepEqual(router.accept(report(0x00, 0x00)), [{ kind: 'key', key: 'up', edge: 'up' }])
assert.deepEqual(router.accept(report(0x00, 0x00)), [])
console.log('ok 3 - release fires once, and a second zero report is silent')

// Releasing one key while holding another, as the hardware reports it.
router.accept(report(0x42, 0x00))
const both = router.accept(report(0x41, 0x00))
assert.deepEqual(both, [
  { kind: 'key', key: 'up', edge: 'up' },
  { kind: 'key', key: 'ok', edge: 'down' },
])
console.log('ok 4 - a change of key reports the release before the press')

assert.deepEqual([...router.heldKeys], ['ok'])
console.log('ok 5 - the router knows what is held')

// A dropped link must not look like the user let go of everything.
router.reset()
assert.deepEqual([...router.heldKeys], [])
assert.deepEqual(router.accept(report(0x00, 0x00)), [], 'no phantom releases after a reset')
console.log('ok 6 - a reset forgets held keys without firing releases')

// An unknown usage is not an edge, and must not disturb the held set.
const fresh = new KeyRouter()
assert.deepEqual(fresh.accept(report(0xff, 0xff)), [])
assert.deepEqual([...fresh.heldKeys], [])
console.log('ok 7 - an unknown usage produces nothing')

// The BlueZ transport hands over the report id with the payload; the decoder
// strips it only when its length proves one, so both shapes must agree.
{
  const withId = new KeyRouter()
  const withoutId = new KeyRouter()
  assert.deepEqual(withId.accept(report(0x02, 0x42, 0x00)), [
    { kind: 'key', key: 'up', edge: 'down' },
  ])
  assert.deepEqual(withoutId.accept(report(0x42, 0x00)), [{ kind: 'key', key: 'up', edge: 'down' }])
  assert.deepEqual(withId.accept(report(0x02, 0x00, 0x00)), [
    { kind: 'key', key: 'up', edge: 'up' },
  ])
  assert.deepEqual(withoutId.accept(report(0x00, 0x00)), [{ kind: 'key', key: 'up', edge: 'up' }])
  console.log('ok 8 - a report with and without its id decodes the same')
}

// Two reports arriving in the same millisecond are two snapshots, not a
// repeat: the second one carries a genuinely different state.
{
  const burst = new KeyRouter()
  assert.deepEqual(burst.accept(report(0x45, 0x00)), [{ kind: 'key', key: 'right', edge: 'down' }])
  assert.deepEqual(burst.accept(report(0x00, 0x00)), [{ kind: 'key', key: 'right', edge: 'up' }])
  assert.deepEqual(burst.accept(report(0x00, 0x00)), [], 'an idle repeat stays silent')
  console.log('ok 9 - a burst of snapshots folds to one press and one release')
}

console.log('\n9 assertions passed')
