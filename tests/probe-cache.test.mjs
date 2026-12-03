/**
 * The device route's request body ceiling, and the platform probes' caching.
 *
 * Two unrelated properties that share one concern: work the host does on behalf of
 * the settings page. The body ceiling keeps an anonymous route from being a memory
 * exhaustion; the cache keeps a slow system probe from being repeated on every
 * open. Both are pure enough to check without a server or a remote.
 */
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// ── The body ceiling ───────────────────────────────────────────────────────

/**
 * A request that yields the given chunks, the way Node hands them over.
 * @param chunks - what the client sends, in order.
 * @param headers - the headers it declares.
 */
function request(chunks, headers = {}) {
  const req = new EventEmitter()
  req.method = 'POST'
  req.headers = headers
  req.destroyed = false
  req.destroy = () => { req.destroyed = true }
  req[Symbol.asyncIterator] = async function* () {
    for (const chunk of chunks) yield chunk
  }
  return req
}

/** A response that records what was written. */
function response() {
  return {
    status: null,
    body: '',
    headers: {},
    writeHead(status, headers = {}) { this.status = status; this.headers = headers; return this },
    end(body = '') { this.body = body },
  }
}

const { BODY_LIMIT, readAddressBody } = await import('../dist/host/devices-body.js')

{
  const req = request(['{"address":"30:A1:81:E1:4D:4E"}'])
  const res = response()
  const read = await readAddressBody(req, res)
  assert.deepEqual(read, { kind: 'address', address: '30:A1:81:E1:4D:4E' }, 'the address is read')
  assert.equal(res.status, null, 'and nothing had to be refused')
  assert.equal(req.destroyed, false, 'a small request is left alone')
  ok('a body within the limit is read normally')
}

{
  const req = request(['x'], { 'content-length': String(BODY_LIMIT + 1) })
  const res = response()
  const read = await readAddressBody(req, res)
  assert.equal(read.kind, 'too-large')
  assert.equal(res.status, 413, 'the answer is 413, not a truncated parse')
  assert.ok(res.body.includes('too large'))
  assert.equal(req.destroyed, true, 'and the connection is cut, not left open for more')
  ok('a declared body over the limit is refused with 413 and destroyed')
}

{
  const big = 'x'.repeat(BODY_LIMIT + 10)
  const req = request([big])
  const res = response()
  const read = await readAddressBody(req, res)
  assert.equal(read.kind, 'too-large')
  assert.equal(res.status, 413)
  assert.equal(req.destroyed, true, 'the sender is cut off rather than read to the end')
  ok('a body over the limit with no declared length is refused and destroyed')
}

{
  const chunk = 'y'.repeat(512)
  const chunks = new Array(Math.ceil((BODY_LIMIT * 2) / chunk.length)).fill(chunk)
  const req = request(chunks)
  const res = response()
  const read = await readAddressBody(req, res)
  assert.equal(read.kind, 'too-large')
  assert.equal(res.status, 413)
  ok('a stream of small chunks is stopped once their total passes the limit')
}

{
  for (const body of ['not json', '{}', '{"address":42}']) {
    const req = request([body])
    const res = response()
    const read = await readAddressBody(req, res)
    assert.equal(read.kind, 'invalid', `${body} names no address`)
    assert.equal(res.status, null, 'and is not a size problem')
  }
  ok('an unparseable or addressless body is not fatal')
}

// 5b. A client that hangs up mid-body is not an error this route reports: the
//     iterator rejects, and there is nobody left to answer. The first version let
//     that rejection escape through the route handler.
{
  const req = request([])
  req[Symbol.asyncIterator] = async function* () { throw new Error('client hung up') }
  const res = response()
  const read = await readAddressBody(req, res)
  assert.equal(read.kind, 'aborted')
  assert.equal(res.status, null, 'nothing is written to a client that is gone')
  ok('a client that disconnects mid-body is reported, not thrown')
}

