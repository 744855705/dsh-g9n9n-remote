/**
 * The voice key, end to end through the routes the page actually calls.
 *
 * The unit tests pin the bucket and the queue; this one pins the wiring, because
 * every defect that made the voice key unusable lived in the caller: a route
 * nobody called, an event sent to every tab, a press whose text was never
 * announced. It drives the real `apply()` against a fake backend and a fake
 * speech service, and reads the page's side of the stream the way a browser
 * would.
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
const scratch = mkdtempSync(join(base, '.tmp-transcript-flow-'))
const root = mkdtempSync(join(base, '.tmp-transcript-root-'))

const FAKE = [
  'export function create(platform) {',
  '  return {',
  '    platform,',
  '    list: async () => [],',
  "    choose: async () => '30:A1:81:E1:4D:4E',",
  "    access: async () => ({ state: 'ready' }),",
  '    openVoice: async (_address, handlers) => {',
  '      globalThis.__voice = handlers',
  '      return { write: () => true, ended: new Promise(() => {}), close() {} }',
  '    },',
  "    openKeys: async () => ({ path: 'log:test', ended: new Promise(() => {}), close() {} }),",
  '  }',
  '}',
].join('\n')

const backendFile = join(scratch, 'backend.mjs')
writeFileSync(backendFile, FAKE, 'utf8')

/** The profile the remote in use negotiates: 240 bytes per frame, 30 ms each. */
const CAPS = [0x0b, 0x01, 0x00, 0x02, 0x03, 0x00, 0xf0]
const AUDIO = new Array(240).fill(0)
const START = [0x04, 0x03, 0x02, 0x11]
const STOP = [0x00, 0x02]
const startFrame = session => [0x04, 0x03, 0x02, session]

/** The press-related kinds, in the order a page cares about them. */
const PRESS_KINDS = ['voice', 'transcribing', 'voiceEmpty', 'textReady', 'textFailed']

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

/**
 * Wait for something to become true, without a fixed sleep.
 * @param condition - what to wait for.
 * @param what - a description for the failure message.
 */
async function waitFor(condition, what) {
  const until = Date.now() + 3_000
  while (Date.now() < until) {
    if (condition()) return
    await sleep(10)
  }
  throw new Error(`timed out waiting for ${what}`)
}

/**
 * Mount the host against a backend and a speech service this file controls.
 * @param options - how the speech service should behave.
 * @returns the page-facing routes and the ways to feed the session.
 */
async function mount(options = {}) {
  process.env.G9N9N_PLATFORM_MODULE = backendFile
  delete process.env.G9N9N_NO_LISTENER
  globalThis.__voice = undefined
  const { apply } = await import('../index.js')
  const routes = []
  const disposers = []
  const speech = {
    calls: 0,
    /** What the service would report as the recognizer's preparation state. */
    phase: options.waking === true ? 'loading' : 'ready',
    resolve() {
      if (options.speech === 'not-ready') throw new Error('no speech provider is usable')
      return { pinned: true }
    },
    async transcribe() {
      speech.calls += 1
      return { text: options.text ?? '你好', audioSeconds: 1, inferenceSeconds: 0 }
    },
    snapshot() {
      return {
        providers: [{ info: { id: 'local' }, preparation: { phase: speech.phase } }],
        selection: { providerId: 'local' },
      }
    },
    prepare() {
      speech.phase = 'ready'
    },
  }
  apply({
    profileContext: { dir: root },
    // The host reads the recognizer by name; a profile without one has no
    // service, which is what `speech: 'missing'` reproduces.
    get: name => (name === 'speechToText' && options.speech !== 'missing' ? speech : undefined),
    effect: run => {
      const dispose = run()
      if (typeof dispose === 'function') disposers.push(dispose)
      return dispose
    },
    webServer: {
      register: route => {
        routes.push(route)
        return () => {}
      },
    },
  })
  await waitFor(() => globalThis.__voice !== undefined, 'the voice link')

  const routeOf = path => routes.find(route => route.path === path)

  const response = () => ({
    status: null,
    body: '',
    writeHead(status) {
      this.status = status
      return this
    },
    end(body = '') {
      this.body = body
    },
  })

  const post = async (path, query = '') => {
    const res = response()
    await routeOf(path).handler({ method: 'POST', url: `${path}${query}` }, res)
    return res
  }

  /** Open the page's stream the way a browser does, and collect its events. */
  const stream = page => {
    const chunks = []
    const res = {
      writableEnded: false,
      status: null,
      writeHead(status) {
        this.status = status
        return this
      },
      write(chunk) {
        chunks.push(chunk)
      },
      end() {
        this.writableEnded = true
      },
      on() {},
    }
    routeOf('/g9n9n-remote/events').handler(
      { method: 'GET', url: `/g9n9n-remote/events?page=${page}`, on() {} },
      res,
    )
    /** @returns every event the page received, in order. */
    const events = () =>
      chunks
        .join('')
        .split('\n\n')
        .filter(block => block.startsWith('data: '))
        .map(block => JSON.parse(block.slice(6)))
    return { res, events }
  }

  const frame = bytes => {
    globalThis.__voice.onFrame(Uint8Array.from(bytes))
  }

  /**
   * Hold the key for a measured number of 30 ms frames, then release.
   * @param count - how many audio frames the firmware would send.
   * @param session - the press number the firmware would report.
   */
  const speakFrames = (count, session = 0x11) => {
    frame(startFrame(session))
    frame(CAPS)
    for (let i = 0; i < count; i += 1) frame(AUDIO)
    frame(STOP)
  }

  /** Hold the key and say something: 1.2 s, comfortably a spoken sentence. */
  const speak = () => speakFrames(40)

  /** Tap the key without saying anything. */
  const tap = () => {
    frame(START)
    frame(STOP)
  }

  const stop = () => {
    for (const dispose of disposers.reverse()) {
      try {
        dispose()
      } catch {
        /* a partial mount */
      }
    }
  }

  return { routes, speech, post, stream, frame, speak, speakFrames, tap, stop, routeOf }
}

