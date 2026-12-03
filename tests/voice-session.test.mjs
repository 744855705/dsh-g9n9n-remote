/**
 * The link layer: connecting, capability exchange, ending, retrying.
 *
 * What the frames mean is tested in tests/voice-episodes.test.mjs, on the state
 * machine directly and without waiting. This file keeps the part that only a
 * session can show: whether a transport is opened and replaced, whether the
 * capability reply is asked for again when it never came, and whether the debt
 * deadline is actually armed.
 */
import assert from 'node:assert/strict'
import { VoiceSession } from '../dist/host/core/voice-session.js'

const CAPS = Uint8Array.from([0x0b, 0x01, 0x00, 0x02, 0x03, 0x00, 0xf7, 0x01, 0x00])
/** A press announcement; the last byte is the firmware's session id. */
const START = (session) => Uint8Array.from([0x04, 0x03, 0x02, session])
const STOP = Uint8Array.from([0x00, 0x02])
/** 128 silent bytes: the size this firmware sends, and a valid ADPCM payload. */
const AUDIO = new Uint8Array(128)

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/**
 * A session on a stubbed transport.
 * @param options - how the link behaves.
 */
function harness({ writable = true, closeThrows = false } = {}) {
  const seen = { starts: [], captures: [], empties: [], links: [], opens: 0, writes: 0, closes: 0 }
  let push = () => {}
  let endLink = () => {}
  const session = new VoiceSession(
    async (handlers) => {
      seen.opens += 1
      push = handlers.onFrame
      let end = () => {}
      const ended = new Promise(resolve => { end = resolve })
      endLink = end
      return {
        write: () => { seen.writes += 1; return writable },
        ended,
        close: () => {
          seen.closes += 1
          if (closeThrows) throw new Error('close failed')
          end()
        },
      }
    },
    {
      onStart: (id) => { seen.starts.push(id) },
      onCapture: (capture) => { seen.captures.push(capture) },
      onEmpty: (id) => { seen.empties.push(id) },
      onLink: (connected) => { seen.links.push(connected) },
    },
  )
  session.start()
  return { session, seen, send: (frame) => { push(frame) }, endLink: () => { endLink() } }
}

/**
 * Run a block with one timer family compressed.
 *
 * The debt window is two minutes by design; a test that waited it out would be
 * useless. Only delays between 100 s and 300 s are remapped — the reconnect is
 * 2 s and the idle watchdog 600 s, so neither can be caught by accident.
 * @param run - what to run while compressed.
 */
async function withCompressedDebt(run) {
  const real = globalThis.setTimeout
  globalThis.setTimeout = (fn, ms, ...rest) => real(fn, ms !== undefined && ms >= 100_000 && ms <= 300_000 ? 30 : ms, ...rest)
  try { return await run() } finally { globalThis.setTimeout = real }
}

// 1. A press that arrives over the link reaches the page as one capture.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(CAPS)
  send(START(0x11))
  send(AUDIO)
  send(AUDIO)
  send(STOP)
  assert.deepEqual(seen.starts, [1])
  assert.equal(seen.captures.length, 1)
  assert.equal(seen.captures[0].reason, 'remote')
  session.stop()
  ok('a press that arrives over the link becomes one capture')
}

// 2. A link that ends hands over what arrived, and is reported down.
{
  const { session, seen, send, endLink } = harness()
  await sleep(10)
  send(CAPS)
  send(START(0x11))
  send(AUDIO)
  endLink()
  await sleep(20)
  assert.equal(seen.captures.length, 1, 'the link ending is the only stop this press gets')
  assert.equal(seen.captures[0].reason, 'ended')
  assert.ok(seen.links.includes(true), 'the link was reported up')
  assert.equal(seen.links.at(-1), false, 'and is reported down')
  session.stop()
  ok('a link that ends hands over its audio and is reported down')
}

// 3. The link state is reported both ways.
{
  const { session, seen } = harness()
  await sleep(10)
  assert.deepEqual(seen.links, [true], 'the link is reported up')
  session.stop()
  assert.equal(seen.links.at(-1), false, 'and reported down on stop')
  ok('the link state is reported both ways')
}

// 4. A link that ends is replaced without restarting the host.
{
  const { session, seen, endLink } = harness()
  await sleep(10)
  assert.equal(seen.opens, 1)
  endLink()
  // RETRY_MS is 2 s; give the retry room to fire.
  await sleep(2300)
  assert.ok(seen.opens >= 2, 'a new transport is opened')
  session.stop()
  ok('a link that ends is replaced without restarting the host')
}

// 5. Stopping must not leave a retry armed.
{
  const { session, seen, endLink } = harness()
  await sleep(10)
  endLink()
  session.stop()
  const afterStop = seen.opens
  await sleep(2300)
  assert.equal(seen.opens, afterStop, 'no attempt is made after stop()')
  ok('stopping the session cancels the pending retry')
}

// 6. A transport that refuses the capability request is not a live link.
{
  const { session, seen } = harness({ writable: false })
  await sleep(10)
  assert.equal(seen.writes, 1)
  assert.deepEqual(seen.links, [false], 'a refused write is never reported as a live link')
  assert.equal(seen.closes, 1, 'the link that cannot be written to is closed')
  session.stop()
  ok('a refused capability write is not reported as a connected link')
}

// 7. Refusing the write must schedule the next attempt.
{
  const { session, seen } = harness({ writable: false })
  await sleep(2300)
  assert.ok(seen.opens >= 2, 'a refused write is retried after RETRY_MS')
  assert.ok(!seen.links.includes(true), 'and the link is never claimed to be up')
  session.stop()
  ok('a refused write reconnects instead of waiting for the watchdog')
}

// 8. A working link still reports up.
{
  const { session, seen } = harness()
  await sleep(10)
  assert.deepEqual(seen.links, [true])
  session.stop()
  ok('an accepted capability write reports the link up')
}

// 9. Closing a refused transport may itself fail; the retry must survive it.
{
  const { session, seen } = harness({ writable: false, closeThrows: true })
  await sleep(2300)
  assert.ok(seen.opens >= 2, 'the retry survives a close() that throws')
  session.stop()
  ok('a close() that throws does not stop the reconnect')
}

// 10. A press before the capability reply asks for it again. Without that, every
//     audio frame is dropped and the page shows a microphone that records nothing.
{
  const { session, seen, send } = harness()
  await sleep(10)
  assert.equal(seen.writes, 1, 'the connection asks once')
  send(START(0x11))
  assert.equal(seen.writes, 2, 'a press without a frame size asks again')
  send(CAPS)
  send(AUDIO)
  send(STOP)
  assert.equal(seen.captures.length, 1, 'and once the reply arrives the press decodes')
  session.stop()
  ok('a press before the capability reply asks for it again')
}

// 11. The debt deadline is armed by the session and actually fires. If it never
//     did, one lost stop frame would swallow every later release until a restart.
{
  await withCompressedDebt(async () => {
    const { session, seen, send } = harness()
    await sleep(10)
    send(CAPS)
    send(START(0x11))
    send(AUDIO)
    send(START(0x12))
    send(AUDIO)
    assert.equal(seen.captures.length, 1, 'the first press is handed over')
    await sleep(80)
    send(STOP)
    assert.equal(seen.captures.length, 2, 'the debt was written off, so the stop closes its press')
    assert.equal(seen.captures[1].reason, 'remote')
    session.stop()
  })
  ok('the session arms the debt deadline, and it fires')
}

console.log(`\n${passed} assertions passed`)
