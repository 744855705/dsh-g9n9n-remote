/**
 * The key stream has to notice a connection that died silently.
 *
 * A host restart can leave the browser's socket half-open: no error, no close,
 * and nothing arriving. The host heartbeats, and this watcher treats a silence
 * longer than the heartbeat window as a dead stream.
 */
import assert from 'node:assert/strict'

/** The fake stream the watcher opens; every instance is recorded. */
class FakeSource {
  static instances = []
  constructor(url) {
    this.url = url
    this.closed = false
    FakeSource.instances.push(this)
  }
  close() {
    this.closed = true
  }
}

globalThis.EventSource = FakeSource

const { watchRemoteKeys } = await import('../src/remote/remote-keys.ts')

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// 1. A stream that says nothing at all is replaced.
{
  FakeSource.instances = []
  const statuses = []
  const stop = watchRemoteKeys(
    () => {},
    connected => statuses.push(connected),
    'p1',
    {
      retryMs: 40,
      silenceMs: 60,
      checkMs: 20,
    },
  )
  await sleep(5)
  assert.equal(FakeSource.instances.length, 1, 'one stream is opened')
  assert.equal(FakeSource.instances[0].url, '/g9n9n-remote/events?page=p1')
  await sleep(150)
  assert.ok(FakeSource.instances.length >= 2, 'a silent stream is reopened')
  assert.equal(FakeSource.instances[0].closed, true, 'and the dead one is closed')
  assert.ok(statuses.includes(false), 'the page is told the stream went away')
  stop()
  ok('a stream that stays silent is closed and reopened')
}

// 2. Heartbeats keep the stream alive: no reconnect, no status noise.
{
  FakeSource.instances = []
  const events = []
  const stop = watchRemoteKeys(
    event => events.push(event),
    () => {},
    'p2',
    {
      retryMs: 20,
      silenceMs: 200,
      checkMs: 20,
    },
  )
  await sleep(5)
  const first = FakeSource.instances[0]
  const chatter = setInterval(() => {
    first.onmessage?.({ data: '{"kind":"ping"}' })
  }, 20)
  await sleep(300)
  clearInterval(chatter)
  assert.equal(FakeSource.instances.length, 1, 'a stream that keeps talking is not replaced')
  assert.equal(first.closed, false)
  assert.ok(
    events.some(event => event.kind === 'ping'),
    'the heartbeat reaches the page as an event',
  )
  stop()
  ok('a heartbeat keeps the stream and arrives as a ping event')
}

// 3. Teardown closes the stream and stops watching.
{
  FakeSource.instances = []
  const stop = watchRemoteKeys(
    () => {},
    () => {},
    'p3',
    { retryMs: 10, silenceMs: 30, checkMs: 10 },
  )
  await sleep(5)
  const only = FakeSource.instances[0]
  stop()
  assert.equal(only.closed, true)
  await sleep(120)
  assert.equal(FakeSource.instances.length, 1, 'nothing reconnects after teardown')
  ok('teardown closes the stream and stops the watchdog')
}

console.log(`\n${passed} assertions passed`)
