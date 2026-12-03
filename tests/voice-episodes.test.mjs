/**
 * The episode state machine, on its own.
 *
 * No transport, no timers, no waiting: these tests feed frames and read what
 * came out. They are the contract the voice pipeline is frozen on — the seven
 * rules in docs/voice-pipeline.md — and they include the firmware variants the
 * reference remote does not have (a stop frame that names its press, a link that
 * dies mid-sentence, a lost stop frame).
 */
import assert from 'node:assert/strict'
import { VoiceEpisodes, OWED_CLEANUP_MS } from '../dist/host/core/voice-episodes.js'
import { REFERENCE_FIRMWARE } from '../dist/host/core/voice-firmware.js'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/** 128 silent bytes: the size this firmware sends, and a valid ADPCM payload. */
const AUDIO = new Uint8Array(128)

/**
 * A tracker with a fake clock and a recording sink.
 * @param profile - the firmware to run.
 * @param options - `capabilities: false` leaves the audio format unknown.
 */
function harness(profile = REFERENCE_FIRMWARE, { capabilities = true } = {}) {
  const seen = { starts: [], captures: [], empties: [], deadlines: [] }
  let clock = 1_000_000
  const episodes = new VoiceEpisodes(profile, {
    onStart: id => { seen.starts.push(id) },
    onCapture: capture => { seen.captures.push(capture) },
    onEmpty: id => { seen.empties.push(id) },
    onDebtDeadline: at => { seen.deadlines.push(at) },
  }, () => clock)
  if (capabilities) episodes.setCapabilities(247, 16_000)
  return {
    episodes,
    seen,
    press: (session = 0x11) => episodes.accept({ kind: 'audio-start', sessionId: session }),
    release: (session = null) => episodes.accept({ kind: 'audio-stop', sessionId: session }),
    feed: (count = 1) => { for (let i = 0; i < count; i += 1) episodes.audio(AUDIO) },
    advance: ms => { clock += ms },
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

// 2. No amount of quiet ends an episode. The clock moves; nothing else does.
{
  const h = harness()
  h.press()
  h.feed(3)
  h.advance(5_000)
  assert.equal(h.seen.captures.length, 0, 'five seconds of nothing is not a stop')
  h.feed(3)
  h.advance(5_000)
  assert.equal(h.episodes.open, true, 'the episode is still open')
  h.release()
  assert.equal(h.seen.captures.length, 1, 'and it keeps everything that arrived')
  assert.ok(Math.abs(h.seen.captures[0].seconds - 0.096) < 0.001, 'six packets, not two halves')
  ok('silence neither ends nor splits an episode')
}

// 3. The late stop frame: a press during the previous press's stop delay.
{
  const h = harness()
  h.press(0x11)
  h.feed(2)
  h.press(0x12)
  assert.equal(h.seen.captures.length, 1, 'the new press hands over the old episode')
  assert.equal(h.seen.captures[0].reason, 'superseded', 'and says why it ended')
  assert.deepEqual(h.seen.starts, [1, 2])
  assert.equal(h.episodes.owedStopFrames, 1, 'one stop frame is now owed')
  assert.equal(h.seen.deadlines.at(-1), 1_000_000 + OWED_CLEANUP_MS, 'and its deadline is known')
  h.release()
  assert.equal(h.seen.captures.length, 1, 'the late stop frame ends nothing')
  assert.equal(h.episodes.owedStopFrames, 0, 'it pays the debt instead')
  h.feed(2)
  h.release()
  assert.equal(h.seen.captures.length, 2, 'the second press ends on its own stop frame')
  assert.equal(h.seen.captures[1].reason, 'remote')
  ok('a late stop frame pays its debt instead of cutting the next press')
}

// 4. A stop frame the link really lost must not swallow the next release for ever.
{
  const h = harness()
  h.press(0x11)
  h.feed(1)
  h.press(0x12)
  assert.equal(h.episodes.owedStopFrames, 1)
  h.advance(OWED_CLEANUP_MS + 1)
  h.episodes.expireDebt()
  assert.equal(h.episodes.owedStopFrames, 0, 'the debt was written off')
  assert.equal(h.seen.deadlines.at(-1), null, 'and the deadline cancelled')
  h.feed(1)
  h.release()
  assert.equal(h.seen.captures.length, 2, 'the next real stop closes its own press')
  assert.equal(h.seen.captures[1].reason, 'remote')
  ok('a lost stop frame is written off, so the next real one still closes a press')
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

// 9. A firmware whose stop frame names its press: correlation is exact, no debt.
{
  const numbered = {
    ...REFERENCE_FIRMWARE,
    id: 'numbered-stop',
    control: { ...REFERENCE_FIRMWARE.control, stopEpisodeOffset: 1 },
  }
  const h = harness(numbered)
  h.press(0x11)
  h.feed(1)
  h.release(0x12)
  assert.equal(h.episodes.open, true, 'a stop for another press is not this one\'s')
  h.release(0x11)
  assert.equal(h.seen.captures.length, 1, 'the matching stop ends it')
  assert.equal(h.seen.captures[0].reason, 'remote')
  assert.deepEqual(h.seen.deadlines, [], 'no debt is ever owed when frames carry numbers')
  h.press(0x21)
  h.feed(1)
  h.press(0x22)
  assert.equal(h.seen.captures.length, 2, 'a new press still ends the open one')
  assert.equal(h.seen.captures[1].reason, 'superseded')
  assert.equal(h.episodes.owedStopFrames, 0, 'and owes nothing')
  ok('a numbered stop frame is matched exactly, with no debt')
}

// 10. Without the capability reply nothing decodes, and the press is reported empty.
{
  const h = harness(REFERENCE_FIRMWARE, { capabilities: false })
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
  assert.equal(h.episodes.owedStopFrames, 0)
  assert.equal(h.seen.deadlines.at(-1), null, 'and the deadline is cancelled')
  ok('reset forgets the episode and the debt without reporting either')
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
