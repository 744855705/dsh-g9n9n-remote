/**
 * Parsing what the host streams: unknown shapes are dropped, not guessed at.
 */
import assert from 'node:assert/strict'
import { eventsUrl, parseEvent } from '../src/remote/remote-keys.ts'

assert.deepEqual(
  parseEvent('{"kind":"voice"}'),
  { kind: 'voice', episode: 0 },
  'an unnumbered announcement still parses, as the unpaired press',
)
console.log('ok 1 - a voice key event parses')

// The number is what lets the page claim the press's own recording; a host that
// does not send one leaves it unpaired rather than inventing a press.
assert.deepEqual(parseEvent('{"kind":"voice","episode":7}'), { kind: 'voice', episode: 7 })
assert.deepEqual(
  parseEvent('{"kind":"voice","episode":"seven"}'),
  { kind: 'voice', episode: 0 },
  'a number that is not one is not guessed at',
)
console.log('ok 1b - the press number travels with the announcement')

assert.deepEqual(parseEvent('{"kind":"key","key":"ok","edge":"down"}'), {
  kind: 'key',
  key: 'ok',
  edge: 'down',
})
console.log('ok 2 - a key edge parses')

// The host's liveness signal is an event rather than a comment line, so the
// page can see it and know its stream is still being written to.
assert.deepEqual(parseEvent('{"kind":"ping"}'), { kind: 'ping' })
console.log('ok 2b - the heartbeat parses')

// The voice key press that is not a recording: the page turns it into the same
// toggle its own shortcut performs.
assert.deepEqual(parseEvent('{"kind":"voiceKey"}'), { kind: 'voiceKey' })
console.log('ok 2b - the voice key as a shortcut parses')

// A field that was not sent stays absent. Inventing `false` for it would claim
// the key device is down whenever the host only meant to report the link, and
// would do the reverse for a disconnect.
assert.deepEqual(parseEvent('{"kind":"status","connected":true}'), {
  kind: 'status',
  connected: true,
})
console.log('ok 3 - a status event parses without inventing absent fields')

assert.deepEqual(
  parseEvent('{"kind":"voiceEmpty"}'),
  { kind: 'voiceEmpty', episode: 0 },
  'an unnumbered tap is still a tap, at a press the page cannot name',
)
assert.deepEqual(parseEvent('{"kind":"voiceEmpty","episode":4}'), {
  kind: 'voiceEmpty',
  episode: 4,
})
console.log('ok 3b - a tap names the press it ends')

assert.deepEqual(parseEvent('{"kind":"status","keys":true}'), { kind: 'status', keys: true })
console.log('ok 3c - the key device reports its own state')

// The host explains every disconnect; the page used to rebuild the event by hand
// and drop the explanation, so the reason was sent and never shown.
assert.deepEqual(
  parseEvent('{"kind":"status","connected":false,"reason":"the remote is not connected"}'),
  { kind: 'status', connected: false, reason: 'the remote is not connected' },
)
console.log('ok 3d - a disconnect keeps the reason the host gave')

// Which path the keys took is what tells a user whether the logging profile they
// just installed is doing anything: the same "keys: true" means two different
// situations depending on it.
assert.deepEqual(parseEvent('{"kind":"status","keys":true,"keyPath":"log"}'), {
  kind: 'status',
  keys: true,
  keyPath: 'log',
})
console.log('ok 3e - the key path is carried with the key state')

// Only the two paths a platform can report: a host from the future naming a third
// must not make this page render something it has no words for.
assert.deepEqual(
  parseEvent('{"kind":"status","keyPath":"magic"}'),
  { kind: 'status' },
  'an unknown path is dropped, not passed through',
)
console.log('ok 3f - an unknown key path is dropped')

assert.equal(parseEvent('not json'), null)
assert.equal(parseEvent('null'), null)
assert.equal(
  parseEvent('{"kind":"key","key":"ok"}'),
  null,
  'an edge without a direction is incomplete',
)
assert.equal(parseEvent('{"kind":"key","key":"ok","edge":"sideways"}'), null)
assert.equal(parseEvent('{"kind":"mystery"}'), null)
console.log('ok 4 - malformed or unknown messages are dropped')

// The host now does the recognizing and hands the words over, so three more
// events have to survive the wire. Each is rebuilt rather than cast, and a value
// the page has no words for is dropped instead of rendered.
assert.deepEqual(parseEvent('{"kind":"transcribing","episode":2}'), {
  kind: 'transcribing',
  episode: 2,
})
assert.equal(
  parseEvent('{"kind":"transcribing"}'),
  null,
  'an unnumbered recognition is not guessed at',
)
assert.equal(parseEvent('{"kind":"transcribing","episode":0}'), null)
console.log('ok 5 - a recognition start needs its press number')

// Waiting for the model and recognizing are different states to show, and only
// the two the page has words for survive.
assert.deepEqual(parseEvent('{"kind":"transcribing","episode":2,"phase":"waking"}'), {
  kind: 'transcribing',
  episode: 2,
  phase: 'waking',
})
assert.deepEqual(parseEvent('{"kind":"transcribing","episode":2,"phase":"recognizing"}'), {
  kind: 'transcribing',
  episode: 2,
  phase: 'recognizing',
})
assert.deepEqual(
  parseEvent('{"kind":"transcribing","episode":2,"phase":"dozing"}'),
  { kind: 'transcribing', episode: 2 },
  'an unknown phase is dropped, not rendered',
)
console.log('ok 5b - the transcribing phase travels, and only the known values')

assert.deepEqual(parseEvent('{"kind":"textReady","episode":3,"seconds":2.5}'), {
  kind: 'textReady',
  episode: 3,
  seconds: 2.5,
})
assert.deepEqual(
  parseEvent('{"kind":"textReady","episode":3,"seconds":0}'),
  { kind: 'textReady', episode: 3, seconds: 0 },
  'a recording may be shorter than a second',
)
assert.equal(parseEvent('{"kind":"textReady","episode":3}'), null, 'no length is not a length')
assert.equal(parseEvent('{"kind":"textReady","episode":3,"seconds":-1}'), null)
assert.equal(parseEvent('{"kind":"textReady","episode":3,"seconds":"2"}'), null)
console.log('ok 6 - ready text carries a usable recording length')

assert.deepEqual(parseEvent('{"kind":"textFailed","episode":4,"reason":"timeout"}'), {
  kind: 'textFailed',
  episode: 4,
  reason: 'timeout',
})
assert.equal(
  parseEvent('{"kind":"textFailed","episode":4,"reason":"nonsense"}'),
  null,
  'a reason the page cannot translate is not passed through',
)
assert.equal(parseEvent('{"kind":"textFailed","episode":4}'), null)
console.log('ok 7 - a failure names its press and one known reason')

// The stream is addressed to one page, so the id has to travel in the query the
// host reads it from.
assert.equal(eventsUrl('page-1'), '/g9n9n-remote/events?page=page-1')
assert.equal(eventsUrl('a b'), '/g9n9n-remote/events?page=a%20b', 'an id is encoded, not pasted in')
console.log('ok 8 - the stream URL carries the page id')

console.log('\n11 assertions passed')
