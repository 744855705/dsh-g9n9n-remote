/**
 * Host entry: the plugin prepares its profile directory and answers the
 * configuration route with whatever the file currently holds.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// The host opens a Bluetooth listener on start; this file inspects the wiring,
// so it must not spawn one it would then have to tear down.
process.env.G9N9N_NO_LISTENER = '1'
const { apply, inject } = await import('../index.js')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

assert.deepEqual(inject, ['webServer', 'profileContext'])
ok('the entry declares the web server and profile dependencies')

const root = mkdtempSync(join(process.cwd(), '.tmp-apply-'))
try {
  const routes = []
  let effects = 0
  const ctx = {
    profileContext: { dir: root },
    effect: run => { effects += 1; run() },
    webServer: { register: route => { routes.push(route); return () => {} } },
  }
  apply(ctx)
  // Seven routes plus the remote mount, which is off here. The capture route is
  // gone: the page asks for words now, and for nothing else.
  assert.equal(effects, 8, 'seven routes plus the remote mount, which is off here')
  assert.equal(routes.length, 7)
  assert.equal(routes[0].kind, 'exact')
  assert.equal(routes[0].path, '/g9n9n-remote/config.json')
  assert.equal(routes[1].path, '/g9n9n-remote/text')
  assert.equal(routes[2].path, '/g9n9n-remote/focus')
  assert.equal(routes[3].path, '/g9n9n-remote/access')
  assert.equal(routes[4].path, '/g9n9n-remote/devices')
  assert.equal(routes[5].path, '/g9n9n-remote/bluetooth-logging.mobileconfig')
  assert.equal(routes[6].path, '/g9n9n-remote/events')
  ok('apply registers the configuration, text, focus, access, devices, profile and event routes')

  // The access route forwards the backend's declaration, nothing else.
  const access = await (await routes[3].resource()).json()
  assert.equal(access.platform, process.platform)
  assert.equal(typeof access.state, 'string', 'the state is a string the page can branch on')
  // The state is measured, not assumed: on a machine without the udev rule the
  // honest answer is "needs", and with it the answer is "ready".
  assert.ok(['ready', 'needs', 'unsupported', 'unknown'].includes(access.state),
    'the state is one the page can branch on')
  // A platform with one key path has nothing to say, and the field must be
  // absent rather than null: the settings page renders any present value with
  // the macOS wording, which is how Linux came to claim "native HID".
  assert.equal('keyPath' in access, false, 'no key path is reported until one is observed')
  if (process.platform === 'linux' && access.state === 'needs') {
    assert.ok(typeof access.detail === 'string', 'a needed permission explains itself')
    assert.ok(Array.isArray(access.steps) && access.steps.length > 0, 'and offers a step')
    assert.ok(access.steps[0].command.includes('udev'), 'the step is the udev rule')
  }
  ok('the access route reports the measured state and its remedy')

  const file = join(root, 'g9n9n-remote', 'config.json')
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), { allow: [], disable: [], triggers: [], submit: [] })
  ok('the first run creates the profile working directory and an empty file')

  const empty = await routes[0].resource()
  assert.equal(empty.headers.get('content-type'), 'application/json; charset=utf-8')
  const emptyBody = await empty.json()
  assert.equal(typeof emptyBody.revision, 'string')
  assert.ok(emptyBody.revision.length > 0, 'the response carries the file revision')
  assert.equal(emptyBody.profile, root.split('/').pop())
  ok('the route serves the file as JSON with its revision')

  writeFileSync(file, '{"allow":["#x"],"disable":[]}')
  const edited = await (await routes[0].resource()).json()
  assert.equal(edited.allow[0], '#x')
  assert.notEqual(edited.revision, emptyBody.revision, 'an edit changes the revision')
  ok('an edit is served on the next request without a restart')
} finally {
  rmSync(root, { recursive: true, force: true })
}

const skipped = []
apply({ profileContext: undefined, effect: run => { skipped.push(run) }, webServer: { register: () => () => {} } })
assert.equal(skipped.length, 0)
ok('a context without a profile registers nothing')

console.log(`\n${passed} assertions passed`)
