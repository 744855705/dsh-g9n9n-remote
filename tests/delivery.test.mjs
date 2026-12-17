/**
 * The delivery bookkeeping, on its own.
 *
 * The host entry's ownership rules moved out of index.js unchanged; these cases
 * pin them where they can be read in one place: who owns a press, what happens
 * when that page's stream is gone, the size of the record, and what a page that
 * arrives late is told.
 */
import assert from 'node:assert/strict'

const { Delivery } = await import('../dist/host/core/delivery.js')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/** A hub that records every attempt and answers for the pages that are live. */
function makeHub() {
  const calls = []
  const delivered = []
  const live = new Set()
  return {
    calls,
    delivered,
    live,
    publish(event) {
      calls.push({ to: '*', event })
    },
    publishTo(page, event) {
      calls.push({ to: page, event })
      if (!live.has(page)) return false
      delivered.push({ to: page, event })
      return true
    },
  }
}

// 1. The owner is fixed when the press starts; a later focus change does not
//    move the rest of the press to the new page.
{
  const hub = makeHub()
  hub.live.add('A')
  hub.live.add('B')
  const delivery = new Delivery(hub, () => [])
  delivery.focus('A', true)
  delivery.send(1, { kind: 'voice', episode: 1 })
  delivery.focus('B', true)
  delivery.send(1, { kind: 'voiceEmpty', episode: 1 })
  assert.deepEqual(
    hub.calls.filter(call => call.to === 'A').map(call => call.event.kind),
    ['voice', 'voiceEmpty'],
  )
  assert.deepEqual(
    hub.calls.filter(call => call.to === 'B'),
    [],
  )
  ok('the owner is fixed at press start')
}

// 2. With no page in front, the page that connected last takes the press.
{
  const hub = makeHub()
  hub.live.add('A')
  hub.live.add('B')
  const delivery = new Delivery(hub, () => [])
  delivery.connected('A')
  delivery.connected('B')
  delivery.send(2, { kind: 'voice', episode: 2 })
  assert.deepEqual(
    hub.calls.filter(call => call.event.kind === 'voice').map(call => call.to),
    ['B'],
  )
  ok('with no focus, the page that connected last takes the press')
}

// 3. A dead stream is skipped, and the press is remembered against the page
//    that did take it.
{
  const hub = makeHub()
  hub.live.add('A')
  const delivery = new Delivery(hub, () => [])
  delivery.focus('A', true)
  delivery.send(1, { kind: 'voice', episode: 1 })
  hub.live.delete('A')
  hub.live.add('B')
  delivery.connected('B')
  delivery.send(1, { kind: 'voiceEmpty', episode: 1 })
  assert.deepEqual(
    hub.delivered.filter(call => call.to === 'A' && call.event.kind === 'voiceEmpty'),
    [],
    'the dead page is not delivered to',
  )
  assert.deepEqual(
    hub.delivered.filter(call => call.to === 'B' && call.event.kind === 'voiceEmpty'),
    [{ to: 'B', event: { kind: 'voiceEmpty', episode: 1 } }],
    'the page that took it is',
  )
  ok('a dead stream is skipped and the press moves to the page that took it')
}

// 4. Only 64 presses are remembered; the oldest one falls back to the page in
//    front rather than to a page it no longer remembers.
{
  const hub = makeHub()
  hub.live.add('A')
  hub.live.add('B')
  const delivery = new Delivery(hub, () => [])
  delivery.focus('A', true)
  for (let episode = 1; episode <= 65; episode += 1) {
    delivery.send(episode, { kind: 'voice', episode })
  }
  delivery.focus('B', true)
  delivery.send(1, { kind: 'voiceEmpty', episode: 1 })
  delivery.send(3, { kind: 'voiceEmpty', episode: 3 })
  assert.deepEqual(
    hub.calls.filter(call => call.to === 'B' && call.event.kind === 'voiceEmpty'),
    [{ to: 'B', event: { kind: 'voiceEmpty', episode: 1 } }],
    'the evicted press falls back to the page in front',
  )
  assert.deepEqual(
    hub.calls.filter(call => call.to === 'A' && call.event.kind === 'voiceEmpty'),
    [{ to: 'A', event: { kind: 'voiceEmpty', episode: 3 } }],
    'a press still inside the window keeps its owner',
  )
  ok('the owner window is capped at 64 presses')
}

// 5. Reset forgets press ownership and keeps the page records: a link swap
//    must not silence voice delivery to the page the user is typing in.
{
  const hub = makeHub()
  hub.live.add('A')
  hub.live.add('B')
  const delivery = new Delivery(hub, () => [])
  delivery.focus('A', true)
  delivery.send(1, { kind: 'voice', episode: 1 })
  delivery.focus('B', true)
  delivery.reset()
  delivery.send(1, { kind: 'voiceEmpty', episode: 1 })
  assert.deepEqual(
    hub.calls.filter(call => call.event.kind === 'voiceEmpty').map(call => call.to),
    ['B'],
    'the press belongs to the page in front again after the owners are cleared',
  )
  delivery.front({ kind: 'voiceKey' })
  assert.deepEqual(
    hub.calls.filter(call => call.event.kind === 'voiceKey').map(call => call.to),
    ['B'],
    'and the page in front still receives the front-delivered event',
  )
  ok('reset forgets presses and keeps the page records')
}

// 6. A page that takes focus is told about every transcript still waiting.
{
  const hub = makeHub()
  hub.live.add('A')
  hub.live.add('B')
  const waiting = [
    { episode: 7, seconds: 1.2 },
    { episode: 8, seconds: 0.8 },
  ]
  const delivery = new Delivery(hub, () => waiting)
  delivery.focus('A', true)
  assert.deepEqual(
    hub.calls.filter(call => call.event.kind === 'textReady').map(call => call.to),
    ['A', 'A'],
  )
  delivery.connected('B')
  assert.deepEqual(
    hub.calls.filter(call => call.event.kind === 'textReady').map(call => call.to),
    ['A', 'A'],
    'a page that connects while another is in front is not told',
  )
  delivery.focus('A', false)
  delivery.connected('B')
  assert.deepEqual(
    hub.calls.filter(call => call.event.kind === 'textReady').map(call => call.to),
    ['A', 'A', 'B', 'B'],
    'once nothing is in front, the page that connects is told',
  )
  ok('a page that takes focus or connects learns what is waiting')
}

// 7. The front delivery targets one page, and only broadcasts when there is
//    none to target.
{
  const hub = makeHub()
  hub.live.add('A')
  const delivery = new Delivery(hub, () => [])
  delivery.front({ kind: 'voiceKey' })
  assert.deepEqual(
    hub.calls.map(call => call.to),
    ['*'],
    'with no page, the event is broadcast',
  )
  delivery.focus('A', true)
  delivery.front({ kind: 'voiceKey' })
  assert.deepEqual(
    hub.calls.map(call => call.to),
    ['*', 'A'],
    'with a page in front, only it is told',
  )
  ok('the front delivery targets one page and only broadcasts when there is none')
}

console.log(`\n${passed} assertions passed`)
