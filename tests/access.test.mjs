/**
 * The permission answer is the platform's, and the page only renders it.
 *
 * The three platforms need three different things — a udev rule, an Input
 * Monitoring grant, nothing at all — so what matters is that the answer is
 * measured rather than guessed, and that a platform with no backend says so
 * instead of showing another OS's instruction.
 */
import assert from 'node:assert/strict'

const { needs, unsupported, READY } = await import('../dist/host/platform/backend.js')
const { probeAccess, KEYS_COMMAND } = await import('../dist/host/platform/linux/access.js')
const { discover, resolveAddress, HID_ID } = await import('../dist/host/platform/linux/devices.js')
const { loadBackend, accessFor } = await import('../dist/host/platform/index.js')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// 1. A ready state carries nothing else: there is nothing to tell the user.
assert.deepEqual({ ...READY }, { state: 'ready' })
ok('a ready platform says only that it is ready')

// 2. A needed permission explains itself and offers the step that fixes it.
const step = needs('the device is not readable', [{ label: 'run this', command: 'echo hi' }])
assert.equal(step.state, 'needs')
assert.equal(step.detail, 'the device is not readable')
assert.equal(step.steps?.length, 1)
ok('a needed permission carries a reason and a step')

// 3. A step may have no command: macOS grants in System Settings, not a shell.
const gui = needs('grant Input Monitoring', [{ label: 'open System Settings' }])
assert.equal(gui.steps?.[0].command, undefined, 'a GUI step invents no command')
ok('a step without a command is allowed')

// 4. A platform with no backend names itself rather than borrowing Linux advice.
const mac = unsupported('darwin')
assert.equal(mac.state, 'unsupported')
assert.ok(mac.detail?.includes('macOS'), 'the message names the platform')
assert.deepEqual(mac.steps, undefined, 'and offers no instruction for another OS')
ok('an unimplemented platform names itself and offers no foreign instruction')

// 5. The Linux probe measures the device rather than assuming it.
const measured = await probeAccess()
assert.ok(['ready', 'needs'].includes(measured.state), 'Linux answers ready or needs')
if (measured.state === 'needs') {
  assert.equal(typeof measured.detail, 'string', 'the reason is stated')
  const nodeMissing = measured.detail.includes('not connected')
  const ambiguous = measured.detail.includes('more than one remote')
  if (nodeMissing || ambiguous) {
    assert.equal(
      measured.steps?.[0].command,
      undefined,
      'a missing or ambiguous device needs a Bluetooth/selector action, not a rule',
    )
  } else {
    assert.equal(measured.steps?.[0].command, KEYS_COMMAND, 'an unreadable device needs the rule')
  }
}
ok('the Linux probe reports what it actually found')

// 6. Dispatch: Linux and Windows have a backend, and a platform with none says so honestly.
const linux = await loadBackend('linux')
assert.equal(linux?.platform, 'linux')
assert.equal(typeof linux?.access, 'function', 'the backend answers the permission question')
const win = await loadBackend('win32')
assert.equal(win?.platform, 'win32')
assert.equal(
  typeof win?.access,
  'function',
  'the Windows backend answers the permission question too',
)
// An id with no platform directory is the one that must report unsupported.
assert.equal(await loadBackend('freebsd'), null)
assert.equal(accessFor('freebsd').state, 'unsupported')
ok('a backend carries its own permission probe, a missing one does not')

// 7. Discovery names the remote by address, and the rule carries no name to clash.
{
  const found = discover()
  assert.ok(HID_ID === '0005:000018D1:00009450', "the model ids are the remote's own")
  for (const device of found) {
    assert.ok(
      /^[0-9A-F]{2}(:[0-9A-F]{2}){5}$/.test(device.address),
      'each remote has a Bluetooth address',
    )
    assert.ok(
      /^\/dev\/hidraw\d+$/.test(device.path),
      'the node is a hidraw one, never an evdev one',
    )
  }
  assert.equal(KEYS_COMMAND.includes('SYMLINK'), false, 'no symlink: the fix names nothing')
  // A node whose registration carried no PnP id is still this model, and a rule
  // matched on ids alone would leave it root-only.
  assert.ok(
    KEYS_COMMAND.includes('ATTRS{name}==\"Chromecast Remote\"'),
    'the rule also grants a node that reported no ids',
  )
  console.log('ok 7 - remotes are told apart by address, not by a symlink')
}

// 8. One remote is adopted; two would be a question only the user can answer.
{
  const found = discover()
  const resolved = resolveAddress(null)
  if (found.length === 1) assert.equal(resolved, found[0].address, 'the only remote is used')
  if (found.length === 0) assert.equal(resolved, null, 'nothing to use')
  if (found.length === 1) {
    assert.equal(
      resolveAddress(found[0].address),
      found[0].address,
      'an explicit choice is honoured',
    )
    assert.equal(
      resolveAddress('00:00:00:00:00:00'),
      found[0].address,
      'a stale choice falls back to the only remote',
    )
  }
  console.log('ok 8 - the choice resolves to a connected remote, or to none')
}

console.log(`\n${passed} assertions passed`)
