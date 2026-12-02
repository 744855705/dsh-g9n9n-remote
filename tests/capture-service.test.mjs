/**
 * The armed microphone: one at a time, and it always answers.
 *
 * The transport is stubbed so the rules can be tested without a device: they
 * are about concurrency and about what a silent session reports, not about
 * bytes.
 */
import assert from 'node:assert/strict'
import { CaptureService } from '../host/capture-service.ts'
import { normalizeAddress } from '../host/device.ts'

const CAPABILITIES = Uint8Array.from([0x0b, 0x01, 0x00, 0x02, 0x03, 0x00, 0x04, 0x00, 0x00])

/**
 * A transport that answers the handshake and then does what it is told.
 * @param script - frames to send after the capability reply.
 */
function stubFactory(script = []) {
  const writes = []
  const factory = async (handlers) => {
    setTimeout(() => {
      handlers.onFrame(CAPABILITIES)
      for (const frame of script) handlers.onFrame(frame)
    }, 0)
    return {
      write(data) { writes.push(Array.from(data)); return true },
      close() {},
    }
  }
  return { factory, writes }
}

// audio-start then audio-stop: a complete empty utterance.
const stop = stubFactory([Uint8Array.from([0x04, 0x00, 0x02, 0x00]), Uint8Array.from([0x00, 0x00])])
const service = new CaptureService(stop.factory)
const empty = await service.capture()
assert.equal(empty.ok, false)
assert.equal(empty.reason, 'timeout', 'a session with no samples is not a recording')
console.log('ok 1 - an utterance with no audio reports timeout, not an empty file')

// The handshake must open the microphone: mic-open is 0c 00.
assert.deepEqual(stop.writes[0], [0x0a, 0x01, 0x00, 0x00, 0x03, 0x03], 'capabilities first')
assert.deepEqual(stop.writes[1], [0x0c, 0x00], 'then the microphone opens')
console.log('ok 2 - the session opens the microphone after the capability reply')

// One at a time: the second caller is refused, not queued.
const slow = stubFactory([])
const busy = new CaptureService(slow.factory)
const first = busy.capture()
const second = await busy.capture()
assert.equal(second.ok, false)
assert.equal(second.reason, 'busy')
assert.equal(busy.armed, true)
console.log('ok 3 - a second capture while one is armed is refused')

// A transport that cannot open reports why instead of throwing.
const broken = new CaptureService(async () => { throw new Error('no adapter') })
const failed = await broken.capture()
assert.equal(failed.ok, false)
assert.equal(failed.reason, 'unavailable')
console.log('ok 4 - a transport that will not open is reported, not thrown')

assert.equal(normalizeAddress('30:a1:81:e1:4d:4e'), '30:A1:81:E1:4D:4E')
assert.equal(normalizeAddress('30A181E14D4E'), '30:A1:81:E1:4D:4E')
assert.equal(normalizeAddress('nonsense'), null)
assert.equal(normalizeAddress(null), null)
console.log('ok 5 - an address is normalised or refused')

console.log('\n5 assertions passed')
