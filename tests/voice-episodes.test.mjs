/**
 * The episode state machine, on its own.
 *
 * No transport, no timers, no waiting: these tests feed frames and read what
 * came out. They are the contract the voice pipeline is frozen on — the seven
 * rules in docs/voice-pipeline.md — and they include the firmware variants the
 * reference remote does not have (a stop frame that names its press, a link that
 * dies mid-sentence, a stop frame that never arrives at all).
 */
import assert from 'node:assert/strict'
import { VoiceEpisodes } from '../dist/host/core/voice-episodes.js'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/** 128 silent bytes: the size this firmware sends, and a valid ADPCM payload. */
const AUDIO = new Uint8Array(128)

/**
 * A tracker with a recording sink.
 * @param options - `capabilities: false` leaves the audio format unknown.
 */
function harness({ capabilities = true } = {}) {
  const seen = { starts: [], captures: [], empties: [] }
  const episodes = new VoiceEpisodes({
    onStart: id => {
      seen.starts.push(id)
    },
    onCapture: capture => {
      seen.captures.push(capture)
    },
    onEmpty: id => {
      seen.empties.push(id)
    },
  })
  if (capabilities) episodes.setCapabilities(247, 16_000)
  return {
    episodes,
    seen,
    press: (session = 0x11) => episodes.accept({ kind: 'audio-start', sessionId: session }),
    release: (session = null) => episodes.accept({ kind: 'audio-stop', sessionId: session }),
    feed: (count = 1) => {
      for (let i = 0; i < count; i += 1) episodes.audio(AUDIO)
    },
  }
}

// 1. One press, one capture, ended by its stop frame.
{
  const h = harness()
  h.press()
  h.feed(3)
  h.release()
  assert.deepEqual(h.seen.starts, [1])
  assert.equal(h.seen.captures.length, 1)
  assert.equal(h.seen.captures[0].id, 1, 'the capture carries its press number')
  assert.equal(h.seen.captures[0].reason, 'remote', 'the stop frame is the cause')
  assert.ok(Math.abs(h.seen.captures[0].seconds - 0.048) < 0.001, 'three 16 ms packets')
  assert.equal(h.episodes.open, false)
  ok('a press becomes one capture, ended by its stop frame')
}

// 2. No amount of quiet ends an episode: nothing is ended by the absence of data.
{
  const h = harness()
  h.press()
  h.feed(3)
  assert.equal(h.seen.captures.length, 0, 'five seconds of nothing is not a stop')
  h.feed(3)
  assert.equal(h.episodes.open, true, 'the episode is still open')
  h.release()
  assert.equal(h.seen.captures.length, 1, 'and it keeps everything that arrived')
  assert.ok(Math.abs(h.seen.captures[0].seconds - 0.096) < 0.001, 'six packets, not two halves')
  ok('silence neither ends nor splits an episode')
}

// 3. A stop always closes the press that is open. When a press starts before the
//    previous press's stop arrives, that late stop lands on the new press, which
//    is handed over empty — the cost of not counting frames, and the firmware in
//    use sends its stop before the next start (measured 15 ms apart), so this
//    ordering only happens when a frame was lost.
{
  const h = harness()
  h.press(0x11)
  h.feed(2)
  h.press(0x12)
  assert.equal(h.seen.captures.length, 1, 'the new press hands over the old episode')
  assert.equal(h.seen.captures[0].reason, 'superseded', 'and says why it ended')
  assert.deepEqual(h.seen.starts, [1, 2])
  h.release()
  assert.equal(h.episodes.open, false, 'the stop closes the press that is open')
  assert.deepEqual(h.seen.empties, [2], 'which carried no audio, so it is reported empty')
  assert.equal(h.seen.captures.length, 1)
  h.feed(2)
  h.release()
  assert.equal(h.seen.captures.length, 2, 'and the press after it works normally')
  ok('a stop closes whichever press is open')
}

