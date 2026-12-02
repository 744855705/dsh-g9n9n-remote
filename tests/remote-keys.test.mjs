/**
 * Parsing what the host streams: unknown shapes are dropped, not guessed at.
 */
import assert from 'node:assert/strict'
import { parseEvent } from '../src/remote/remote-keys.ts'

assert.deepEqual(parseEvent('{"kind":"voice"}'), { kind: 'voice' })
console.log('ok 1 - a voice key event parses')

assert.deepEqual(parseEvent('{"kind":"key","key":"ok","edge":"down"}'),
  { kind: 'key', key: 'ok', edge: 'down' })
console.log('ok 2 - a key edge parses')

// A field that was not sent stays absent. Inventing `false` for it would claim
// the key device is down whenever the host only meant to report the link, and
// would do the reverse for a disconnect.
assert.deepEqual(parseEvent('{"kind":"status","connected":true}'),
  { kind: 'status', connected: true })
console.log('ok 3 - a status event parses without inventing absent fields')

assert.deepEqual(parseEvent('{"kind":"voiceEmpty"}'), { kind: 'voiceEmpty' })
console.log('ok 3b - a tap that carried no audio parses')

assert.deepEqual(parseEvent('{"kind":"status","keys":true}'),
  { kind: 'status', keys: true })
console.log('ok 3c - the key device reports its own state')

// The host explains every disconnect; the page used to rebuild the event by hand
// and drop the explanation, so the reason was sent and never shown.
assert.deepEqual(parseEvent('{"kind":"status","connected":false,"reason":"the remote is not connected"}'),
  { kind: 'status', connected: false, reason: 'the remote is not connected' })
console.log('ok 3d - a disconnect keeps the reason the host gave')

assert.equal(parseEvent('not json'), null)
assert.equal(parseEvent('null'), null)
assert.equal(parseEvent('{"kind":"key","key":"ok"}'), null, 'an edge without a direction is incomplete')
assert.equal(parseEvent('{"kind":"key","key":"ok","edge":"sideways"}'), null)
assert.equal(parseEvent('{"kind":"mystery"}'), null)
console.log('ok 4 - malformed or unknown messages are dropped')

console.log('\n4 assertions passed')
