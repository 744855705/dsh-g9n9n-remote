/**
 * How the remote's voice key becomes one capture.
 *
 * The transport is stubbed so the rules can be tested without a device: they are
 * about which frame ends an episode and what counts as audio, not bytes. Every
 * fact about the firmware here was measured on a real remote — a press is
 * announced with an increasing session id, audio follows one frame at a time,
 * and the release's stop frame arrives about a second after the last audio frame
 * and carries no session id at all.
 *
 * The previous implementation ended an episode on 300 ms of silence, which cut
 * sentences in half and made the stop frame unreachable. These tests pin the
 * replacement: nothing but the stop frame, the next press, or the link ending may
 * end an episode, and a late stop frame may never end the press that is being
 * spoken now.
 */
import assert from 'node:assert/strict'
import { VoiceSession } from '../host/core/voice-session.ts'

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
 * Run a block with one timeout compressed.
 *
 * The debt window is two minutes by design, and a test that waited it out would
 * be useless. Only that exact delay is remapped, so every other timer — the
 * reconnect, the idle watchdog, the sleeps in this file — keeps its meaning.
 * @param delay - the timeout to compress.
 * @param to - how long it should take instead.
 * @param run - what to run while it is compressed.
 */
async function withCompressedTimeout(delay, to, run) {
  const real = globalThis.setTimeout
  globalThis.setTimeout = (fn, ms, ...rest) => real(fn, ms === delay ? to : ms, ...rest)
  try { return await run() } finally { globalThis.setTimeout = real }
}

// 1. Only the stop frame ends an episode. Audio arriving is not a clock, and
//    the absence of audio is not a decision: the old 300 ms timer ended this
//    press long before the release, which is the cut the user reported.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(CAPS)
  send(START(0x11))
  send(AUDIO)
  send(AUDIO)
  await sleep(1200)
  assert.deepEqual(seen.starts, [1], 'the press opens exactly one episode')
  assert.equal(seen.captures.length, 0, 'no amount of quiet ends it while the key is held')
  assert.equal(seen.empties.length, 0, 'and it is not written off as a tap either')
  send(STOP)
  assert.equal(seen.captures.length, 1, 'the stop frame ends it')
  assert.equal(seen.captures[0].reason, 'remote', 'and names the release as the cause')
  assert.equal(seen.captures[0].id, 1, 'the capture carries its press')
  assert.ok(seen.captures[0].seconds > 0, 'with audio in it')
  session.stop()
  ok('a hold becomes one capture, ended only by the stop frame')
}

// 2. A pause in the middle of a sentence is not a stop. The user stops to think
//    mid-dictation; the firmware keeps streaming through it, and this rules out
//    the other half of the old behaviour — a gap-based end.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(CAPS)
  send(START(0x11))
  for (let i = 0; i < 10; i += 1) send(AUDIO)
  await sleep(700)
  for (let i = 0; i < 10; i += 1) send(AUDIO)
  await sleep(700)
  assert.equal(seen.captures.length, 0, 'the pause does not end the sentence')
  send(STOP)
  assert.equal(seen.captures.length, 1, 'one press is still one capture')
  assert.ok(seen.captures[0].seconds > 0.3, 'and it holds the audio from both sides of the pause')
  session.stop()
  ok('a pause in the middle of a sentence does not split it')
}

// 3. The late stop frame. The firmware reports a release about a second after
//    the audio stops, so a user who presses again quickly is mid-sentence when
//    the previous press's stop arrives. It used to end that sentence; it must
//    now pay the debt of the press it actually belongs to.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(CAPS)
  send(START(0x11))
  for (let i = 0; i < 20; i += 1) send(AUDIO)
  // The first press is released, and the next one starts before its stop frame.
  send(START(0x12))
  for (let i = 0; i < 30; i += 1) send(AUDIO)
  assert.equal(seen.captures.length, 1, 'the first press is handed over when the next one begins')
  assert.equal(seen.captures[0].reason, 'superseded', 'because a press, not a release, ended it')
  assert.equal(seen.captures[1], undefined, 'and the second press is still open')
  // The previous release's stop frame lands in the middle of the new sentence.
  send(STOP)
  assert.equal(seen.captures.length, 1, 'the late stop frame ends nothing')
  // The second press is released, and its own stop frame ends it.
  send(STOP)
  assert.equal(seen.captures.length, 2, 'the second stop frame ends the second press')
  assert.equal(seen.captures[1].reason, 'remote', 'and names the release as the cause')
  assert.ok(seen.captures[1].seconds > seen.captures[0].seconds, 'both recordings are whole, not halves of one')
  session.stop()
  ok('a late stop frame cannot cut the press that is being spoken now')
}

// 4. A tap: press and release with no audio at all. The press still gets an
//    answer, and it names the press so a request that arrives late can match it.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(CAPS)
  send(START(0x11))
  send(STOP)
  assert.deepEqual(seen.starts, [1], 'the press still announces itself')
  assert.equal(seen.captures.length, 0, 'nothing is handed over')
  assert.deepEqual(seen.empties, [1], 'the page is told the press carried no audio')
  session.stop()
  ok('a tap produces an empty notice, never an empty recording')
}

// 5. The link going away is the only other ending, and what was received is
//    real: it is handed over rather than dropped with the connection.
{
  const { session, seen, send, endLink } = harness()
  await sleep(10)
  send(CAPS)
  send(START(0x11))
  for (let i = 0; i < 10; i += 1) send(AUDIO)
  endLink()
  await sleep(20)
  assert.equal(seen.captures.length, 1, 'the link ending hands over what arrived')
  assert.equal(seen.captures[0].reason, 'ended', 'and says the tail may be missing')
  assert.ok(seen.links.includes(false), 'and the link is reported down')
  session.stop()
  ok('a link that ends hands over the audio it was holding')
}

