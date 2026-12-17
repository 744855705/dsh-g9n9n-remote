/**
 * A remote that connects after the host started must still be picked up.
 *
 * The defect this pins: the host resolved the address once, at start-up. When
 * nothing was connected at that moment discovery answered null, the host
 * published "not connected" and returned — and never asked again. A remote
 * switched on a minute later stayed invisible until the process was restarted,
 * and because the voice key is the one key with no system path of its own, the
 * microphone was simply dead with no error anywhere.
 *
 * The test drives the real `apply()` against a fake backend whose discovery
 * starts empty and gains a remote later, which is the only way to tell a retry
 * from a give-up: both publish the same first event.
 *
 * The fake transports carry the whole contract rather than the fields this test
 * happens to read. A key transport without `ended` makes `watchKeys` resolve
 * its wait immediately and spin, which starves the event loop and hangs the run
 * instead of failing it.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

delete process.env.G9N9N_NO_LISTENER

const scratch = mkdtempSync(join(process.cwd(), '.tmp-discovery-retry-'))
let cleanup = () => {}
try {
  // A backend that is empty until the test says otherwise.
  const fake = join(scratch, 'fake-backend.mjs')
  writeFileSync(
    fake,
    `
    const ADDRESS = 'AA:BB:CC:DD:EE:01'
    // Never resolves: the link stays up for the life of the test, which is what
    // keeps the host's loops waiting instead of reconnecting in a tight cycle.
    const forever = () => new Promise(() => {})
    export const state = { connected: false, opens: 0 }
    export function create(platform) {
      return {
        platform,
        // Synchronous on purpose: this is the shape the Linux backend really
        // has (it walks sysfs and answers at once). The host used to call
        // catch() on this value, which only exists on the promise half of the
        // contract — an async stand-in here hid that for a whole release,
        // because the fake was more capable than the implementation.
        list: () => (state.connected
          ? [{ address: ADDRESS, name: 'Chromecast Remote', path: '/dev/fake' }]
          : []),
        choose: async () => (state.connected ? ADDRESS : null),
        access: async () => (state.connected
          ? { state: 'ready' }
          : { state: 'needs', detail: 'the remote is not connected' }),
        openVoice: async () => {
          state.opens += 1
          return { write: () => true, close() {}, ended: forever() }
        },
        openKeys: async () => {
          state.opens += 1
          return { path: '/dev/fake', close() {}, ended: forever() }
        },
      }
    }
  `,
  )
  process.env.G9N9N_PLATFORM_MODULE = fake

  const { apply } = await import('../index.js')
  const root = mkdtempSync(join(scratch, 'profile-'))
  const ctx = {
    profileContext: { dir: root },
    effect: run => {
      cleanup = run() ?? (() => {})
      return cleanup
    },
    webServer: { register: () => () => {} },
  }
  apply(ctx)

  // Let the first resolution happen: empty, so it reports and arms a retry.
  await new Promise(resolve => setTimeout(resolve, 300))
  const fakeModule = await import(pathToFileURL(fake).href)
  assert.equal(fakeModule.state.opens, 0, 'nothing is opened while no remote is connected')
  ok('an empty discovery opens no transport')

  // The remote appears after the host started — the case that was broken.
  fakeModule.state.connected = true
  // The interval is five seconds; wait past one of them.
  await new Promise(resolve => setTimeout(resolve, 6_500))

  assert.ok(
    fakeModule.state.opens > 0,
    'a remote that connects after start-up is opened without restarting the host',
  )
  ok('a remote that appears later is picked up by the retry')
} finally {
  cleanup()
  delete process.env.G9N9N_PLATFORM_MODULE
  rmSync(scratch, { recursive: true, force: true })
}

console.log(`\n${passed} assertions passed`)
// The host holds long-lived timers by design; this test is done watching them.
process.exit(0)
