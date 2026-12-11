/**
 * The key loop, on its own.
 *
 * The flow stopped being testable while it lived in the host entry: opening a
 * report stream, retrying a refusal with a growing pause, reopening after the
 * remote sleeps, and letting a stop break the wait are all decisions, not wiring.
 */
import assert from 'node:assert/strict'
import { retryDelayMs, watchKeys } from '../dist/host/core/keys/key-session.js'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/**
 * A backend whose key links this test drives.
 * @param options - how opening behaves.
 */
function harness({ failures = 0 } = {}) {
  const seen = { opens: 0, events: [], paths: [], closed: 0 }
  const endings = []
  let attempts = 0
  const backend = {
    openKeys: async () => {
      seen.opens += 1
      attempts += 1
      if (attempts <= failures) throw new Error('no device')
      let end = () => {}
      const ended = new Promise(resolve => {
        end = resolve
      })
      endings.push(end)
      return {
        path: 'test',
        ended,
        close: () => {
          seen.closed += 1
          end()
        },
      }
    },
  }
  return {
    backend,
    seen,
    endings,
    hooks: {
      publish: event => {
        seen.events.push(event)
      },
      onPath: path => {
        seen.paths.push(path)
      },
      isStopped: () => false,
    },
  }
}

/**
 * Run a block with the reopen delay compressed.
 * @param run - what to run.
 */
async function withCompressedRetry(run) {
  const real = globalThis.setTimeout
  globalThis.setTimeout = (fn, ms, ...rest) => real(fn, ms >= 3_000 ? 20 : ms, ...rest)
  // The retry pause is unreferenced in production so it can never keep the host
  // alive; in a test it is the only pending work, so the test holds the loop
  // itself and the wait is real.
  const keepAlive = real(() => {}, 30_000)
  try {
    return await run()
  } finally {
    globalThis.setTimeout = real
    clearTimeout(keepAlive)
  }
}

// 1. Opening publishes the link, and stopping ends the loop.
{
  const h = harness()
  const session = watchKeys(h.backend, 'AA:BB', h.hooks)
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(h.seen.opens, 1, 'one link is opened')
  assert.deepEqual(h.seen.events, [{ kind: 'status', keys: true }], 'the link is announced up')
  session.stop()
  await session.done
  assert.equal(h.seen.closed, 1, 'the link is closed on stop')
  ok('opening publishes the link, and stopping closes it')
}

// 2. A link that ends is reopened, and the keys are not released by proxy.
{
  await withCompressedRetry(async () => {
    const h = harness()
    const session = watchKeys(h.backend, 'AA:BB', h.hooks)
    await new Promise(resolve => setTimeout(resolve, 20))
    h.endings[0]()
    await new Promise(resolve => setTimeout(resolve, 60))
    assert.equal(h.seen.opens, 2, 'a link that ended is replaced')
    assert.deepEqual(
      h.seen.events.filter(e => e.kind === 'status'),
      [
        { kind: 'status', keys: true },
        { kind: 'status', keys: false },
        { kind: 'status', keys: true },
      ],
      'the page hears both changes',
    )
    session.stop()
    await session.done
  })
  ok('a key link that ends is reopened')
}

// 3. A machine that refuses twice is not retried forever.
{
  await withCompressedRetry(async () => {
    const h = harness({ failures: Number.MAX_SAFE_INTEGER })
    const session = watchKeys(h.backend, 'AA:BB', h.hooks)
    await new Promise(resolve => setTimeout(resolve, 120))
    assert.ok(h.seen.opens >= 4, `a refusing device is retried (${h.seen.opens} opens)`)
    // One explanation per streak: the page does not need an event per attempt.
    assert.equal(h.seen.events.length, 1, 'the page is told once')
    assert.equal(h.seen.events[0].kind, 'status')
    assert.equal(h.seen.events[0].keys, false)
    assert.equal(h.seen.events[0].reason, 'no device', 'with the reason it could not open')
    session.stop()
    await session.done
  })
  ok('a key device that keeps refusing is retried instead of abandoned')
}

// 3b. The pause between attempts doubles from three seconds and stops growing.
{
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 10].map(retryDelayMs),
    [3_000, 6_000, 12_000, 24_000, 30_000, 30_000, 30_000],
  )
  assert.equal(retryDelayMs(0), 3_000, 'a zero count is still the first attempt')
  ok('the reopen delay doubles from three seconds and is capped at thirty')
}

// 4. A stop during the wait for the link ends the loop without waiting it out.
{
  const h = harness()
  let stopped = false
  const session = watchKeys(h.backend, 'AA:BB', { ...h.hooks, isStopped: () => stopped })
  await new Promise(resolve => setTimeout(resolve, 20))
  stopped = true
  // The links never end; the loop must notice the stop on its own.
  await Promise.race([
    session.done,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('the loop ignored the stop')), 1_000),
    ),
  ])
  ok('a stop breaks the wait for the link')
}

console.log(`\n${passed} assertions passed`)
