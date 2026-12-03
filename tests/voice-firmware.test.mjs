/**
 * The firmware profile: measured values, and a reader that never makes things
 * worse than the reference.
 *
 * A bad override must not silence the microphone, so every unusable field falls
 * back and is reported rather than thrown. These tests pin both halves: the
 * reference numbers, and the fallback direction.
 */
import assert from 'node:assert/strict'
import {
  REFERENCE_FIRMWARE,
  readFirmwareProfile,
  resolveFirmwareProfile,
} from '../dist/host/core/voice-firmware.js'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// 1. The reference profile is the measured firmware (docs/voice-firmware-test.md).
assert.equal(REFERENCE_FIRMWARE.control.startOpcode, 0x04)
assert.equal(REFERENCE_FIRMWARE.control.stopOpcode, 0x00)
assert.equal(REFERENCE_FIRMWARE.control.startEpisodeOffset, 3, 'the start frame names its press at byte 3')
assert.equal(REFERENCE_FIRMWARE.control.stopEpisodeOffset, null, 'the stop frame names nothing')
assert.equal(REFERENCE_FIRMWARE.frameIntervalMs, 16)
assert.equal(REFERENCE_FIRMWARE.stopDelayMs, 1_000)
assert.equal(REFERENCE_FIRMWARE.maxStreamMs, 60_000, 'about sixty seconds of audio, measured')
assert.equal(REFERENCE_FIRMWARE.queuesPressBehindStop, true)
ok('the reference profile carries the measured firmware')

// 2. Nothing configured is the reference, and nothing to report.
const none = resolveFirmwareProfile(undefined)
assert.deepEqual(none.profile, REFERENCE_FIRMWARE)
assert.deepEqual(none.problems, [])
const blank = resolveFirmwareProfile('   ')
assert.deepEqual(blank.profile, REFERENCE_FIRMWARE)
ok('an unset override means the reference firmware')

// 3. A valid override merges over the reference: only what changed is restated.
const over = resolveFirmwareProfile('{"id":"batch-b","control":{"stopEpisodeOffset":1},"maxStreamMs":null}')
assert.equal(over.profile.id, 'batch-b')
assert.equal(over.profile.control.stopEpisodeOffset, 1, 'the stop frame now names its press')
assert.equal(over.profile.control.startEpisodeOffset, 3, 'the untouched fields keep the reference value')
assert.equal(over.profile.maxStreamMs, null, 'a firmware with no measured ceiling says so')
assert.deepEqual(over.problems, [])
ok('a partial override merges over the reference')

// 4. An unusable field falls back and is named, and the rest still applies.
const bad = readFirmwareProfile({
  id: 'typo',
  frameIntervalMs: 0,
  stopDelayMs: 'soon',
  control: { stopEpisodeOffset: 99 },
})
assert.equal(bad.profile.frameIntervalMs, REFERENCE_FIRMWARE.frameIntervalMs, 'a bad interval falls back')
assert.equal(bad.profile.stopDelayMs, REFERENCE_FIRMWARE.stopDelayMs, 'a bad delay falls back')
assert.equal(bad.profile.control.stopEpisodeOffset, null, 'a bad offset falls back')
assert.equal(bad.profile.id, 'typo', 'the name is still taken')
assert.equal(bad.problems.length, 3, 'every unusable field is reported')
ok('a bad field falls back to the reference and is reported')

// 5. Malformed JSON is the reference, not an exception.
const broken = resolveFirmwareProfile('{nope')
assert.deepEqual(broken.profile, REFERENCE_FIRMWARE)
assert.equal(broken.problems.length, 1)
ok('malformed JSON falls back to the reference')

// 6. A value that is not an object cannot be a profile.
const scalar = readFirmwareProfile(42)
assert.deepEqual(scalar.profile, REFERENCE_FIRMWARE)
assert.equal(scalar.problems.length, 1)
ok('a value that is not an object is refused')

// 7. Fields this version does not know are ignored, so a newer profile still loads.
const future = readFirmwareProfile({ id: 'future', somethingNew: true })
assert.equal(future.profile.id, 'future')
assert.deepEqual(future.problems, [])
ok('an unknown field is ignored rather than rejected')

console.log(`\n${passed} assertions passed`)
