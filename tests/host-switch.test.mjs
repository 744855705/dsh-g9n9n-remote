/**
 * Switching remotes while an earlier connection attempt is still resolving
 * must not let the older attempt start a link afterwards.
 *
 * The fake backend delays the firmware lookup for the first remote; the route
 * then chooses the second remote before that promise settles. This is the exact
 * race that used to leave the old remote's session and key loop running.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'

const A = 'AA:00:00:00:00:01'
const B = 'BB:00:00:00:00:02'
const state = {
  openedVoice: [],
  openedKeys: [],
  closedVoice: [],
  closedKeys: [],
  releaseFirstFirmware: null,
}
globalThis.__g9n9nSwitch = state

const scratch = mkdtempSync(join(tmpdir(), 'g9n9n-switch-'))
let cleanup = () => {}
try {
  const fake = join(scratch, 'backend.mjs')
  writeFileSync(
    fake,
    `
    const A = '${A}'
    const B = '${B}'
    const forever = () => new Promise(() => {})
    export async function create() {
      const state = globalThis.__g9n9nSwitch
      return {
        platform: 'linux',
        list: () => [
          { address: A, name: 'Chromecast Remote', path: '/dev/a' },
          { address: B, name: 'Chromecast Remote', path: '/dev/b' },
        ],
        choose: chosen => {
          if (chosen === null || chosen === undefined) return null
          const wanted = String(chosen).toUpperCase()
          return wanted === A || wanted === B ? wanted : null
        },
        access: async () => ({ state: 'ready' }),
        firmware: address =>
          address === A
            ? new Promise(resolve => { state.releaseFirstFirmware = resolve })
            : Promise.resolve(null),
        openVoice: async (address, handlers) => {
          state.openedVoice.push(address)
          return {
            write: () => true,
            ended: forever(),
            close() {
              state.closedVoice.push(address)
            },
          }
        },
        openKeys: async address => {
          state.openedKeys.push(address)
          return {
            path: address,
            ended: forever(),
            close() {
              state.closedKeys.push(address)
            },
          }
        },
      }
    }
  `,
  )
  process.env.G9N9N_PLATFORM_MODULE = pathToFileURL(fake).href
  delete process.env.G9N9N_NO_LISTENER

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
  let passed = 0
  function ok(name) {
    passed += 1
    console.log(`ok ${passed} - ${name}`)
  }

  const root = mkdtempSync(join(scratch, 'profile-'))
  const configDir = join(root, 'g9n9n-remote')
  const { mkdirSync } = await import('node:fs')
  mkdirSync(configDir, { recursive: true })
  writeFileSync(join(configDir, 'config.json'), JSON.stringify({ remote: A }))

  const { apply } = await import('../index.js')
  const routes = []
  const disposers = []
  apply({
    profileContext: { dir: root },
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
  cleanup = () => {
    for (const dispose of disposers) {
      try {
        dispose?.()
      } catch {}
    }
  }

  // The first connection is held at its firmware lookup.
  for (let attempt = 0; attempt < 200 && state.releaseFirstFirmware === null; attempt += 1) {
    await sleep(5)
  }
  assert.notEqual(state.releaseFirstFirmware, null, 'the first attempt reached firmware lookup')
  assert.deepEqual(state.openedVoice, [], 'nothing is opened while the first lookup is pending')

  const devicesRoute = routes.find(route => route.path === '/g9n9n-remote/devices')
  assert.notEqual(devicesRoute, undefined, 'the device route is registered')
  const body = JSON.stringify({ address: B })
  await new Promise(resolve => {
    const req = {
      method: 'POST',
      url: '/g9n9n-remote/devices',
      headers: { 'content-length': String(Buffer.byteLength(body)) },
      async *[Symbol.asyncIterator]() {
        yield Buffer.from(body)
      },
      destroy() {},
    }
    devicesRoute.handler(req, {
      writeHead() {},
      end() {
        resolve()
      },
    })
  })

  for (let attempt = 0; attempt < 200 && !state.openedVoice.includes(B); attempt += 1) {
    await sleep(5)
  }
  assert.deepEqual(state.openedVoice, [B], 'only the newly selected remote is opened')
  assert.deepEqual(state.openedKeys, [B], 'only its key loop is opened')

  // The cancelled attempt finally settles; it must not start a link for A.
  state.releaseFirstFirmware(null)
  await sleep(100)
  assert.deepEqual(state.openedVoice, [B], 'the old attempt never opens a voice link')
  assert.deepEqual(state.openedKeys, [B], 'the old attempt never opens a key loop')
  const stored = JSON.parse(readFileSync(join(configDir, 'config.json'), 'utf8'))
  assert.equal(stored.remote, B, 'the configuration keeps the explicit choice')
  ok('a cancelled connection attempt cannot start after a switch')

  console.log(`\n${passed} assertions passed`)
} finally {
  cleanup()
  delete process.env.G9N9N_PLATFORM_MODULE
  rmSync(scratch, { recursive: true, force: true })
}
process.exit(0)
