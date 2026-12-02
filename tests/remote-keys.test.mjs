/**
 * Parsing what the host streams: unknown shapes are dropped, not guessed at.
 */
import assert from 'node:assert/strict'
import { parseEvent } from '../src/remote-keys.ts'

assert.deepEqual(parseEvent('{"kind":"voice"}'), { kind: 'voice' })
console.log('ok 1 - a voice key event parses')

assert.deepEqual(parseEvent('{"kind":"key","key":"ok","edge":"down"}'),
  { kind: 'key', key: 'ok', edge: 'down' })
console.log('ok 2 - a key edge parses')

assert.deepEqual(parseEvent('{"kind":"status","connected":true}'),
  { kind: 'status', connected: true })
console.log('ok 3 - a status event parses')

assert.equal(parseEvent('not json'), null)
assert.equal(parseEvent('null'), null)
assert.equal(parseEvent('{"kind":"key","key":"ok"}'), null, 'an edge without a direction is incomplete')
assert.equal(parseEvent('{"kind":"key","key":"ok","edge":"sideways"}'), null)
assert.equal(parseEvent('{"kind":"mystery"}'), null)
console.log('ok 4 - malformed or unknown messages are dropped')

console.log('\n4 assertions passed')
