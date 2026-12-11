/**
 * The media-key switch, and the profile it is offered on.
 *
 * The switch is not a per-remote setting: disabling the agent stops every media
 * key of the session. So what these checks pin is the gate — a machine whose
 * device and system release were never measured must be offered nothing — plus
 * the two facts the host relies on: how the state is read, and which command
 * moves it the other way.
 */
import assert from 'node:assert/strict'

const keys = await import('../dist/host/platform/darwin/media-keys.js')
const { loadBackend } = await import('../dist/host/platform/index.js')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// 1. The gate is a pair, not a firmware number. The same revision ships on more
//    than one batch, and a batch macOS drops never reaches the media-key agent
//    at all — so firmware alone would offer the switch on a machine where the
//    problem does not exist.
assert.equal(
  keys.measured({ firmware: '26.5', macOS: '15.8.3' }),
  true,
  'the measured pair is offered',
)
assert.equal(keys.measured({ firmware: '26.7', macOS: '15.8.3' }), false, 'another firmware is not')
assert.equal(keys.measured({ firmware: '26.5', macOS: '14.7' }), false, 'nor another macOS release')
assert.equal(
  keys.measured({ firmware: null, macOS: '15.8.3' }),
  false,
  'nor a machine with no remote',
)
ok('the switch belongs to one device and system pair')

// 2. The state is read from launchd's override list, by identifier. A substring
//    of the word "disabled" elsewhere in the output must not be mistaken for it.
assert.equal(keys.rcdDisabled('\t\t"com.apple.rcd" => disabled'), true, 'the agent is disabled')
assert.equal(keys.rcdDisabled('\t\t"com.apple.rcd" => enabled'), false, 'the agent is enabled')
assert.equal(
  keys.rcdDisabled('\t\t"com.apple.rcdwatcher" => disabled'),
  false,
  'another job is not this agent',
)
ok('the override list is read by identifier')

// 3. The firmware comes from the connected unit of this model, not from any
//    device the system happens to list (a headset reports firmware too).
const report = {
  SPBluetoothDataType: [
    {
      device_connected: [
        {
          'Chromecast Remote': {
            device_address: '70:4F:08:22:05:30',
            device_vendorID: '0x18d1',
            device_productID: '0x9450',
            device_firmwareVersion: '26.5',
          },
          'Some Headset': {
            device_address: '00:00:00:00:00:01',
            device_vendorID: '0x0000',
            device_productID: '0x0000',
            device_firmwareVersion: 'v9',
          },
        },
      ],
    },
  ],
}
assert.equal(keys.firmwareFrom(report), '26.5', 'the remote firmware is picked out of the list')
assert.equal(
  keys.firmwareFrom({ SPBluetoothDataType: [] }),
  null,
  'no controller means no firmware',
)
assert.equal(keys.firmwareFrom({}), null, 'a report without the section means no firmware')
ok('the firmware is taken from the connected unit of this model')

// 4. The answer is one direction or nothing: an unmeasured machine must get null,
//    which the host route turns into a 404 and the page into no block at all.
const answer = await keys.describe()
assert.ok(
  answer === null || answer.state === 'on' || answer.state === 'off',
  'the switch answers with a state or nothing',
)
if (answer !== null) {
  assert.ok(answer.command.includes('launchctl'), 'the action is a command the user runs')
  if (answer.state === 'on') {
    assert.ok(answer.command.includes('disable'), 'a running agent is offered its disable command')
  } else {
    assert.ok(answer.command.includes('enable'), 'a disabled agent is offered its restore command')
  }
}
ok('a machine that offers the switch offers exactly one direction')

// 5. Only the platform that measured it carries the member. Another backend must
//    not inherit it: the settings page renders what the route answers, and a
//    route that exists everywhere would offer the command on machines it was
//    never checked against.
const darwin = await loadBackend('darwin')
assert.equal(typeof darwin?.mediaKeys?.describe, 'function', 'macOS carries the switch')
const linux = await loadBackend('linux')
if (linux !== null) {
  assert.equal(linux.mediaKeys, undefined, 'another platform does not carry it')
}
ok('only the platform that measured the switch carries it')

console.log(`\n${passed} assertions passed`)
