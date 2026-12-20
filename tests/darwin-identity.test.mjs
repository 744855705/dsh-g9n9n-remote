/**
 * macOS identity resolution and voice binding against stand-in helpers.
 *
 * The transport behavior cannot be observed from a source-text check: a helper
 * stand-in speaks the same line protocol and lets the host's binding, source
 * filtering and fail-closed paths be exercised without a Bluetooth radio.
 */
import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const scratch = mkdtempSync(join(tmpdir(), 'g9n9n-identity-'))
process.on('exit', () => {
  rmSync(scratch, { recursive: true, force: true })
})

process.env.G9N9N_HELPER_PREFIX = process.execPath

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

const helper = join(scratch, 'helper.mjs')
writeFileSync(
  helper,
  `#!${process.execPath}
const out = line => process.stdout.write(JSON.stringify(line) + '\\n')
const [mode, address, peripheral] = process.argv.slice(2)
const scenario = process.env.G9N9N_FAKE_HELPER_SCENARIO || 'ok'
if (mode === 'identity') {
  if (address === '30:A1:81:E1:4D:4E') {
    out({ event: 'identity', address, peripheral: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' })
  } else if (address === '30:A1:81:E1:4D:4F') {
    out({ event: 'identity', address, peripheral: '' })
  } else {
    out({ event: 'error', reason: 'no identity for ' + address })
  }
  process.exit(0)
}
if (mode === 'voice') {
  process.stdin.setEncoding('utf8')
  process.stdin.on('data', chunk => { if (chunk.includes('quit')) process.exit(0) })
  if (scenario === 'wrong-bound') {
    out({ event: 'bound', address, peripheral: '00000000-0000-0000-0000-000000000000' })
    out({ event: 'ready' })
    setInterval(() => {}, 1000)
  } else {
    out({ event: 'bound', address, peripheral })
    out({ event: 'ready' })
    if (scenario === 'frame' || scenario === 'foreign-frame') {
      setTimeout(() => {
        if (scenario === 'foreign-frame') {
          out({ event: 'frame', data: '01', channel: 'ch', address: '70:4F:08:22:16:E5', peripheral: '00000000-0000-0000-0000-000000000000' })
        }
        out({ event: 'frame', data: '02', channel: 'ch', address, peripheral })
      }, 30)
    }
    setInterval(() => {}, 1000)
  }
}
`,
  'utf8',
)
chmodSync(helper, 0o755)
process.env.G9N9N_HELPER_PATH = helper

const { resolveRemotePeripheral } = await import('../dist/host/platform/darwin/helper-process.js')
const { openAtvv } = await import('../dist/host/platform/darwin/voice.js')

// 1. A connected address resolves to its upper-case CoreBluetooth UUID.
assert.equal(
  await resolveRemotePeripheral('30:A1:81:E1:4D:4E'),
  'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
)
ok('the selected address resolves through the helper to its peripheral UUID')

// 2. Missing or empty identities are errors, not a reason to guess.
await assert.rejects(
  () => resolveRemotePeripheral('AA:BB:CC:DD:EE:FF'),
  /no identity for AA:BB:CC:DD:EE:FF/u,
)
await assert.rejects(
  () => resolveRemotePeripheral('30:A1:81:E1:4D:4F'),
  /no CoreBluetooth identity/u,
)
ok('missing or empty identities fail closed')

// 3. A bound voice link forwards frames attributed to the selected remote.
{
  process.env.G9N9N_FAKE_HELPER_SCENARIO = 'frame'
  const frames = []
  const transport = await openAtvv('30:A1:81:E1:4D:4E', 'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE', {
    onFrame: (data, source) => {
      frames.push({ data: [...data], source })
    },
  })
  await sleep(100)
  assert.equal(frames.length, 1, 'the matching frame reaches the handler')
  assert.equal(frames[0].data[0], 0x02)
  assert.equal(frames[0].source.address, '30:A1:81:E1:4D:4E')
  transport.close()
  ok('a bound voice stream delivers frames with the selected source')
}

// 4. A helper that binds another peripheral is rejected before it can stream.
{
  process.env.G9N9N_FAKE_HELPER_SCENARIO = 'wrong-bound'
  await assert.rejects(
    () =>
      openAtvv('30:A1:81:E1:4D:4E', 'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE', {
        onFrame: () => {},
      }),
    /bound another remote/u,
  )
  ok('a helper bound to another peripheral is refused')
}

// 5. Frames carrying another source are dropped even inside a matching bound link.
{
  process.env.G9N9N_FAKE_HELPER_SCENARIO = 'foreign-frame'
  const frames = []
  const transport = await openAtvv('30:A1:81:E1:4D:4E', 'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE', {
    onFrame: (data, source) => {
      frames.push({ data: [...data], source })
    },
  })
  await sleep(100)
  assert.equal(frames.length, 1, 'only the matching source is delivered')
  assert.equal(frames[0].data[0], 0x02)
  assert.equal(frames[0].source.address, '30:A1:81:E1:4D:4E')
  transport.close()
  ok('a frame attributed to another remote is dropped')
}

console.log(`\n${passed} assertions passed`)
process.exit(0)
