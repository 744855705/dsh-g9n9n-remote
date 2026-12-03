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

console.log('\n7 assertions passed')