// 6. A stop frame that never arrives at all. Counting the presses whose frame is
//    owed is what stops a late frame cutting the next press, but a frame the link
//    really lost must not swallow the next real release for ever. Two minutes is
//    the write-off window; the firmware's own input window is one minute.
{
  await withCompressedTimeout(120_000, 40, async () => {
    const { session, seen, send } = harness()
    await sleep(10)
    send(CAPS)
    send(START(0x11))
    for (let i = 0; i < 10; i += 1) send(AUDIO)
    // The next press proves the first one is over; its stop frame never comes.
    send(START(0x12))
    for (let i = 0; i < 10; i += 1) send(AUDIO)
    assert.equal(seen.captures.length, 1, 'the press that lost its stop frame is still handed over')
    await sleep(80)
    send(STOP)
    assert.equal(seen.captures.length, 2, 'once the debt is written off, a real stop closes its press again')
    assert.equal(seen.captures[1].reason, 'remote', 'and is not treated as a repayment')
    session.stop()
  })
  ok('a lost stop frame is written off, so the next real one still closes a press')
}

// 7. The Bluetooth stack is known to deliver a notification twice, and a repeated
//    press announcement would otherwise end the sentence mid-word and start a
//    fragment. The firmware numbers its presses, so the repeat is recognisable.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(CAPS)
  send(START(0x11))
  send(AUDIO)
  send(START(0x11))
  send(AUDIO)
  send(STOP)
  assert.deepEqual(seen.starts, [1], 'a repeated announcement is not a second press')
  assert.equal(seen.captures.length, 1, 'and does not split the sentence')
  assert.ok(seen.captures[0].seconds > 0, 'the audio is all there')
  session.stop()
  ok('a repeated press announcement does not split the sentence')
}

// 8. Nothing is decodable before the capability reply, so audio that arrives
//    first must not become a capture of noise.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(AUDIO)
  send(AUDIO)
  await sleep(10)
  assert.equal(seen.captures.length, 0, 'audio without a negotiated frame size is dropped')
  session.stop()
  ok('audio before the capability reply is ignored')
}

// 9. The capability reply is sent once per connection and can be lost. With no
//    frame size every audio frame is dropped, so the page shows a microphone that
//    can never produce anything — the 'it flashed and went away' symptom. The
//    request has to be asked for again at the press.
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

// 10. The link state is reported both ways, which is what the page shows.
{
  const { session, seen } = harness()
  await sleep(10)
  assert.deepEqual(seen.links, [true], 'the link is reported up')
  session.stop()
  assert.equal(seen.links.at(-1), false, 'and reported down on stop')
  ok('the link state is reported both ways')
}

// 11. A link that ends must be replaced. The remote sleeps and takes the
//     microphone with it; a session that could not hear that kept believing it
//     was connected, and the microphone stayed dead until the host restarted.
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
  ok('a link that ends is replaced without restarting the host')
}

// 12. Stopping the session must not leave a retry armed: a plugin that unloaded
//     should not keep opening transports in the background.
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

// 13. A transport that refuses the capability request is not a live link. The
//     write used to be fire-and-forget and the link was announced up anyway: the
//     remote never got the request, the reply that carries the frame size never
//     came, and every audio frame was then dropped.
{
  const { session, seen } = harness({ writable: false })
  await sleep(10)
  assert.equal(seen.opens, 1, 'the attempt opened one transport')
  assert.equal(seen.writes, 1, 'and sent the capability request once')
  assert.deepEqual(seen.links, [false], 'a refused write is never reported as a live link')
  assert.equal(seen.closes, 1, 'the link that cannot be written to is closed')
  session.stop()
  ok('a refused capability write is not reported as a connected link')
}

// 14. Refusing the write must schedule the next attempt, not merely go quiet.
{
  const { session, seen } = harness({ writable: false })
  await sleep(2300)
  assert.ok(seen.opens >= 2, 'a refused write is retried after RETRY_MS')
  assert.ok(!seen.links.includes(true), 'and the link is never claimed to be up')
  session.stop()
  ok('a refused write reconnects instead of waiting for the watchdog')
}

// 15. A working link still reports up, so the refusal path cannot have swallowed
//     the ordinary one.
{
  const { session, seen } = harness()
  await sleep(10)
  assert.deepEqual(seen.links, [true], 'an accepted write reports the link up')
  session.stop()
  ok('an accepted capability write still reports the link up')
}

// 16. Closing a refused transport may itself fail; that must not take the retry
//     down with it, or one bad transport ends the microphone for good.
{
  const { session, seen } = harness({ writable: false, closeThrows: true })
  await sleep(2300)
  assert.ok(seen.opens >= 2, 'the retry survives a close() that throws')
  session.stop()
  ok('a close() that throws does not stop the reconnect')
}

// 17. Audio that arrives before its own announcement: the firmware always
//     announces first, but if a frame ever arrives early the episode it opens
//     must be adopted by the announcement rather than split off. The first word
//     of an utterance is exactly what that fallback exists to keep.
{
  const { session, seen, send } = harness()
  await sleep(10)
  send(CAPS)
  send(AUDIO)
  send(AUDIO)
  send(START(0x11))
  send(AUDIO)
  send(AUDIO)
  send(STOP)
  assert.deepEqual(seen.starts, [1], 'the announcement adopts the episode the audio opened')
  assert.equal(seen.captures.length, 1, 'one capture, not a fragment and a sentence')
  assert.ok(seen.captures[0].seconds > 0.05, 'and the early audio is in it')
  session.stop()
  ok('audio that arrived before its announcement is adopted, not split off')
}

console.log(`\n${passed} assertions passed`)
