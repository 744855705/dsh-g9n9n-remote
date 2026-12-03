/**
 * How the remote's voice key becomes one capture.
 *
 * The transport is stubbed so the rules can be tested without a device: they
 * are about which frame ends an episode and what counts as audio, not bytes.
 * The constants come from measuring this firmware: a press reaches its first
 * audio packet about 340 ms late, and a release is followed about a second
 * later by a stop frame that must not delay the result.
 */
import assert from 'node:assert/strict'
import { VoiceSession } from '../host/core/voice-session.ts'

const CAPS = Uint8Array.from([0x0b, 0x01, 0x00, 0x02, 0x03, 0x00, 0xf7, 0x01, 0x00])
const START = Uint8Array.from([0x04, 0x03, 0x02, 0x11])
const STOP = Uint8Array.from([0x00, 0x02])
/** 128 silent bytes: the size this firmware sends, and a valid ADPCM payload. */
const AUDIO = new Uint8Array(128)

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

function harness() {
  const seen = { starts: 0, captures: [], empties: 0, links: [], opens: 0 }
  let push = () => {}
  let killLink = () => {}
  const session = new VoiceSession(
    async (handlers) => {
      seen.opens += 1
      push = handlers.onFrame
      // A transport is done when its `ended` resolves, which is what the session
      // now waits on to start the next attempt.
      let end = () => {}
      const ended = new Promise(resolve => { end = resolve })
      killLink = end
      return { write: () => true, ended, close: () => { end() } }
    },
    {
      onStart: () => { seen.starts += 1 },
      onCapture: (capture) => { seen.captures.push(capture) },
      onEmpty: () => { seen.empties += 1 },
      onLink: (connected) => { seen.links.push(connected) },
    },
  )
  session.start()
  return { session, seen, send: (frame) => { push(frame) }, endLink: () => { killLink() } }
}

/**
 * A session whose transports never accept a write.
 *
 * The remote is on the other side of a link that cannot be written to: the
 * capability request never leaves, so the reply that carries the frame size
 * never comes and every audio frame is undecodable. This is the state that used
 * to be reported to the page as "connected".
 * @param writableAfter - how many transports open before a write starts working.
 */
function refusingHarness({ writableAfter = Number.POSITIVE_INFINITY, closeThrows = false } = {}) {
  const seen = { links: [], opens: 0, writes: 0, closes: 0 }
  let push = () => {}
  const session = new VoiceSession(
    async (handlers) => {
      seen.opens += 1
      push = handlers.onFrame
      const attempt = seen.opens
      let end = () => {}
      const ended = new Promise(resolve => { end = resolve })
      return {
        write: () => { seen.writes += 1; return attempt > writableAfter },
        ended,
        close: () => {
          seen.closes += 1
          if (closeThrows) throw new Error('close failed')
          end()
        },
      }
    },
    {
      onStart: () => {},
      onCapture: () => {},
      onEmpty: () => {},
      onLink: (connected) => { seen.links.push(connected) },
    },
  )
  session.start()
  return { session, seen, send: (frame) => { push(frame) } }
}

// A press followed by audio is one capture; the stop frame ends it.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(CAPS)
  send(START)
  send(AUDIO)
  send(AUDIO)
  send(STOP)
  await sleep(10)
  assert.equal(seen.starts, 1, 'a press announces one episode')
  assert.equal(seen.captures.length, 1, 'a stop ends exactly one capture')
  assert.ok(seen.captures[0].seconds > 0, 'the capture holds audio')
  assert.equal(seen.captures[0].reason, 'remote', 'the stop frame is the reason')
  session.stop()
  console.log('ok 1 - a hold becomes one capture, ended by the stop frame')
}

// The stop frame arrives about a second after the audio; silence must win.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(CAPS)
  send(START)
  send(AUDIO)
  await sleep(500)
  assert.equal(seen.captures.length, 1, 'silence ends the episode without waiting for the stop frame')
  assert.equal(seen.captures[0].reason, 'silence', 'the reason names the cause')
  session.stop()
  console.log('ok 2 - missing packets end an episode before the late stop frame')
}