// 5c. The limit is bytes, not characters. A multi-byte body is one UTF-16 unit
//     per character but three or four bytes each, so measuring the string let a
//     body several times the limit through.
{
  // 4 x 3000 CJK characters = 12000 characters, ~36000 bytes: over the limit.
  const wide = '中'.repeat(12000)
  const req = request([wide])
  const res = response()
  const read = await readAddressBody(req, res)
  assert.equal(read.kind, 'too-large', 'a body over the limit in bytes is refused')
  assert.equal(res.status, 413)
  ok('the body limit counts bytes rather than characters')
}
// ── The probes do not block the event loop, and their answers are reused ────

// 6. Discovery answers without blocking. A synchronous probe holds the event loop
//    for its whole duration, so a 10 ms interval would fire zero or one times; a
//    `system_profiler` call that takes ~200 ms leaves room for many. Counting the
//    ticks is what makes this a real assertion — the first version of this test
//    started a timer and then never looked at it, so it would have passed against
//    `execFileSync` exactly as happily as against the fix.
{
  const { discover, forgetDiscoveryCache, DISCOVERY_TTL_MS } = await import('../dist/host/platform/darwin/devices.js')
  forgetDiscoveryCache()
  let ticks = 0
  const timer = setInterval(() => { ticks += 1 }, 10)
  const started = Date.now()
  const found = await discover()
  clearInterval(timer)
  const elapsed = Date.now() - started
  assert.ok(Array.isArray(found), 'discovery answers with a list')
  assert.ok(elapsed < 5000, 'and answers within the command timeout')
  // The probe costs a real command (measured at ~185 ms here). A blocked loop
  // could not have let the interval fire more than once or twice.
  if (elapsed >= 60) {
    assert.ok(ticks >= 3, `the event loop ran during the probe (${elapsed}ms, ${ticks} ticks)`)
  }
  assert.equal(DISCOVERY_TTL_MS, 5000, 'the answer is reused for five seconds')
  ok('discovery answers without blocking the event loop')
}

// 7. The second call inside the TTL is served without asking the system again.
//    Measured by time: the command costs about 200 ms, the cache costs nothing.
{
  const { discover, forgetDiscoveryCache } = await import('../dist/host/platform/darwin/devices.js')
  forgetDiscoveryCache()
  const started = Date.now()
  await discover()
  const first = Date.now() - started
  const again = Date.now()
  await discover()
  const second = Date.now() - again
  assert.ok(second * 4 < Math.max(first, 10), `the cached answer is much faster (${first}ms -> ${second}ms)`)
  ok('a discovery answer inside its TTL is served from the cache')
}

// 8. `fresh` is what a user's "Check again" button asks for: it pays the cost
//    again rather than answering from a cache that predates their change. The
//    assertion is the cost itself — a cached answer is indistinguishable from a
//    fresh one by value, only by time.
{
  const { discover, forgetDiscoveryCache } = await import('../dist/host/platform/darwin/devices.js')
  forgetDiscoveryCache()
  await discover()
  const warmStarted = Date.now()
  await discover()
  const warm = Date.now() - warmStarted
  const freshStarted = Date.now()
  await discover({ fresh: true })
  const fresh = Date.now() - freshStarted
  assert.ok(fresh > warm, `a fresh probe costs more than a cached one (${fresh}ms vs ${warm}ms)`)
  ok('a fresh answer skips the cache')
}

// 9. The profile probe is the same shape: cached for 30 s, fresh on demand, and
//    it never runs `profiles` synchronously while the host is handling a key.
{
  const { isProfileInstalled, forgetProfileCache, PROFILE_TTL_MS } = await import('../dist/host/platform/darwin/profile.js')
  assert.equal(PROFILE_TTL_MS, 30000, 'the profile answer is reused for thirty seconds')
  forgetProfileCache()
  const started = Date.now()
  const value = await isProfileInstalled()
  const first = Date.now() - started
  assert.equal(typeof value, 'boolean', 'the answer is a verdict, not a promise left hanging')
  const again = Date.now()
  await isProfileInstalled()
  const second = Date.now() - again
  assert.ok(second * 4 < Math.max(first, 10), `the cached answer is much faster (${first}ms -> ${second}ms)`)
  forgetProfileCache()
  ok('the profile probe is asynchronous and cached')
}

console.log(`\n${passed} assertions passed`)
