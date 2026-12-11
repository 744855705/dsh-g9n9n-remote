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
  MEASURED_PROFILES,
  REFERENCE_FIRMWARE,
  profileForFirmware,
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
assert.equal(
  REFERENCE_FIRMWARE.control.startEpisodeOffset,
  3,
  'the start frame names its press at byte 3',
)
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
const over = resolveFirmwareProfile(
  '{"id":"batch-b","control":{"stopEpisodeOffset":1},"maxStreamMs":null}',
)
assert.equal(over.profile.id, 'batch-b')
assert.equal(over.profile.control.stopEpisodeOffset, 1, 'the stop frame now names its press')
assert.equal(
  over.profile.control.startEpisodeOffset,
  3,
  'the untouched fields keep the reference value',
)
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
assert.equal(
  bad.profile.frameIntervalMs,
  REFERENCE_FIRMWARE.frameIntervalMs,
  'a bad interval falls back',
)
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

// 8. Each measured batch is data, and the numbers are the ones in its capture
//    document — a profile is a measurement, so a wrong number here lies.
const batch262 = MEASURED_PROFILES['26.2']
assert.ok(batch262 !== undefined, 'the 26.2/A0 batch is listed')
assert.equal(batch262.id, 'g9n9n-26.2')
assert.equal(batch262.frameIntervalMs, 20, '160-byte frames every 20 ms')
assert.equal(batch262.stopDelayMs, 14, 'release to stop frame, measured 13-14 ms')
assert.equal(batch262.maxStreamMs, 60_000, 'its own ceiling at 60.0 s')
assert.equal(batch262.keepAliveMs, 10_000, 'and it has to be re-armed every ten seconds')
assert.equal(batch262.control.startEpisodeOffset, 3)
assert.equal(batch262.control.stopEpisodeOffset, null, 'the stop frame carries no press number')

const batch265 = MEASURED_PROFILES['26.5']
assert.ok(batch265 !== undefined, 'the 26.5 batch is listed')
assert.equal(batch265.id, 'g9n9n-26.5')
assert.equal(batch265.frameIntervalMs, 30, '240-byte frames every 30 ms')
assert.equal(batch265.stopDelayMs, 24, 'release to stop frame, measured 0-24 ms')
assert.equal(batch265.maxStreamMs, null, 'no ceiling was observed on this batch')
ok('the measured batches carry their capture numbers')

// 9. Choosing is by the firmware the remote reports, and an unmeasured batch
//    keeps the behaviour this plugin always had.
assert.equal(profileForFirmware('26.2'), batch262)
assert.equal(profileForFirmware(' 26.2 '), batch262, 'a padded value is the same firmware')
assert.equal(profileForFirmware('26.5'), batch265)
assert.equal(
  profileForFirmware('99.9'),
  REFERENCE_FIRMWARE,
  'an unmeasured firmware is not guessed at',
)
assert.equal(profileForFirmware(null), REFERENCE_FIRMWARE)
assert.equal(profileForFirmware(undefined), REFERENCE_FIRMWARE)
assert.equal(
  profileForFirmware(''),
  REFERENCE_FIRMWARE,
  'a platform that cannot say leaves the reference in place',
)
ok('the firmware a remote reports decides the profile')

// 10. The override can still say how often to re-arm, including never.
const rearm = readFirmwareProfile({ keepAliveMs: 30 })
assert.equal(rearm.profile.keepAliveMs, 30)
assert.deepEqual(rearm.problems, [])
assert.equal(
  readFirmwareProfile({ keepAliveMs: 0 }).profile.keepAliveMs,
  0,
  'zero disables it, and is valid',
)
assert.equal(
  readFirmwareProfile({ keepAliveMs: -1 }).profile.keepAliveMs,
  REFERENCE_FIRMWARE.keepAliveMs,
  'a negative interval falls back',
)
assert.equal(readFirmwareProfile({ keepAliveMs: -1 }).problems.length, 1)
ok('the override can set the keepalive interval')

console.log(`\n${passed} assertions passed`)