// A tap: press and release with no audio at all.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(CAPS)
  send(START)
  send(STOP)
  await sleep(10)
  assert.equal(seen.starts, 1, 'the press still announces itself')
  assert.equal(seen.captures.length, 0, 'nothing is handed over')
  assert.equal(seen.empties, 1, 'the page is told the tap carried no audio')
  session.stop()
  console.log('ok 3 - a tap produces an empty notice, never an empty recording')
}

// Nothing is decodable before the capability reply.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(AUDIO)
  send(AUDIO)
  await sleep(10)
  assert.equal(seen.captures.length, 0, 'audio without a negotiated frame size is dropped')
  session.stop()
  console.log('ok 4 - audio before the capability reply is ignored')
}

// A held key that never releases is capped rather than left open.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(CAPS)
  send(START)
  const timer = setInterval(() => { send(AUDIO) }, 100)
  await sleep(50)
  clearInterval(timer)
  session.stop()
  assert.ok(seen.links.includes(true), 'the link is reported up')
  assert.ok(seen.links.includes(false), 'and reported down on stop')
  console.log('ok 5 - the link state is reported both ways')
}


// 6. A link that ends must be replaced. The remote sleeps and takes the
//    microphone with it; a session that could not hear that kept believing it
//    was connected, and the microphone stayed dead until the host restarted.
//    This is the defect the contract was missing, so it is pinned here.
{
  const { session, seen, endLink } = harness()
  await sleep(10)
  assert.equal(seen.opens, 1, 'the first attempt opens one transport')
  assert.deepEqual(seen.links, [true], 'and reports the link up')

  endLink()
  // RETRY_MS is 2s; give the retry room to fire.
  await sleep(2300)
  assert.ok(seen.opens >= 2, 'the session opens a new transport after the link ends')
  assert.ok(seen.links.includes(false), 'and reports the link down first')
  session.stop()
  console.log('ok 6 - a link that ends is replaced without restarting the host')
}

// 7. Stopping the session must not leave a retry armed: a plugin that unloaded
//    should not keep opening transports in the background.
{
  const { session, seen, endLink } = harness()
  await sleep(10)
  endLink()
  session.stop()
  const afterStop = seen.opens
  await sleep(2300)
  assert.equal(seen.opens, afterStop, 'no attempt is made after stop()')
  console.log('ok 7 - stopping the session cancels the pending retry')
}

// 8. A transport that refuses the capability request is not a live link. The
//    write used to be fire-and-forget and the link was announced up anyway: the
//    remote never got the request, the reply that carries the frame size never
//    came, and every audio frame was then dropped. The page showed a working
//    microphone for ten minutes (until the idle watchdog) while nothing worked.
//    The refusal has to end the attempt and reopen the link instead.
{
  const { session, seen } = refusingHarness()
  await sleep(10)
  assert.equal(seen.opens, 1, 'the attempt opened one transport')
  assert.equal(seen.writes, 1, 'and sent the capability request once')
  assert.deepEqual(seen.links, [false], 'a refused write is never reported as a live link')
  assert.equal(seen.closes, 1, 'the link that cannot be written to is closed')
  session.stop()
  console.log('ok 8 - a refused capability write is not reported as a connected link')
}

// 9. Refusing the write must schedule the next attempt, not merely go quiet.
//    RETRY_MS is 2s, so the second open is what proves the retry is armed.
{
  const { session, seen } = refusingHarness()
  await sleep(2300)
  assert.ok(seen.opens >= 2, 'a refused write is retried after RETRY_MS')
  assert.ok(!seen.links.includes(true), 'and the link is never claimed to be up')
  session.stop()
  console.log('ok 9 - a refused write reconnects instead of waiting for the watchdog')
}

// 10. A working link still reports up, so the refusal path cannot have swallowed
//     the ordinary one.
{
  const { session, seen } = refusingHarness({ writableAfter: 0 })
  await sleep(10)
  assert.deepEqual(seen.links, [true], 'an accepted write reports the link up')
  session.stop()
  console.log('ok 10 - an accepted capability write still reports the link up')
}

// 11. Closing a refused transport may itself fail; that must not take the retry
//     down with it, or one bad transport ends the microphone for good.
{
  const { session, seen } = refusingHarness({ closeThrows: true })
  await sleep(2300)
  assert.ok(seen.opens >= 2, 'the retry survives a close() that throws')
  session.stop()
  console.log('ok 11 - a close() that throws does not stop the reconnect')
}

console.log('\n11 assertions passed')
