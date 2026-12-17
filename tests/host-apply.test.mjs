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
  const labels = []
  let effects = 0
  const ctx = {
    profileContext: { dir: root },
    effect: (run, label) => {
      effects += 1
      labels.push(label)
      run()
    },
    webServer: {
      register: route => {
        routes.push(route)
        return () => {}
      },
    },
  }
  apply(ctx)
  // Nine routes plus the remote mount, which is off here. The capture route is
  // gone: the page asks for words now, and for nothing else.
  assert.equal(effects, 10, 'nine routes plus the remote mount, which is off here')
  assert.equal(routes.length, 9)
  assert.equal(routes[0].kind, 'exact')
  assert.equal(routes[0].path, '/g9n9n-remote/config.json')
  assert.equal(routes[1].path, '/g9n9n-remote/text')
  assert.equal(routes[2].path, '/g9n9n-remote/focus')
  assert.equal(routes[3].path, '/g9n9n-remote/access')
  // The media-key switch sits beside the permission answer: both are readings of
  // the system the page takes before it offers anything.
  assert.equal(routes[4].path, '/g9n9n-remote/media-keys')
  assert.equal(routes[5].path, '/g9n9n-remote/devices')
  assert.equal(routes[6].path, '/g9n9n-remote/bluetooth-logging.mobileconfig')
  assert.equal(routes[7].path, '/g9n9n-remote/events')
  // The microphone switch is registered on every platform: the setting is a
  // profile fact and the host core applies it, so the page is never the one
  // deciding whether the feature exists.
  assert.equal(routes[8].path, '/g9n9n-remote/mic')
  ok(
    'apply registers the configuration, text, focus, access, media-key, devices, profile, event and microphone routes',
  )

  // The configuration route is the first effect and the remote mount comes next:
  // the page asks for its configuration before the remote exists, and the rest
  // of the routes follow the mount. Registering them in another order would not
  // change an HTTP answer, but it would change teardown order and the partial
  // state of a mount that throws — this pins the order the entry has always had.
  assert.deepEqual(labels, [
    'g9n9n-remote: config route',
    'g9n9n-remote: remote',
    'g9n9n-remote: text route',
    'g9n9n-remote: focus route',
    'g9n9n-remote: access route',
    'g9n9n-remote: media key switch',
    'g9n9n-remote: device list',
    'g9n9n-remote: logging profile',
    'g9n9n-remote: event stream',
    'g9n9n-remote: microphone mode',
  ])
  ok('the effects are registered in the order the page expects')

  // The media-key route answers 200 only where the switch was measured, and 404
  // everywhere else. That 404 is the whole isolation: the settings page renders
  // nothing for it, so another OS or another remote batch is never offered the
  // command. Both outcomes are valid here, so what is pinned is the shape.
  const mediaAnswer = await new Promise(resolve => {
    const res = {
      status: 0,
      body: '',
      writeHead(status) {
        this.status = status
        return this
      },
      end(body) {
        this.body = body ?? ''
        resolve(this)
      },
    }
    routes[4].handler({ method: 'GET', url: '/g9n9n-remote/media-keys' }, res)
  })
  assert.ok(
    [200, 404].includes(mediaAnswer.status),
    'the route answers 200 or 404, never an error page',
  )
  if (mediaAnswer.status === 200) {
    const payload = JSON.parse(mediaAnswer.body)
    assert.ok(['on', 'off'].includes(payload.state), 'the state is one the page knows')
    assert.ok(payload.command.includes('launchctl'), 'and the action is a command the user runs')
  }
  ok('the media-key route offers the switch only where it was measured')

  // The access route forwards the backend's declaration, nothing else.
  const access = await (await routes[3].resource()).json()
  assert.equal(access.platform, process.platform)
  assert.equal(typeof access.state, 'string', 'the state is a string the page can branch on')
  // The state is measured, not assumed: on a machine without the udev rule the
  // honest answer is "needs", and with it the answer is "ready".
  assert.ok(
    ['ready', 'needs', 'unsupported', 'unknown'].includes(access.state),
    'the state is one the page can branch on',
  )
  // A platform with one key path has nothing to say, and the field must be
  // absent rather than null: the settings page renders any present value with
  // the macOS wording, which is how Linux came to claim "native HID".
  assert.equal('keyPath' in access, false, 'no key path is reported until one is observed')
  if (process.platform === 'linux' && access.state === 'needs') {
    assert.ok(typeof access.detail === 'string', 'a needed permission explains itself')
    assert.ok(Array.isArray(access.steps) && access.steps.length > 0, 'and offers a step')
    const step = access.steps[0]
    assert.ok(
      typeof step.command === 'string'
        ? step.command.includes('udev')
        : /more than one remote|not connected/.test(access.detail),
      'the step is the udev rule, or the reason is a missing or ambiguous remote',
    )
  }
  ok('the access route reports the measured state and its remedy')

  const file = join(root, 'g9n9n-remote', 'config.json')
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), {
    allow: [],
    disable: [],
    triggers: [],
    submit: [],
    micMode: 'remote',
  })
  ok('the first run creates the profile working directory and an empty file')

  /** Ask one route and collect the answer it writes. */
  const call = (route, req) =>
    new Promise(resolve => {
      const res = {
        status: 0,
        body: '',
        writeHead(status) {
          this.status = status
          return this
        },
        end(body) {
          this.body = body ?? ''
          resolve(this)
        },
      }
      route.handler(req, res)
    })

  const before = await call(routes[8], { method: 'GET', url: '/g9n9n-remote/mic' })
  assert.deepEqual(
    JSON.parse(before.body),
    { mode: 'remote' },
    'the remote microphone is the default',
  )

  const switched = await call(routes[8], { method: 'POST', url: '/g9n9n-remote/mic?mode=system' })
  assert.equal(switched.status, 200)
  assert.deepEqual(JSON.parse(switched.body), { ok: true, mode: 'system' })
  assert.equal(
    JSON.parse(readFileSync(file, 'utf8')).micMode,
    'system',
    'the choice is stored in the profile',
  )

  const refused = await call(routes[8], { method: 'POST', url: '/g9n9n-remote/mic?mode=loud' })
  assert.equal(refused.status, 400, 'an unknown mode is refused rather than stored')
  assert.equal(
    JSON.parse(readFileSync(file, 'utf8')).micMode,
    'system',
    'and the refusal changes nothing',
  )
  ok('the microphone route reads, switches and refuses without touching anything else')

  const empty = await routes[0].resource()
  assert.equal(empty.headers.get('content-type'), 'application/json; charset=utf-8')
  const emptyBody = await empty.json()
  assert.equal(typeof emptyBody.revision, 'string')
  assert.ok(emptyBody.revision.length > 0, 'the response carries the file revision')
  // The last segment of a path, on every platform: Windows hands back backslashes, so
  // splitting on '/' alone returned the whole path and the assertion compared a path
  // against a directory name.
  assert.equal(emptyBody.profile, root.split(/[\\/]/u).pop())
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
apply({
  profileContext: undefined,
  effect: run => {
    skipped.push(run)
  },
  webServer: { register: () => () => {} },
})
assert.equal(skipped.length, 0)
ok('a context without a profile registers nothing')

console.log(`\n${passed} assertions passed`)
