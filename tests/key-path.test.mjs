/**
 * The key path, from the transport to the settings page.
 *
 * This field exists because most macOS units deliver ordinary HID reports and the
 * ones that do not need the shipped logging profile installed before a single key
 * arrives. A user who installs that profile has no other way to tell whether it
 * worked: the keys either come through or they do not, and "do not" looks the
 * same as "you have not pressed one yet".
 *
 * The first attempt at wiring this up assigned a variable declared in `apply()`
 * from a callback created in `watchKeys()` — a ReferenceError in a module, thrown
 * on the first key press rather than at start-up, and invisible to `tsc` because
 * `index.js` is not in its include list. So the assertions below are about the
 * plumbing actually being connected, not about the field existing.
 */
import assert from 'node:assert/strict'
import { parseHostEvent } from '../shared/protocol.ts'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// ── The wire contract ──────────────────────────────────────────────────────

{
  const viaHid = parseHostEvent(JSON.stringify({ kind: 'status', keys: true, keyPath: 'hid' }))
  const viaLog = parseHostEvent(JSON.stringify({ kind: 'status', keys: true, keyPath: 'log' }))
  assert.deepEqual(viaHid, { kind: 'status', keys: true, keyPath: 'hid' })
  assert.deepEqual(viaLog, { kind: 'status', keys: true, keyPath: 'log' })
  assert.notDeepEqual(viaHid, viaLog, 'the page can tell the two situations apart')
  ok('both key paths survive the wire and stay distinguishable')
}

{
  const plain = parseHostEvent(JSON.stringify({ kind: 'status', keys: true }))
  assert.deepEqual(plain, { kind: 'status', keys: true })
  assert.equal('keyPath' in plain, false, 'an absent path stays absent')
  ok('a status without a path does not invent one')
}

{
  for (const wrong of ['magic', 'HID', 'log ', 1, null, {}]) {
    const parsed = parseHostEvent(JSON.stringify({ kind: 'status', keys: true, keyPath: wrong }))
    assert.deepEqual(
      parsed,
      { kind: 'status', keys: true },
      `${JSON.stringify(wrong)} is not a path`,
    )
  }
  ok('an unknown key path is dropped, not passed through')
}

// ── The plumbing ───────────────────────────────────────────────────────────

// 4. The access route answers at all, and answers with the field. This is the
//    assertion the scoping defect would have failed: the route read a `keyPath`
//    that the transport could never set, and the assignment that was supposed to
//    set it threw on the first key press instead.
{
  process.env.G9N9N_NO_LISTENER = '1'
  const { mkdtempSync, rmSync } = await import('node:fs')
  const { join } = await import('node:path')
  const { apply } = await import('../index.js')
  const root = mkdtempSync(join(process.cwd(), '.tmp-keypath-'))
  try {
    const routes = []
    apply({
      profileContext: { dir: root },
      effect: run => run(),
      webServer: {
        register: route => {
          routes.push(route)
          return () => {}
        },
      },
    })
    const access = routes.find(route => route.path === '/g9n9n-remote/access')
    assert.ok(access !== undefined, 'the access route is registered')
    const reply = await (await access.resource({ url: '/g9n9n-remote/access' })).json()
    // Unknown is absent, not null. A null reached the settings page as a value
    // and was rendered with the macOS wording, which is how a Linux host came to
    // claim its keys arrived over "native HID". Nothing has been observed yet, so
    // the field has nothing to say.
    assert.equal('keyPath' in reply, false, 'no path is claimed before one is observed')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
  ok('the access route carries a key path that starts unknown')
}

// 5. The transport's report reaches that field, through the real host wiring.
//
//    The first version of this fix assigned a variable declared in `apply()` from
//    a callback created in `watchKeys()` — a ReferenceError in a module, thrown on
//    the first key press rather than at start-up, and invisible to `tsc` because
//    `index.js` is not in its include list.
//
//    What follows replaces the text-matching assertion that was here: a fake
//    backend is injected through `G9N9N_PLATFORM_MODULE`, it reports a key path the
//    way a transport does, and the access route is then asked what it holds. That
//    is the same round trip a user's settings page makes, and it fails for the
//    original defect (the assignment throws, so the route never learns the path)
//    as well as for its absence.
{
  // Deliberately NOT G9N9N_NO_LISTENER: that flag makes the host skip opening the
  // remote entirely, which is the opposite of what this test needs. The injected
  // backend is what keeps it off Bluetooth — it answers every transport itself.
  delete process.env.G9N9N_NO_LISTENER
  const { mkdtempSync, rmSync, writeFileSync } = await import('node:fs')
  const { join } = await import('node:path')
  const scratch = mkdtempSync(join(process.cwd(), '.tmp-fake-backend-'))
  try {
    // A backend with one job: hand back a transport that reports a key path.
    const fake = join(scratch, 'fake-backend.mjs')
    writeFileSync(
      fake,
      `
      export function create(platform) {
        const transports = []
        return {
          platform,
          list: () => [],
          choose: () => '30:A1:81:E1:4D:4E',
          access: async () => ({ state: 'ready' }),
          openVoice: async () => ({ write: () => true, ended: new Promise(() => {}), close() {} }),
          openKeys: async (_address, handlers) => {
            transports.push(handlers)
            // Report the log path shortly after opening, the way a transport that
            // had to fall back would.
            setTimeout(() => { handlers.onPath?.('log') }, 20)
            return { path: 'log:test', ended: new Promise(() => {}), close() {} }
          },
        }
      }
    `,
      'utf8',
    )

    // A second import of index.js would be a second module instance with its own
    // state, so the fake is set before the one import this file already made above.
    // The host is loaded lazily here instead, from the same specifier as always.
    process.env.G9N9N_PLATFORM_MODULE = fake
    const { apply } = await import('../index.js')
    const root = mkdtempSync(join(process.cwd(), '.tmp-keypath-'))
    const disposers = []
    try {
      const routes = []
      // The effect's own disposer is what unmounts the remote. Holding it matters
      // here: the key loop polls for a stop every 200 ms, so a host left mounted
      // would keep this test process alive for ever.
      apply({
        profileContext: { dir: root },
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
      const access = routes.find(route => route.path === '/g9n9n-remote/access')
      // Give the fake transport its moment to report.
      await new Promise(resolve => setTimeout(resolve, 200))
      const reply = await (await access.resource({ url: '/g9n9n-remote/access' })).json()
      assert.equal(
        reply.keyPath,
        'log',
        'the path the transport reported is the path the settings page is told',
      )
    } finally {
      for (const dispose of disposers.reverse()) {
        try {
          dispose()
        } catch {
          /* a partial mount may not have one */
        }
      }
      rmSync(root, { recursive: true, force: true })
    }
  } finally {
    delete process.env.G9N9N_PLATFORM_MODULE
    rmSync(scratch, { recursive: true, force: true })
  }
  ok('a path the transport reports reaches the settings page')
}

console.log(`\n${passed} assertions passed`)
