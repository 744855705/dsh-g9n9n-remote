/**
 * The ATVV wire format and the decoder that has to survive frame boundaries.
 */
import assert from 'node:assert/strict'
import {
  getCapabilitiesFrame,
  microphoneCloseFrame,
  microphoneExtendFrame,
  microphoneOpenFrame,
  parseCapabilities,
  parseControl,
  REFERENCE_CONTROL_LAYOUT,
} from '../dist/host/devices/atvv.js'
import { AdpcmDecoder, FrameAccumulator } from '../dist/host/devices/adpcm.js'
import { decodeWav, encodeWav } from '../dist/host/devices/wav.js'

// What this unit actually answered, captured from the device.
const REPLY = Uint8Array.from([0x0b, 0x01, 0x00, 0x02, 0x03, 0x00, 0xf7, 0x01, 0x00])

const caps = parseCapabilities(REPLY)
assert.deepEqual(caps, {
  version: 0x0100,
  codecs: 0x02,
  interaction: 0x03,
  frameSize: 247,
  selectedCodec: 0x02,
  sampleRate: 16_000,
})
console.log('ok 1 - the device reply decodes to 16 kHz ADPCM with 247-byte frames')

assert.equal(parseCapabilities(Uint8Array.from([0x01, 0x02])), null)
assert.equal(
  parseCapabilities(Uint8Array.from([0x0b, 0x00, 0x01, 0x02, 0x03, 0x00, 0x00])),
  null,
  'a pre-1.0 peer uses a layout this plugin does not implement',
)
console.log('ok 2 - frames that are not 1.0 capabilities are refused')

assert.deepEqual(Array.from(getCapabilitiesFrame()), [0x0a, 0x01, 0x00, 0x00, 0x03, 0x03])
assert.deepEqual(Array.from(microphoneOpenFrame(0x0100)), [0x0c, 0x00])
assert.deepEqual(Array.from(microphoneCloseFrame(0x0100, 7)), [0x0d, 0x07])
assert.deepEqual(Array.from(microphoneExtendFrame(0x0100, 7)), [0x0e, 0x07])
assert.equal(microphoneExtendFrame(0x0001, 7), null, 'a pre-1.0 peer has no extend command')
console.log('ok 3 - commands carry the negotiated version')

assert.deepEqual(parseControl(Uint8Array.from([0x04, 0x03, 0x02, 0x05])), {
  kind: 'audio-start',
  sessionId: 5,
})
assert.deepEqual(parseControl(Uint8Array.from([0x00, 0x00])), {
  kind: 'audio-stop',
  sessionId: null,
})
assert.equal(parseControl(Uint8Array.from([0x42])).kind, 'unknown')
console.log('ok 4 - control frames classify by opcode')

// The layout is data: a firmware that numbers its stop frames is described by
// offsets, not by a branch in the parser.
const numbered = { ...REFERENCE_CONTROL_LAYOUT, stopEpisodeOffset: 1 }
assert.deepEqual(parseControl(Uint8Array.from([0x00, 0x07]), numbered), {
  kind: 'audio-stop',
  sessionId: 7,
})
assert.deepEqual(
  parseControl(Uint8Array.from([0x00]), numbered),
  { kind: 'audio-stop', sessionId: null },
  'a frame too short for its offset carries no number rather than inventing one',
)
assert.deepEqual(
  parseControl(Uint8Array.from([0x04, 0x03, 0x02, 0x05]), {
    ...REFERENCE_CONTROL_LAYOUT,
    startEpisodeOffset: null,
  }),
  { kind: 'audio-start', sessionId: null },
  'a layout without an offset reports no number',
)
console.log('ok 4b - the frame layout is data, and a short frame has no number')

// Decoder state must cross frames: decoding the same nibble twice in one call
// and in two must produce the same samples.
const one = new AdpcmDecoder()
const whole = one.decode(Uint8Array.from([0x12, 0x34]))
const twoA = new AdpcmDecoder()
const first = twoA.decode(Uint8Array.from([0x12]))
const second = twoA.decode(Uint8Array.from([0x34]))
assert.deepEqual(Array.from(whole), [...Array.from(first), ...Array.from(second)])
console.log('ok 5 - the decoder carries its state across frames')

// A reset must actually reset: the same bytes decode identically again.
twoA.reset()
assert.deepEqual(Array.from(twoA.decode(Uint8Array.from([0x12, 0x34]))), Array.from(whole))
console.log('ok 6 - a sync frame reset puts the decoder back to a known state')

// The announced frame size is not the notification size: this remote announces
// 247 and sends 128. Chunks must follow what arrived, never the announcement.
const frames = new FrameAccumulator()
const handed = frames.append(Uint8Array.from([1, 2, 3, 4]), 247)
assert.deepEqual(
  handed.map(f => Array.from(f)),
  [[1, 2, 3, 4]],
)
assert.equal(frames.pendingBytes, 0, 'a whole notification is handed over at once')
console.log('ok 7 - a notification is decoded without waiting for the announced size')

// A sample pair must never be split: an odd byte stays behind.
const odd = new FrameAccumulator()
assert.equal(odd.append(Uint8Array.from([1]), 247).length, 0)
assert.equal(odd.pendingBytes, 1)
const joined = odd.append(Uint8Array.from([2, 3]), 247)
assert.deepEqual(
  joined.map(f => Array.from(f)),
  [[1, 2]],
  'only the complete pair is handed over',
)
assert.equal(odd.pendingBytes, 1, 'the odd byte keeps waiting')
console.log('ok 8 - an odd byte waits for its pair, and the rest still flows')

frames.reset()
assert.equal(frames.pendingBytes, 0)
console.log('ok 9 - reset drops what was pending')

const samples = Int16Array.from([0, 1, -1, 32767, -32768])
const file = encodeWav(samples, 16_000)
const read = decodeWav(file)
assert.equal(read.sampleRate, 16_000)
assert.deepEqual(Array.from(read.samples), Array.from(samples))
assert.equal(String.fromCharCode(...file.subarray(0, 4)), 'RIFF')
console.log('ok 8 - the WAV header round-trips at the endpoints')

console.log('\n9 assertions passed')
