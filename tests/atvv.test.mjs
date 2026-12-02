/**
 * The ATVV wire format and the decoder that has to survive frame boundaries.
 */
import assert from 'node:assert/strict'
import {
  getCapabilitiesFrame,
  microphoneCloseFrame,
  microphoneOpenFrame,
  parseCapabilities,
  parseControl,
} from '../host/atvv.ts'
import { AdpcmDecoder, FrameAccumulator } from '../host/adpcm.ts'
import { decodeWav, encodeWav } from '../host/wav.ts'

// What this unit actually answered, captured from the device.
const REPLY = Uint8Array.from([0x0b, 0x01, 0x00, 0x02, 0x03, 0x00, 0xf7, 0x01, 0x00])

const caps = parseCapabilities(REPLY)
assert.deepEqual(caps, { version: 0x0100, codecs: 0x02, interaction: 0x03, frameSize: 247, selectedCodec: 0x02, sampleRate: 16_000 })
console.log('ok 1 - the device reply decodes to 16 kHz ADPCM with 247-byte frames')

assert.equal(parseCapabilities(Uint8Array.from([0x01, 0x02])), null)
assert.equal(parseCapabilities(Uint8Array.from([0x0b, 0x00, 0x01, 0x02, 0x03, 0x00, 0x00])), null,
  'a pre-1.0 peer uses a layout this plugin does not implement')
console.log('ok 2 - frames that are not 1.0 capabilities are refused')

assert.deepEqual(Array.from(getCapabilitiesFrame()), [0x0a, 0x01, 0x00, 0x00, 0x03, 0x03])
assert.deepEqual(Array.from(microphoneOpenFrame(0x0100)), [0x0c, 0x00])
assert.deepEqual(Array.from(microphoneCloseFrame(0x0100, 7)), [0x0d, 0x07])
console.log('ok 3 - commands carry the negotiated version')

assert.deepEqual(parseControl(Uint8Array.from([0x04, 0x03, 0x02, 0x05])), { kind: 'audio-start', sessionId: 5 })
assert.deepEqual(parseControl(Uint8Array.from([0x00, 0x00])), { kind: 'audio-stop' })
assert.equal(parseControl(Uint8Array.from([0x42])).kind, 'unknown')
console.log('ok 4 - control frames classify by opcode')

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

// Notifications do not line up with frames; the accumulator must not lose bytes.
const frames = new FrameAccumulator()
assert.equal(frames.append(Uint8Array.from([1, 2, 3]), 4).length, 0)
assert.equal(frames.pendingBytes, 3)
const done = frames.append(Uint8Array.from([4, 5, 6, 7, 8]), 4)
assert.deepEqual(done.map(f => Array.from(f)), [[1, 2, 3, 4], [5, 6, 7, 8]])
// Eight bytes make exactly two frames; a ninth must stay behind for the next one.
assert.equal(frames.pendingBytes, 0)
const tail = frames.append(Uint8Array.from([9]), 4)
assert.equal(tail.length, 0)
assert.equal(frames.pendingBytes, 1)
frames.reset()
assert.equal(frames.pendingBytes, 0)
console.log('ok 7 - partial frames survive until the next notification')

const samples = Int16Array.from([0, 1, -1, 32767, -32768])
const file = encodeWav(samples, 16_000)
const read = decodeWav(file)
assert.equal(read.sampleRate, 16_000)
assert.deepEqual(Array.from(read.samples), Array.from(samples))
assert.equal(String.fromCharCode(...file.subarray(0, 4)), 'RIFF')
console.log('ok 8 - the WAV header round-trips at the endpoints')

console.log('\n8 assertions passed')