try {
  // One press, one page, one sentence. The page is told the recording started,
  // that recognition started, and that the words are ready — in that order, and
  // the text can then be taken exactly once.
  {
    const host = await mount()
    const page = host.stream('p')
    await host.post('/g9n9n-remote/focus', '?page=p&focused=1')
    host.speak()
    await waitFor(() => page.events().some(event => event.kind === 'textReady'), 'the words')
    const kinds = page
      .events()
      .filter(event => PRESS_KINDS.includes(event.kind))
      .map(event => event.kind)
    assert.deepEqual(kinds, ['voice', 'transcribing', 'textReady'])

    const first = await host.post('/g9n9n-remote/text', '?episode=1')
    assert.equal(first.status, 200)
    const claimed = JSON.parse(first.body)
    assert.equal(claimed.ok, true)
    assert.equal(claimed.episode, 1)
    assert.equal(claimed.text, '你好')
    assert.ok(claimed.seconds > 0, 'the recording length travels with the words')

    const again = JSON.parse((await host.post('/g9n9n-remote/text', '?episode=1')).body)
    assert.deepEqual(again, { ok: false, reason: 'not-ready' }, 'the second claim finds nothing')
    host.stop()
    ok('a press reaches its page, is recognized on the host, and is claimed once')
  }

  // Two windows. The words belong to the one that was in front, and the other is
  // told nothing — not an error, not a badge, not the text.
  {
    const host = await mount()
    const background = host.stream('q')
    const front = host.stream('p')
    await host.post('/g9n9n-remote/focus', '?page=p&focused=1')
    host.speak()
    await waitFor(() => front.events().some(event => event.kind === 'textReady'), 'the words')
    await sleep(60)
    assert.deepEqual(
      background.events().filter(event => PRESS_KINDS.includes(event.kind)),
      [],
      'the background window heard nothing about the press',
    )
    assert.equal(JSON.parse((await host.post('/g9n9n-remote/text', '?episode=1')).body).ok, true)
    host.stop()
    ok('only the page in front is told about a press')
  }

  // No page at all: the words still get made and wait in the bucket. A page that
  // arrives afterwards is told, and can claim them.
  {
    const host = await mount()
    host.speak()
    await waitFor(() => host.speech.calls === 1, 'the recognition')
    await sleep(50)

    const late = host.stream('late')
    await host.post('/g9n9n-remote/focus', '?page=late&focused=1')
    await waitFor(() => late.events().some(event => event.kind === 'textReady'), 'the replay')
    const claimed = JSON.parse((await host.post('/g9n9n-remote/text', '?episode=1')).body)
    assert.equal(claimed.ok, true)
    assert.equal(claimed.text, '你好')
    host.stop()
    ok('with no page open the words wait, and a page that arrives gets them')
  }

  // A tap carries no audio: the press is reported as empty, with its number, and
  // no recognition is started at all.
  {
    const host = await mount()
    const page = host.stream('p')
    host.tap()
    await waitFor(
      () => page.events().some(event => event.kind === 'voiceEmpty'),
      'the empty notice',
    )
    const empty = page.events().find(event => event.kind === 'voiceEmpty')
    assert.equal(empty.episode, 1, 'the notice names the press it ends')
    await sleep(60)
    assert.equal(host.speech.calls, 0, 'a tap is never sent to the recognizer')
    assert.equal(JSON.parse((await host.post('/g9n9n-remote/text', '?episode=1')).body).ok, false)
    host.stop()
    ok('a tap ends its own press and produces no text')
  }

  // No speech service installed: the press fails with the reason that sends the
  // user to configure one, rather than failing silently.
  {
    const host = await mount({ speech: 'missing' })
    const page = host.stream('p')
    host.speak()
    await waitFor(() => page.events().some(event => event.kind === 'textFailed'), 'the failure')
    assert.deepEqual(
      page.events().find(event => event.kind === 'textFailed'),
      { kind: 'textFailed', episode: 1, reason: 'unavailable' },
    )
    host.stop()
    ok('a missing speech service is reported, not swallowed')
  }

  // The service exists but cannot serve this recording yet: a different reason,
  // because the remedy is different.
  {
    const host = await mount({ speech: 'not-ready' })
    const page = host.stream('p')
    host.speak()
    await waitFor(() => page.events().some(event => event.kind === 'textFailed'), 'the failure')
    assert.equal(page.events().find(event => event.kind === 'textFailed').reason, 'not-ready')
    host.stop()
    ok('a recognizer that is not ready is reported apart from a failure')
  }

  // The audio never comes here any more: the route that used to hand it to the
  // page must be gone, not merely unused.
  {
    const host = await mount()
    assert.equal(
      host.routeOf('/g9n9n-remote/capture'),
      undefined,
      'the page can no longer ask for audio',
    )
    assert.ok(host.routeOf('/g9n9n-remote/text'), 'it asks for words instead')
    host.stop()
    ok('the capture route no longer exists')
  }

  // A click is not a word. Measured on the remote in use: a click carries
  // 30–150 ms of audio and the shortest spoken word carried 540 ms. Sending the
  // click on would cost a recognition round trip that can only come back empty,
  // and a run of them is what keeps the local model busy.
  {
    const host = await mount()
    const page = host.stream('p')
    host.speakFrames(8) // 8 x 30 ms = 240 ms, under the 0.3 s line
    await sleep(120)
    const kinds = page
      .events()
      .filter(event => PRESS_KINDS.includes(event.kind))
      .map(event => event.kind)
    assert.deepEqual(
      kinds,
      ['voice', 'voiceEmpty'],
      'the press ends as empty, not as a recognition',
    )
    assert.equal(host.speech.calls, 0, 'a click never reaches the recognizer')
    assert.equal(
      JSON.parse((await host.post('/g9n9n-remote/text', '?episode=1')).body).ok,
      false,
      'and produces no text to claim',
    )
    host.stop()
    ok('a click is ended as empty instead of being recognized')
  }

  // After a restart the local model is still loading. The press is waited for,
  // not failed: the page is told "waking", then "recognizing", and the words
  // arrive without the user having to press again.
  {
    const host = await mount({ waking: true })
    const page = host.stream('p')
    host.speak()
    await waitFor(() => page.events().some(event => event.kind === 'textReady'), 'the words')
    const phases = page
      .events()
      .filter(event => event.kind === 'transcribing')
      .map(event => event.phase)
    assert.deepEqual(
      phases,
      ['waking', 'recognizing'],
      'the page is told about the wait, then the work',
    )
    assert.equal(host.speech.calls, 1, 'the recording was recognized after the model came up')
    host.stop()
    ok('a loading recognizer is waited for and reported as waking')
  }

  // The same press, long enough to hold a word, still goes to the recognizer:
  // the filter must not eat short dictation.
  {
    const host = await mount()
    const page = host.stream('p')
    host.speakFrames(40) // 40 x 30 ms = 1200 ms
    await waitFor(() => page.events().some(event => event.kind === 'textReady'), 'the words')
    const kinds = page
      .events()
      .filter(event => PRESS_KINDS.includes(event.kind))
      .map(event => event.kind)
    assert.deepEqual(kinds, ['voice', 'transcribing', 'textReady'])
    assert.equal(host.speech.calls, 1)
    assert.equal(JSON.parse((await host.post('/g9n9n-remote/text', '?episode=1')).body).ok, true)
    host.stop()
    ok('a spoken word is still recognized')
  }

  // This firmware emits a phantom press right after a real one, and its stop
  // frame can be lost. The sentence spoken after it must still be recorded and
  // recognized — counting the missing frame is what used to eat that sentence's
  // own stop and leave the badge stuck on "recording".
  {
    const host = await mount()
    const page = host.stream('p')
    host.speakFrames(40, 0x11)
    await waitFor(() => page.events().some(event => event.kind === 'textReady'), 'the first words')
    host.frame(startFrame(0x12)) // the phantom: a start, and no stop ever follows
    await sleep(120)
    host.speakFrames(40, 0x13)
    await waitFor(
      () => page.events().some(event => event.kind === 'textReady' && event.episode === 3),
      'the words after the phantom',
    )
    host.stop()
    ok('a press whose stop never arrives does not swallow the next sentence')
  }
} finally {
  delete process.env.G9N9N_PLATFORM_MODULE
  delete globalThis.__voice
  rmSync(scratch, { recursive: true, force: true })
  rmSync(root, { recursive: true, force: true })
}

console.log(`\n${passed} assertions passed`)
