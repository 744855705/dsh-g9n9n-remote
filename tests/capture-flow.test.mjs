/**
 * The voice key, end to end through the routes the page actually calls.
 *
 * The unit tests pin LatestCapture itself; this one pins the wiring, because every
 * defect that made the voice key unusable lived in the caller: the capture route
 * waits, and nothing told it that a press had already ended; and a request that
 * did not name its press was handed whatever recording happened to be in hand.
 * A unit test on the store cannot see a missing call or a dropped number.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

const base = process.cwd()
const scratch = mkdtempSync(join(base, '.tmp-capture-flow-'))
const root = mkdtempSync(join(base, '.tmp-capture-root-'))

const FAKE = [
  'export function create(platform) {',
  '  return {',
  '    platform,',
  '    list: () => [],',
  "    choose: () => '30:A1:81:E1:4D:4E',",
  "    access: async () => ({ state: 'ready' }),",
  '    openVoice: async (_address, handlers) => {',
  '      globalThis.__voice = handlers',
  '      return { write: () => true, ended: new Promise(() => {}), close() {} }',
  '    },',
  "    openKeys: async () => ({ path: 'log:test', ended: new Promise(() => {}), close() {} }),",
  '  }',
  '}',
].join('\n')

/**
 * Mount the host against a backend that lets this file drive the voice link.
 * @returns the capture route and a way to feed the session frames.
 */
async function mount() {
  const fake = join(scratch, 'backend.mjs')
  writeFileSync(fake, FAKE, 'utf8')
  process.env.G9N9N_PLATFORM_MODULE = fake
  delete process.env.G9N9N_NO_LISTENER
  const { apply } = await import('../index.js')
  const routes = []
  const disposers = []
  apply({
    profileContext: { dir: root },
    effect: run => { const dispose = run(); if (typeof dispose === 'function') disposers.push(dispose); return dispose },
    webServer: { register: route => { routes.push(route); return () => {} } },
  })
  await new Promise(resolve => setTimeout(resolve, 300))
  const capture = routes.find(route => route.path === '/g9n9n-remote/capture')
  const response = () => ({
    status: null,
    body: '',
    writeHead(status) { this.status = status; return this },
    end(body = '') { this.body = body },
  })
  return {
    capture,
    post: async (episode = 0) => {
      const res = response()
      const url = episode > 0 ? `/g9n9n-remote/capture?episode=${episode}` : '/g9n9n-remote/capture'
      await capture.handler({ method: 'POST', url }, res)
      return JSON.parse(res.body)
    },
    frame: bytes => { globalThis.__voice.onFrame(Uint8Array.from(bytes)) },
    stop: () => { for (const dispose of disposers.reverse()) { try { dispose() } catch { /* partial mount */ } } },
  }
}

const CAPS = [0x0b, 0x01, 0x00, 0x02, 0x03, 0x00, 0xf7, 0x01, 0x00]
const START = [0x04, 0x03, 0x02, 0x11]
const STOP = [0x00, 0x02]
const AUDIO = new Array(128).fill(0)

try {
  // 1. A tap: the firmware announces a press and carries no audio. The request
  //    waiting for it has to end with the press -- not with the deadline, because
  //    that outstanding request is what makes every later press look like a
  //    second one. This is the defect the user reported as "the voice key is
  //    stuck".
  {
    const host = await mount()
    const pending = host.post(1)
    await new Promise(resolve => setTimeout(resolve, 60))
    host.frame(START)
    await new Promise(resolve => setTimeout(resolve, 60))
    host.frame(STOP)
    const started = Date.now()
    const first = await pending
    assert.deepEqual(first, { ok: false, reason: 'empty' }, 'a tap answers its own request as empty')
    assert.ok(Date.now() - started < 5000, 'and answers it with the press, not with the deadline')

    // 2. The next press, this time held and spoken into.
    const second = host.post(2)
    await new Promise(resolve => setTimeout(resolve, 60))
    host.frame(START)
    host.frame(CAPS)
    for (let i = 0; i < 4; i += 1) host.frame(AUDIO)
    await new Promise(resolve => setTimeout(resolve, 60))
    host.frame(STOP)
    const answer = await second
    assert.equal(answer.ok, true, 'the next press gets a recording rather than a refusal')
    assert.ok(answer.audioBase64.length > 0, 'with audio in it')
    host.stop()
    ok('a tap does not lock the microphone for the press after it')
  }

  // 3. Repeated taps stay harmless: each ends its own request and leaves the
  //    microphone free for the next one.
  {
    const host = await mount()
    for (let i = 1; i <= 3; i += 1) {
      const pending = host.post(i)
      await new Promise(resolve => setTimeout(resolve, 40))
      host.frame(START)
      await new Promise(resolve => setTimeout(resolve, 40))
      host.frame(STOP)
      const answer = await pending
      assert.deepEqual(answer, { ok: false, reason: 'empty' }, `tap ${i} is answered as empty`)
    }
    const held = host.post(4)
    await new Promise(resolve => setTimeout(resolve, 40))
    host.frame(START)
    host.frame(CAPS)
    for (let i = 0; i < 4; i += 1) host.frame(AUDIO)
    await new Promise(resolve => setTimeout(resolve, 40))
    host.frame(STOP)
    const answer = await held
    assert.equal(answer.ok, true, 'and a real press still records')
    host.stop()
    ok('several taps in a row leave the microphone usable')
  }

  // 4. Two pages asking for one press is still one recording: the second is told
  //    so immediately. This is what keeps two tabs from transcribing the same
  //    words into different fields.
  {
    const host = await mount()
    const first = host.post(1)
    await new Promise(resolve => setTimeout(resolve, 40))
    const started = Date.now()
    const second = await host.post(1)
    assert.deepEqual(second, { ok: false, reason: 'busy' }, 'the second page is refused')
    assert.ok(Date.now() - started < 500, 'at once, not after the deadline')
    host.frame(START)
    host.frame(CAPS)
    for (let i = 0; i < 4; i += 1) host.frame(AUDIO)
    await new Promise(resolve => setTimeout(resolve, 40))
    host.frame(STOP)
    const answer = await first
    assert.equal(answer.ok, true, 'and the first page still gets the recording')
    host.stop()
    ok('two pages at once are still one recording')
  }

  // 5. A recording nobody claimed. Press 1 finished while no page was asking;
  //    press 2's request names press 2 and must wait for press 2's audio, not be
  //    handed the older recording. That mismatch is what put one sentence's words
  //    into the next one's place.
  {
    const host = await mount()
    host.frame(START)
    host.frame(CAPS)
    for (let i = 0; i < 4; i += 1) host.frame(AUDIO)
    host.frame(STOP)
    await new Promise(resolve => setTimeout(resolve, 60))

    const second = host.post(2)
    await new Promise(resolve => setTimeout(resolve, 40))
    host.frame(START)
    for (let i = 0; i < 8; i += 1) host.frame(AUDIO)
    host.frame(STOP)
    const answer = await second
    assert.equal(answer.ok, true, 'the request is answered by its own press')
    assert.ok(answer.seconds > 0.1, 'with that press\'s audio, not the unclaimed earlier one')
    host.stop()
    ok('a recording that finished unclaimed is not handed to the next press')
  }
} finally {
  delete process.env.G9N9N_PLATFORM_MODULE
  rmSync(scratch, { recursive: true, force: true })
  rmSync(root, { recursive: true, force: true })
}

console.log(`\n${passed} assertions passed`)
