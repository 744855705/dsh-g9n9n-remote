/**
 * Audio and control share one object; only length separates them.
 */
import assert from 'node:assert/strict'
import { classifyFrame, MAX_CONTROL_BYTES } from '../dist/host/devices/frame-classifier.js'

const bytes = (n, fill = 0x04) => Uint8Array.from({ length: n }, () => fill)

// The real capability reply, captured from the device.
assert.equal(
  classifyFrame(Uint8Array.from([0x0b, 0x01, 0x00, 0x02, 0x03, 0x00, 0xf7, 0x01, 0x00]), 247),
  'control',
)
console.log('ok 1 - the 9-byte capability reply is control')

assert.equal(classifyFrame(Uint8Array.from([0x04, 0x00, 0x02, 0x00]), 247), 'control')
assert.equal(classifyFrame(Uint8Array.from([0x00, 0x00]), 247), 'control')
console.log('ok 2 - audio-start and audio-stop are control')

// The defect this rule exists for: a payload that starts with 0x04 and is far
// longer than any control frame is audio, not a start command.
const audio = bytes(247)
assert.equal(audio[0], 0x04)
assert.equal(classifyFrame(audio, 247), 'audio')
console.log('ok 3 - a long frame starting with a control opcode is still audio')

assert.equal(classifyFrame(bytes(MAX_CONTROL_BYTES), 247), 'control')
assert.equal(classifyFrame(bytes(MAX_CONTROL_BYTES + 1), 247), 'audio')
console.log('ok 4 - the boundary sits at the longest control frame')

// Before the reply the size is unknown; a short frame is still control.
assert.equal(classifyFrame(Uint8Array.from([0x0b, 1, 0, 2, 3, 0, 247, 1, 0]), null), 'control')
assert.equal(classifyFrame(bytes(200), null), 'audio')
console.log('ok 5 - an unknown frame size still separates the two')

assert.equal(classifyFrame(bytes(0), 247), 'unknown')
console.log('ok 6 - an empty notification is ignored')

console.log('\n6 assertions passed')
