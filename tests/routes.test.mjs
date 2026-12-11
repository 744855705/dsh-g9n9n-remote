/**
 * The host routes, as the page uses them.
 *
 * Three of the nine are covered next door (config, mic and access by
 * host-apply; the event stream by delivery-ownership). The ones here are the
 * device list and choice, the claiming route and the logging-profile download:
 * they are read-write or platform-dependent, which is exactly where a move of
 * the code could quietly change an answer.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'

const backendDir = mkdtempSync(join(tmpdir(), 'g9n9n-routes-backend-'))
const backendFile = join(backendDir, 'backend.mjs')
writeFileSync(
  backendFile,
  "// A fake platform backend for the route test: discovery answers with one\n// remote and choose() refuses an address it did not see.\nexport async function create() {\n  const state = globalThis.__g9n9nFrames\n  return {\n    platform: 'linux',\n    openVoice: async (address, handlers) => {\n      state.opened += 1\n      state.address = address\n      state.push = handlers.onFrame\n      return { write: () => true, ended: new Promise(() => {}), close() {} }\n    },\n    openKeys: async () => ({ path: '/dev/null', ended: new Promise(() => {}), close() {} }),\n    access: async () => ({ state: 'ready' }),\n    list: () => [{ address: 'AA:BB:CC:DD:EE:FF', name: 'remote', path: '/dev/null' }],\n    choose: chosen => {\n      if (chosen === null || chosen === undefined) return 'AA:BB:CC:DD:EE:FF'\n      return String(chosen).toUpperCase() === 'AA:BB:CC:DD:EE:FF' ? 'AA:BB:CC:DD:EE:FF' : null\n    },\n  }\n}\n",
)
process.env.G9N9N_PLATFORM_MODULE = pathToFileURL(backendFile).href
delete process.env.G9N9N_NO_LISTENER

const { apply } = await import('../index.js')

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/** Call one route and resolve with the response it wrote. */
function call(route, req) {
  return new Promise(resolve => {
    const res = {
      status: 0,
      body: '',
      headers: {},
      writeHead(status, headers) {
        this.status = status
        this.headers = headers ?? {}
        return this
      },
      end(body) {
        this.body = body ?? ''
        resolve(this)
      },
    }
    route.handler(req, res)
  })
}

/** The route with one path, so the test does not depend on registration order. */
function routeOf(routes, path) {
  const found = routes.find(candidate => candidate.path === path)
  assert.notEqual(found, undefined, `the route ${path} was registered`)
  return found
}

/** A request whose body the route can read. */
function withBody({ method, url, body }) {
  const text = body === undefined ? '' : JSON.stringify(body)
  return {
    method,
    url,
    headers: body === undefined ? {} : { 'content-length': String(Buffer.byteLength(text)) },
    async *[Symbol.asyncIterator]() {
      if (body !== undefined) yield Buffer.from(text)
    },
    destroy() {},
  }
}

async function mount() {
  const dir = mkdtempSync(join(tmpdir(), 'g9n9n-routes-host-'))
  globalThis.__g9n9nFrames = { opened: 0, push: null }
  const routes = []
  const disposers = []
  apply({
    profileContext: { dir },
    effect(run) {
      disposers.push(run())
    },
    webServer: {
      register(route) {
        routes.push(route)
        return () => {}
      },
    },
    get: () => undefined,
  })
  for (let attempt = 0; attempt < 200 && globalThis.__g9n9nFrames.opened === 0; attempt += 1) {
    await sleep(5)
  }
  assert.notEqual(globalThis.__g9n9nFrames.opened, 0, 'the fake remote was opened')
  return {
    routes,
    dir,
    close() {
      for (const dispose of disposers) {
        try {
          dispose?.()
        } catch {}
      }
      rmSync(dir, { recursive: true, force: true })
    },
  }
}

// 1. The device list reports what discovery sees and the remote in use.
{
  const host = await mount()
  try {
    const answer = await call(
      routeOf(host.routes, '/g9n9n-remote/devices'),
      withBody({ method: 'GET', url: '/g9n9n-remote/devices' }),
    )
    assert.equal(answer.status, 200)
    const payload = JSON.parse(answer.body)
    assert.equal(payload.chosen, 'AA:BB:CC:DD:EE:FF')
    assert.deepEqual(
      payload.available.map(remote => remote.address),
      ['AA:BB:CC:DD:EE:FF'],
    )
    ok('the device list reports discovery and the chosen remote')
  } finally {
    host.close()
  }
}

// 2. Choosing a remote stores it, upper-cased, and answers with the choice.
{
  const host = await mount()
  try {
    const answer = await call(
      routeOf(host.routes, '/g9n9n-remote/devices'),
      withBody({
        method: 'POST',
        url: '/g9n9n-remote/devices',
        body: { address: 'aa:bb:cc:dd:ee:ff' },
      }),
    )
    assert.equal(answer.status, 200)
    assert.equal(JSON.parse(answer.body).chosen, 'AA:BB:CC:DD:EE:FF')
    const stored = JSON.parse(readFileSync(join(host.dir, 'g9n9n-remote', 'config.json'), 'utf8'))
    assert.equal(stored.remote, 'AA:BB:CC:DD:EE:FF')
    ok('choosing a remote stores the upper-case address in the profile')
  } finally {
    host.close()
  }
}

// 3. A choice discovery does not know is refused, not stored.
{
  const host = await mount()
  try {
    const answer = await call(
      routeOf(host.routes, '/g9n9n-remote/devices'),
      withBody({
        method: 'POST',
        url: '/g9n9n-remote/devices',
        body: { address: '11:22:33:44:55:66' },
      }),
    )
    assert.equal(answer.status, 409)
    const stored = JSON.parse(readFileSync(join(host.dir, 'g9n9n-remote', 'config.json'), 'utf8'))
    assert.equal('remote' in stored, false, 'a refused choice is not written')
    ok('an unknown address is refused and left out of the profile')
  } finally {
    host.close()
  }
}

// 4. The claiming route refuses a non-POST and says nothing is ready.
{
  const host = await mount()
  try {
    const refused = await call(
      routeOf(host.routes, '/g9n9n-remote/text'),
      withBody({ method: 'GET', url: '/g9n9n-remote/text' }),
    )
    assert.equal(refused.status, 405)
    const empty = await call(
      routeOf(host.routes, '/g9n9n-remote/text'),
      withBody({ method: 'POST', url: '/g9n9n-remote/text' }),
    )
    assert.equal(empty.status, 200)
    assert.deepEqual(JSON.parse(empty.body), { ok: false, reason: 'not-ready' })
    ok('the claiming route accepts POST and answers not-ready when nothing waits')
  } finally {
    host.close()
  }
}

// 5. The logging profile downloads where the build ships one, and 404s where
//    it does not — never an error page.
{
  const host = await mount()
  try {
    const answer = await call(
      routeOf(host.routes, '/g9n9n-remote/bluetooth-logging.mobileconfig'),
      withBody({ method: 'GET', url: '/g9n9n-remote/bluetooth-logging.mobileconfig' }),
    )
    assert.ok([200, 404].includes(answer.status), 'the route answers 200 or 404')
    if (answer.status === 200) {
      assert.equal(answer.headers['content-type'], 'application/x-apple-aspen-config')
      assert.ok(answer.body.includes('PayloadContent'), 'the body is the profile')
    }
    ok('the logging profile downloads or reports that this build has none')
  } finally {
    host.close()
  }
}

console.log(`\n${passed} assertions passed`)
