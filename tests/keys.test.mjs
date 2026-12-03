/**
 * Decoding the remote's report 2 and turning level snapshots into edges.
 */
import assert from 'node:assert/strict'
import { edgesOf, keysOf, KEYS, USAGE } from '../dist/host/devices/g9n9n.js'

const report = (...bytes) => Uint8Array.from(bytes)

assert.equal(KEYS.length, 14)
assert.equal(new Set(Object.values(USAGE)).size, 14, 'every key has at least one usage')
console.log('ok 1 - fourteen keys, each reachable from the usage table')

assert.deepEqual([...keysOf(report(0x42, 0x00))], ['up'])
assert.deepEqual([...keysOf(report(0x23, 0x02))], ['home'])
assert.deepEqual([...keysOf(report(0x24, 0x02))], ['back'])
assert.deepEqual([...keysOf(report(0x9e, 0x01))], ['power'])
console.log('ok 2 - a two-byte little-endian usage decodes to its key')

assert.equal(keysOf(report(0x00, 0x00)).size, 0, 'a zero report is the release edge')
assert.equal(keysOf(report(0xff, 0xff)).size, 0, 'an unknown usage is not a key')
console.log('ok 3 - release and unknown reports yield no key')

// A report id sometimes rides along; only strip it when the length proves one.
assert.deepEqual([...keysOf(report(0x02, 0x42, 0x00))], ['up'])
assert.deepEqual([...keysOf(report(0x02, 0x00))], [], 'two bytes are already a whole report')
console.log('ok 4 - a report id is stripped only when the length shows one')

const none = new Set()
const up = new Set(['up'])
assert.deepEqual(edgesOf(none, up), [{ key: 'up', kind: 'down' }])
assert.deepEqual(edgesOf(up, none), [{ key: 'up', kind: 'up' }])
assert.deepEqual(edgesOf(up, up), [], 'a held key produces no second edge')
console.log('ok 5 - edges exist only in the difference between reports')

// Releasing one key while pressing another, as a pointer would.
const held = new Set(['up', 'ok'])
const next = new Set(['ok', 'down'])
assert.deepEqual(edgesOf(held, next), [
  { key: 'up', kind: 'up' },
  { key: 'down', kind: 'down' },
])
console.log('ok 6 - releases are reported before presses')

console.log('\n6 assertions passed')
