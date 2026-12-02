/**
 * Reports are snapshots; the router turns them into edges, once each.
 */
import assert from 'node:assert/strict'
import { KeyRouter } from '../host/key-router.ts'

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

console.log('\n7 assertions passed')
