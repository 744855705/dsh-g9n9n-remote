/**
 * The host event fan-out and its wire format.
 */
import assert from 'node:assert/strict'
import { EventHub, sseMessage } from '../host/events.ts'

const hub = new EventHub()
const seen = []
const stop = hub.subscribe(event => {
  seen.push(event)
})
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
hub.subscribe(() => {
  throw new Error('page closed')
})
hub.subscribe(event => {
  good.push(event)
})
hub.publish({ kind: 'status', connected: true })
assert.equal(good.length, 1)
assert.equal(hub.size, 1, 'the throwing subscriber is dropped')
console.log('ok 3 - a failing subscriber is dropped without stopping the rest')

assert.equal(sseMessage({ kind: 'voice' }), 'data: {"kind":"voice"}\n\n')
assert.equal(
  sseMessage({ kind: 'key', key: 'ok', edge: 'down' }),
  'data: {"kind":"key","key":"ok","edge":"down"}\n\n',
)
console.log('ok 4 - events are framed as server-sent messages')

// A directed event reaches the page it names and nobody else: a press's words
// must not be written into a second window's field.
{
  const directed = new EventHub()
  const front = []
  const background = []
  directed.subscribe(event => {
    front.push(event)
  }, 'front')
  directed.subscribe(event => {
    background.push(event)
  }, 'background')
  assert.equal(directed.publishTo('front', { kind: 'voice', episode: 3 }), true)
  assert.deepEqual(front, [{ kind: 'voice', episode: 3 }])
  assert.deepEqual(background, [], 'the other page hears nothing')
  console.log('ok 5 - a directed event reaches only the page it names')
}

// A page that is not connected is what "false" means, and the caller acts on it
// by keeping the words for later. Reporting delivery it did not make would leave
// the words waiting forever.
{
  const directed = new EventHub()
  directed.subscribe(() => {}, 'front')
  assert.equal(directed.publishTo('nobody', { kind: 'voice', episode: 1 }), false)
  assert.equal(directed.size, 1)
  console.log('ok 6 - an unknown page answers false')
}

// A subscriber whose write fails is a closed page: it is dropped so it cannot
// look reachable again, and the caller is told this delivery did not happen.
{
  const directed = new EventHub()
  directed.subscribe(() => {
    throw new Error('the page stream has ended')
  }, 'gone')
  const other = []
  directed.subscribe(event => {
    other.push(event)
  }, 'open')
  assert.equal(directed.publishTo('gone', { kind: 'voice', episode: 1 }), false)
  assert.equal(directed.size, 1, 'the failing page is dropped')
  assert.equal(directed.publishTo('open', { kind: 'voice', episode: 1 }), true)
  assert.deepEqual(other, [{ kind: 'voice', episode: 1 }])
  console.log('ok 7 - a failing target is dropped and reports false')
}

// Connection order is what "the page that connected last" means, so the ids have
// to come back in the order the streams were opened.
{
  const directed = new EventHub()
  directed.subscribe(() => {}, 'first')
  directed.subscribe(() => {})
  directed.subscribe(() => {}, 'second')
  assert.deepEqual(directed.pages(), ['first', 'second'], 'unnamed subscribers are not pages')
  console.log('ok 8 - pages lists the connected pages in connection order')
}

console.log('\n8 assertions passed')
