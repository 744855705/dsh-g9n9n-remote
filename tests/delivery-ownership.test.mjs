/**
 * Where one press's events go: the page that was in front when the key went
 * down, and no other. This drives the real host entry against a fake platform
 * backend and the real SSE routes, so the ownership rules are pinned through
 * the same surface a page uses.
 *
 * The cases are written against the implementation as it stands before the
 * delivery bookkeeping moves into host/core/delivery.ts; they are unchanged by
 * that move and stay as the proof that the behaviour did not.
 */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'

const backendDir = mkdtempSync(join(tmpdir(), 'g9n9n-backend-'))
const backendFile = join(backendDir, 'backend.mjs')
writeFileSync(
  backendFile,
  "// A fake platform backend for the ownership test: it opens a voice transport\n// and leaves the frame handler on globalThis so the test can push frames.\nexport async function create() {\n  const state = globalThis.__g9n9nFrames\n  const remotes = [\n    { address: 'AA:BB:CC:DD:EE:FF', name: 'remote one', path: '/dev/null' },\n    { address: '11:22:33:44:55:66', name: 'remote two', path: '/dev/null' },\n  ]\n  return {\n    platform: 'linux',\n    openVoice: async (address, handlers) => {\n      state.opened += 1\n      state.address = address\n      state.push = handlers.onFrame\n      let end = () => {}\n      const ended = new Promise(resolve => { end = resolve })\n      return {\n        write: data => { state.writes.push(data); return true },\n        ended,\n        close: () => end(),\n      }\n    },\n    openKeys: async () => ({ path: '/dev/null', ended: new Promise(() => {}), close() {} }),\n    access: async () => ({ state: 'ready' }),\n    list: () => remotes,\n    choose: chosen => {\n      if (chosen === null || chosen === undefined) return remotes[0].address\n      const normalized = String(chosen).toUpperCase()\n      const match = remotes.find(remote => remote.address === normalized)\n      return match === undefined ? null : match.address\n    },\n  }\n}\n",
)
process.env.G9N9N_PLATFORM_MODULE = pathToFileURL(backendFile).href
delete process.env.G9N9N_NO_LISTENER

const { apply } = await import('../index.js')