// 4. The regression: a press whose stop frame never arrives. This firmware emits
//    phantom presses, and counting the missing frame made the NEXT press's stop
//    pay for it — so that sentence never ended, and neither did the ones after.
{
  const h = harness()
  h.press(0x11)
  h.feed(2)
  h.press(0x12) // the phantom: no audio, and its stop never comes
  assert.equal(h.seen.captures.length, 1, 'the first press is handed over as it was')
  h.press(0x13) // the user speaks again
  assert.deepEqual(h.seen.empties, [2], 'the phantom is handed over as empty')
  h.feed(2)
  h.release()
  assert.equal(h.seen.captures.length, 2, 'the next real stop closes its own press')
  assert.equal(h.seen.captures[1].reason, 'remote')
  assert.equal(h.seen.captures[1].id, 3)
  ok('a press whose stop never arrives does not swallow the next stop')
}

// 5. The link ending is the only other ending, and what arrived is real.
{
  const h = harness()
  h.press()
  h.feed(2)
  h.episodes.linkEnded()
  assert.equal(h.seen.captures.length, 1)
  assert.equal(h.seen.captures[0].reason, 'ended', 'the tail may be missing, and it says so')
  assert.equal(h.episodes.open, false)
  ok('a link that ends hands over the audio it was holding')
}

// 6. A tap: the press carries no audio at all.
{
  const h = harness()
  h.press()
  h.release()
  assert.deepEqual(h.seen.starts, [1])
  assert.equal(h.seen.captures.length, 0)
  assert.deepEqual(h.seen.empties, [1], 'the page is told, and told which press')
  ok('a tap is reported as empty, never as an empty recording')
}

// 7. A duplicated announcement is not a second press. Bluetooth can deliver one twice.
{
  const h = harness()
  h.press(0x11)
  h.feed(1)
  h.press(0x11)
  assert.deepEqual(h.seen.starts, [1], 'the repeat is ignored')
  h.feed(1)
  h.release()
  assert.equal(h.seen.captures.length, 1)
  assert.ok(Math.abs(h.seen.captures[0].seconds - 0.032) < 0.001, 'and the sentence is whole')
  ok('a repeated announcement does not split the sentence')
}

// 8. Audio that arrives before its announcement is adopted, not split off.
{
  const h = harness()
  h.feed(1)
  assert.deepEqual(h.seen.starts, [1], 'the audio opens the episode by itself')
  h.press(0x11)
  assert.deepEqual(h.seen.starts, [1], 'the announcement adopts it')
  h.feed(1)
  h.release()
  assert.equal(h.seen.captures.length, 1)
  assert.ok(Math.abs(h.seen.captures[0].seconds - 0.032) < 0.001, 'the first word is kept')
  ok('audio that arrives before its announcement is adopted, not split off')
}

// 9. A firmware whose stop frame names its press: correlation is exact.
{
  const h = harness()
  h.press(0x11)
  h.feed(1)
  h.release(0x12)
  assert.equal(h.episodes.open, true, "a stop for another press is not this one's")
  h.release(0x11)
  assert.equal(h.seen.captures.length, 1, 'the matching stop ends it')
  assert.equal(h.seen.captures[0].reason, 'remote')
  h.press(0x21)
  h.feed(1)
  h.press(0x22)
  assert.equal(h.seen.captures.length, 2, 'a new press still ends the open one')
  assert.equal(h.seen.captures[1].reason, 'superseded')
  ok('a numbered stop frame is matched exactly')
}

// 10. Without the capability reply nothing decodes, and the press is reported empty.
{
  const h = harness({ capabilities: false })
  h.press()
  h.feed(4)
  h.release()
  assert.equal(h.seen.captures.length, 0, 'no frame size means no decodable audio')
  assert.deepEqual(h.seen.empties, [1])
  ok('a press before the capability reply is reported empty rather than guessed at')
}

// 11. Resetting forgets everything without reporting it.
{
  const h = harness()
  h.press()
  h.feed(2)
  h.episodes.reset()
  assert.equal(h.episodes.open, false)
  assert.equal(h.seen.captures.length, 0, 'teardown is not an utterance')
  ok('reset forgets the open episode without reporting it')
}

// 12. A link that ends with nothing open says nothing.
{
  const h = harness()
  h.episodes.linkEnded()
  assert.equal(h.seen.captures.length, 0)
  assert.deepEqual(h.seen.empties, [])
  ok('a link ending mid-nothing is a no-op')
}

console.log(`\n${passed} assertions passed`)
