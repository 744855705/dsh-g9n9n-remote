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
import { REFERENCE_FIRMWARE } from '../dist/host/core/voice-firmware.js'

const CAPS = Uint8Array.from([0x0b, 0x01, 0x00, 0x02, 0x03, 0x00, 0xf7, 0x01, 0x00])
/** A press announcement; the last byte is the firmware's session id. */
const START = session => Uint8Array.from([0x04, 0x03, 0x02, session])
const STOP = Uint8Array.from([0x00, 0x02])
/** 128 silent bytes: the size this firmware sends, and a valid ADPCM payload. */
const AUDIO = new Uint8Array(128)

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/**
 * A session on a stubbed transport.
 * @param options - how the link behaves.
 */
function harness({
  writable = true,
  closeThrows = false,
  mode = 'remote',
  keepAliveMs,
  profile,
} = {}) {
  const seen = {
    starts: [],
    captures: [],
    empties: [],
    links: [],
    voiceKeys: [],
    frames: [],
    opens: 0,
    writes: 0,
    closes: 0,
  }
  let push = () => {}
  let endLink = () => {}
  const session = new VoiceSession(
    async handlers => {
      seen.opens += 1
      push = handlers.onFrame
      let end = () => {}
      const ended = new Promise(resolve => {
        end = resolve
      })
      endLink = end
      return {
        write: data => {
          seen.writes += 1
          seen.frames.push(data)
          return writable
        },
        ended,
        close: () => {
          seen.closes += 1
          if (closeThrows) throw new Error('close failed')
          end()
        },
      }
    },
    {
      onStart: id => {
        seen.starts.push(id)
      },
      onCapture: capture => {
        seen.captures.push(capture)
      },
      onEmpty: id => {
        seen.empties.push(id)
      },
      onLink: connected => {
        seen.links.push(connected)
      },
      onVoiceKey: () => {
        seen.voiceKeys.push(seen.voiceKeys.length + 1)
      },
    },
    profile,
    mode,
    keepAliveMs,
  )
  session.start()
  return {
    session,
    seen,
    send: frame => {
      push(frame)
    },
    endLink: () => {
      endLink()
    },
  }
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

// 11. A press whose stop frame never arrives does not swallow the next one. This
//     is the phantom press this firmware emits; counting its missing frame made
//     every later sentence stay unaired.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(CAPS)
  send(START(0x11))
  send(AUDIO)
  send(START(0x12)) // phantom: no audio, and its stop never comes
  send(START(0x13)) // the user speaks again
  send(AUDIO)
  send(STOP)
  assert.equal(seen.captures.length, 2, 'the phantom is handed over, and the new press ends')
  assert.equal(seen.empties.length, 1, 'the phantom carried no audio')
  assert.equal(seen.captures[1].reason, 'remote', 'the real stop closed the real press')
  session.stop()
  ok('a stop that never arrives does not swallow the next press')
}

// 12. In system-microphone mode a press is a toggle, and none of the firmware's
//     audio is recorded: the remote's microphone is off.
{
  const { session, seen, send } = harness({ mode: 'system' })
  await sleep(10)
  send(CAPS)
  send(START(0x11))
  send(AUDIO)
  send(AUDIO)
  send(STOP)
  assert.deepEqual(seen.voiceKeys, [1], 'the press toggles once')
  assert.equal(seen.starts.length, 0, 'no episode is announced in this mode')
  assert.equal(seen.captures.length, 0, 'and nothing is handed over to transcribe')
  session.stop()
  ok('system mode turns one press into one toggle and records nothing')
}

// 13. The phantom, zero-audio press this firmware emits after a real one must not
//     toggle the system microphone a second time — that would start and stop the
//     recording in the same breath.
{
  const { session, seen, send } = harness({ mode: 'system' })
  await sleep(10)
  send(CAPS)
  send(START(0x11))
  send(AUDIO)
  send(STOP)
  send(START(0x12))
  send(STOP)
  assert.deepEqual(seen.voiceKeys, [1], 'the phantom press carried no audio, so it is not a key')
  send(START(0x13))
  send(AUDIO)
  send(STOP)
  assert.deepEqual(seen.voiceKeys, [1, 2], 'the next real press toggles again')
  session.stop()
  ok('a zero-audio phantom press does not toggle the system microphone')
}

// 14. The switch applies to the live link, in both directions.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(CAPS)
  send(START(0x11))
  send(AUDIO)
  assert.equal(seen.starts.length, 1)
  session.setMicMode('system')
  send(AUDIO)
  send(STOP)
  assert.equal(seen.captures.length, 0, 'the abandoned recording is not delivered')
  assert.equal(seen.empties.length, 0, 'and not reported as an empty press either')
  send(START(0x12))
  send(AUDIO)
  send(STOP)
  assert.deepEqual(seen.voiceKeys, [1], 'the next press toggles the system microphone')
  session.setMicMode('remote')
  send(START(0x13))
  send(AUDIO)
  send(STOP)
  assert.equal(seen.captures.length, 1, 'switching back records from the remote microphone again')
  session.stop()
  ok('switching microphones takes effect on the live link')
}

// 15. A press that outlives the firmware's 60 s ceiling is kept alive with
//     MIC_EXTEND naming its own session, and the timer stops with the press.
{
  const { session, seen, send } = harness({ keepAliveMs: 40 })
  await sleep(10)
  send(CAPS)
  send(START(0x21))
  send(AUDIO)
  await sleep(130)
  const during = seen.frames.filter(frame => frame.length === 2 && frame[0] === 0x0e)
  assert.ok(during.length >= 2, 'the press is re-armed on the interval')
  assert.ok(
    during.every(frame => frame[1] === 0x21),
    'each extend names its own press',
  )
  const beforeStop = seen.frames.length
  send(STOP)
  await sleep(90)
  assert.equal(seen.frames.length, beforeStop, 'no extend is sent after the stop')
  session.stop()
  ok('a streaming press is kept alive with MIC_EXTEND until its stop')
}

// 16. System mode leaves the remote microphone alone: no audio is recorded,
//     so there is nothing to keep alive.
{
  const { session, seen, send } = harness({ mode: 'system', keepAliveMs: 40 })
  await sleep(10)
  send(CAPS)
  send(START(0x31))
  send(AUDIO)
  await sleep(90)
  assert.equal(
    seen.frames.filter(frame => frame.length === 2 && frame[0] === 0x0e).length,
    0,
    'system mode never arms the keepalive',
  )
  session.stop()
  ok('system mode does not arm the remote keepalive')
}

// 17. The interval itself belongs to the firmware: a profile that says how often
//     to re-arm is obeyed without the caller passing a number.
{
  const profile = { ...REFERENCE_FIRMWARE, id: 'test-batch', keepAliveMs: 40 }
  const { session, seen, send } = harness({ profile })
  await sleep(10)
  send(CAPS)
  send(START(0x41))
  send(AUDIO)
  await sleep(130)
  const during = seen.frames.filter(frame => frame.length === 2 && frame[0] === 0x0e)
  assert.ok(during.length >= 2, 'the profile interval is the one that fires')
  assert.ok(
    during.every(frame => frame[1] === 0x41),
    'each extend names its own press',
  )
  session.stop()
  ok('the keepalive interval is read from the firmware profile')
}

console.log(`\n${passed} assertions passed`)
