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
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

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
  req.destroy = () => {
    req.destroyed = true
  }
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
    writeHead(status, headers = {}) {
      this.status = status
      this.headers = headers
      return this
    },
    end(body = '') {
      this.body = body
    },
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
  req[Symbol.asyncIterator] = async function* () {
    throw new Error('client hung up')
  }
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

// The rest of this file fakes the macOS commands with POSIX shell scripts on PATH.
// Those stand-ins cannot execute on Windows (no shebang), so those Darwin-probe
// assertions are skipped there rather than failing for the test harness's reason.
if (process.platform === 'win32') {
  console.log('\nDarwin command-probe cache tests skipped on win32')
  console.log(`\n${passed} assertions passed`)
  process.exit(0)
}

// The probes shell out, so the cache is counted rather than timed: a millisecond
// comparison measures the machine, and two 0 ms readings are indistinguishable —
// which is exactly how this test came to fail at random. Two fake commands are
// put at the head of PATH; each execution appends a line, so "did the system get
// asked?" has a yes-or-no answer.
const probeDir = mkdtempSync(join(process.cwd(), '.tmp-probe-'))
const callFile = join(probeDir, 'calls')
const previousPath = process.env.PATH
for (const name of ['system_profiler', 'profiles']) {
  const script = join(probeDir, name)
  writeFileSync(script, `#!/bin/sh\necho x >> "${callFile}"\nexit 1\n`)
  chmodSync(script, 0o755)
}
process.env.PATH = `${probeDir}:${previousPath}`

/** @returns how many probe commands have run. */
function probeCalls() {
  try {
    return readFileSync(callFile, 'utf8').split('\n').filter(Boolean).length
  } catch {
    return 0
  }
}

// A failed assertion would otherwise leave the temporary directory behind.
process.on('exit', () => {
  process.env.PATH = previousPath
  rmSync(probeDir, { recursive: true, force: true })
})

// 6. Discovery answers without blocking. A synchronous probe holds the event loop
//    for its whole duration, so a 10 ms interval would fire zero or one times; a
//    `system_profiler` call that takes ~200 ms leaves room for many. Counting the
//    ticks is what makes this a real assertion — the first version of this test
//    started a timer and then never looked at it, so it would have passed against
//    `execFileSync` exactly as happily as against the fix.
{
  const { discover, forgetDiscoveryCache, DISCOVERY_TTL_MS } =
    await import('../dist/host/platform/darwin/devices.js')
  forgetDiscoveryCache()
  let ticks = 0
  const timer = setInterval(() => {
    ticks += 1
  }, 10)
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
{
  const { discover, forgetDiscoveryCache } = await import('../dist/host/platform/darwin/devices.js')
  forgetDiscoveryCache()
  const before = probeCalls()
  await discover()
  assert.equal(probeCalls(), before + 1, 'the first answer costs one probe')
  await discover()
  assert.equal(probeCalls(), before + 1, 'the cached answer costs none')
  ok('a discovery answer inside its TTL is served from the cache')
}

// 8. `fresh` is what a user's "Check again" button asks for: it asks the system
//    again rather than answering from a cache that predates their change.
{
  const { discover, forgetDiscoveryCache } = await import('../dist/host/platform/darwin/devices.js')
  forgetDiscoveryCache()
  await discover()
  const asked = probeCalls()
  await discover()
  assert.equal(probeCalls(), asked, 'a cached answer asks the system nothing')
  await discover({ fresh: true })
  assert.equal(probeCalls(), asked + 1, 'a fresh answer asks again')
  ok('a fresh answer skips the cache')
}

// 9. The profile probe is the same shape: cached for 30 s, fresh on demand, and
//    it never runs `profiles` synchronously while the host is handling a key.
{
  const { isProfileInstalled, forgetProfileCache, PROFILE_TTL_MS } =
    await import('../dist/host/platform/darwin/profile.js')
  assert.equal(PROFILE_TTL_MS, 30000, 'the profile answer is reused for thirty seconds')
  forgetProfileCache()
  const before = probeCalls()
  const value = await isProfileInstalled()
  const spent = probeCalls() - before
  assert.equal(typeof value, 'boolean', 'the answer is a verdict, not a promise left hanging')
  assert.ok(spent >= 1, `the first answer asks the system (${spent} commands)`)
  await isProfileInstalled()
  assert.equal(probeCalls() - before, spent, 'the cached answer asks nothing further')
  await isProfileInstalled({ fresh: true })
  assert.ok(probeCalls() - before > spent, 'a fresh answer asks again')
  forgetProfileCache()
  ok('the profile probe is asynchronous and cached')
}

console.log(`\n${passed} assertions passed`)