const CAPS = Uint8Array.from([0x0b, 0x01, 0x00, 0x02, 0x03, 0x00, 0xf7, 0x01, 0x00])
const START = session => Uint8Array.from([0x04, 0x03, 0x02, session])
const STOP = Uint8Array.from([0x00, 0x02])
const AUDIO = new Uint8Array(128)

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/** Call one route and collect the JSON answer it writes. */
function call(route, req) {
  return new Promise(resolve => {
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

/** Open one page's event stream and collect what the host writes to it. */
function subscribe(route, page) {
  const chunks = []
  let closeRequest = null
  const req = {
    method: 'GET',
    url: `/g9n9n-remote/events?page=${page}`,
    on(event, handler) {
      if (event === 'close') closeRequest = handler
    },
  }
  const res = {
    writableEnded: false,
    writeHead() {
      return this
    },
    write(chunk) {
      chunks.push(String(chunk))
      return true
    },
    on() {},
    end() {
      this.writableEnded = true
    },
  }
  route.handler(req, res)
  return {
    chunks,
    close() {
      closeRequest?.()
    },
  }
}

/** The events in one stream, in order, without the SSE framing. */
function eventsOf(stream) {
  return stream.chunks
    .filter(chunk => chunk.startsWith('data: '))
    .map(chunk => JSON.parse(chunk.slice('data: '.length)))
}

/** The route with one path, so the test does not depend on registration order. */
function routeOf(routes, path) {
  const found = routes.find(candidate => candidate.path === path)
  assert.notEqual(found, undefined, `the route ${path} was registered`)
  return found
}

/** Mount the host against the fake backend. */
async function mount({ micMode } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'g9n9n-host-'))
  if (micMode !== undefined) {
    mkdirSync(join(dir, 'g9n9n-remote'), { recursive: true })
    writeFileSync(join(dir, 'g9n9n-remote', 'config.json'), JSON.stringify({ micMode }))
  }
  globalThis.__g9n9nFrames = { opened: 0, push: null, writes: [] }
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
  for (let attempt = 0; attempt < 200 && globalThis.__g9n9nFrames.push === null; attempt += 1) {
    await sleep(5)
  }
  assert.notEqual(globalThis.__g9n9nFrames.push, null, 'the fake remote was opened')
  return {
    routes,
    send: frame => globalThis.__g9n9nFrames.push(frame),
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

// 1. The page in front when the key went down owns the press.
{
  const host = await mount()
  try {
    const a = subscribe(routeOf(host.routes, '/g9n9n-remote/events'), 'A')
    const b = subscribe(routeOf(host.routes, '/g9n9n-remote/events'), 'B')
    await call(routeOf(host.routes, '/g9n9n-remote/focus'), {
      method: 'POST',
      url: '/g9n9n-remote/focus?page=A&focused=1',
    })
    host.send(CAPS)
    host.send(START(0x11))
    await sleep(5)
    assert.deepEqual(
      eventsOf(a).filter(event => event.kind === 'voice'),
      [{ kind: 'voice', episode: 1 }],
      'the focused page is told about the press',
    )
    assert.deepEqual(eventsOf(b), [], 'the other page hears nothing')
    ok('the page in front owns the press')
  } finally {
    host.close()
  }
}

// 2. With no page in front, the page that connected last takes the press.
{
  const host = await mount()
  try {
    const a = subscribe(routeOf(host.routes, '/g9n9n-remote/events'), 'A')
    const b = subscribe(routeOf(host.routes, '/g9n9n-remote/events'), 'B')
    host.send(CAPS)
    host.send(START(0x11))
    await sleep(5)
    assert.deepEqual(
      eventsOf(b).filter(event => event.kind === 'voice'),
      [{ kind: 'voice', episode: 1 }],
      'the newest page takes it',
    )
    assert.deepEqual(eventsOf(a), [], 'the older page hears nothing')
    ok('with no focus, the page that connected last takes the press')
  } finally {
    host.close()
  }
}

// 3. The owner is fixed when the press starts: moving focus before the press
//    ends must not deliver the empty-press notice to the new page.
{
  const host = await mount()
  try {
    const a = subscribe(routeOf(host.routes, '/g9n9n-remote/events'), 'A')
    const b = subscribe(routeOf(host.routes, '/g9n9n-remote/events'), 'B')
    await call(routeOf(host.routes, '/g9n9n-remote/focus'), {
      method: 'POST',
      url: '/g9n9n-remote/focus?page=A&focused=1',
    })
    host.send(CAPS)
    host.send(START(0x11))
    await call(routeOf(host.routes, '/g9n9n-remote/focus'), {
      method: 'POST',
      url: '/g9n9n-remote/focus?page=B&focused=1',
    })
    host.send(STOP)
    await sleep(5)
    assert.deepEqual(
      eventsOf(a).map(event => event.kind),
      ['voice', 'voiceEmpty'],
      'both events of the press go to the page that owned it',
    )
    assert.deepEqual(eventsOf(b), [], 'the newly focused page does not inherit the press')
    ok('the owner is fixed at press start, not at delivery time')
  } finally {
    host.close()
  }
}

// 4. In system-microphone mode the voice key is the page's shortcut, and it
//    goes to exactly one page — never broadcast to every tab.
{
  const host = await mount({ micMode: 'system' })
  try {
    const a = subscribe(routeOf(host.routes, '/g9n9n-remote/events'), 'A')
    const b = subscribe(routeOf(host.routes, '/g9n9n-remote/events'), 'B')
    await call(routeOf(host.routes, '/g9n9n-remote/focus'), {
      method: 'POST',
      url: '/g9n9n-remote/focus?page=A&focused=1',
    })
    host.send(CAPS)
    host.send(START(0x11))
    host.send(AUDIO)
    await sleep(5)
    assert.deepEqual(
      eventsOf(a).map(event => event.kind),
      ['voiceKey'],
      'the focused page is told to toggle',
    )
    assert.deepEqual(eventsOf(b), [], 'and only that page')
    ok('the system-microphone toggle reaches one page')
  } finally {
    host.close()
  }
}

// 5. Switching the remote through the devices route must keep voice events
//    going to the focused page: the key broadcast would hide a lost page record,
//    but the microphone events need that record to arrive.
{
  const host = await mount()
  try {
    const a = subscribe(routeOf(host.routes, '/g9n9n-remote/events'), 'A')
    await call(routeOf(host.routes, '/g9n9n-remote/focus'), {
      method: 'POST',
      url: '/g9n9n-remote/focus?page=A&focused=1',
    })
    host.send(CAPS)
    host.send(START(0x11))
    await sleep(5)
    assert.deepEqual(
      eventsOf(a).filter(event => event.kind === 'voice'),
      [{ kind: 'voice', episode: 1 }],
      'the focused page gets the first press',
    )
    const switched = await call(
      routeOf(host.routes, '/g9n9n-remote/devices'),
      withBody({
        method: 'POST',
        url: '/g9n9n-remote/devices',
        body: { address: '11:22:33:44:55:66' },
      }),
    )
    assert.equal(switched.status, 200, 'the second remote was accepted')
    for (
      let attempt = 0;
      attempt < 200 && globalThis.__g9n9nFrames.address !== '11:22:33:44:55:66';
      attempt += 1
    ) {
      await sleep(5)
    }
    assert.equal(
      globalThis.__g9n9nFrames.address,
      '11:22:33:44:55:66',
      'the voice link reopened on the other remote',
    )
    host.send(CAPS)
    host.send(START(0x12))
    await sleep(5)
    assert.deepEqual(
      eventsOf(a).filter(event => event.kind === 'voice'),
      [
        { kind: 'voice', episode: 1 },
        { kind: 'voice', episode: 1 },
      ],
      'the focused page still receives voice events after the switch',
    )
  } finally {
    host.close()
  }
  ok('switching remotes keeps voice events reaching the focused page')
}

console.log(`\n${passed} assertions passed`)
