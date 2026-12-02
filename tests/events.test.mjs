/**
 * The host event fan-out and its wire format.
 */
import assert from 'node:assert/strict'
import { EventHub, sseMessage } from '../host/events.ts'

const hub = new EventHub()
const seen = []
const stop = hub.subscribe(event => { seen.push(event) })
hub.publish({ kind: 'voice' })
assert.deepEqual(seen, [{ kind: 'voice' }])
console.log('ok 1 - a subscriber receives what is published')

assert.equal(hub.size, 1)
stop()
assert.equal(hub.size, 0)
hub.publish({ kind: 'voice' })
assert.equal(seen.length, 1, 'an unsubscribed page receives nothing more')
console.log('ok 2 - unsubscribing stops delivery')

// One broken page must not take the others down with it.
const good = []
hub.subscribe(() => { throw new Error('page closed') })
hub.subscribe(event => { good.push(event) })
hub.publish({ kind: 'status', connected: true })
assert.equal(good.length, 1)
assert.equal(hub.size, 1, 'the throwing subscriber is dropped')
console.log('ok 3 - a failing subscriber is dropped without stopping the rest')

assert.equal(sseMessage({ kind: 'voice' }), 'data: {"kind":"voice"}\n\n')
assert.equal(sseMessage({ kind: 'key', key: 'ok', edge: 'down' }),
  'data: {"kind":"key","key":"ok","edge":"down"}\n\n')
console.log('ok 4 - events are framed as server-sent messages')

console.log('\n4 assertions passed')
