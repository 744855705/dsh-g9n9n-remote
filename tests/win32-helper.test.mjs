/**
 * The Windows voice and key wrappers over a stand-in helper.
 *
 * They have to attach the selected address to every frame/report, normalize an
 * eight-byte ETW index batch, drop a repeated voice notification, and report
 * which path carried the keys. The fake helper is Node itself, told by the
 * prefix seam, because Windows cannot execute a shebang script directly.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

if (process.platform !== 'win32') {
  console.log('ok - Windows helper protocol tests skipped off Windows')
  process.exit(0)
}

const scratch = mkdtempSync(join(tmpdir(), 'g9n9n-win32-helper-'))
process.on('exit', () => {
  rmSync(scratch, { recursive: true, force: true })
})
const helper = join(scratch, 'fake-helper.cjs')
writeFileSync(
  helper,
  [
    "const readline = require('node:readline')",
    "console.log(JSON.stringify({ event: 'ready' }))",
    "if (process.argv[2] === 'keys') console.log(JSON.stringify(process.argv[4] === 'hid' ? { event: 'report', data: '010700', channel: 'hid' } : { event: 'report', data: '0500000000000000', channel: 'etw' }))",
    'readline.createInterface({ input: process.stdin }).on("line", line => {',
    '  if (line.startsWith("write ")) {',
    "    console.log(JSON.stringify({ event: 'frame', data: '0a01', channel: 'audio' }))",
    "    console.log(JSON.stringify({ event: 'frame', data: '0a01', channel: 'audio' }))",
    '  }',
    '  if (line === "quit") process.exit(0)',
    '})',
  ].join('\n'),
)
process.env.G9N9N_WIN32_HELPER_PATH = helper
process.env.G9N9N_WIN32_HELPER_PREFIX = process.execPath

const { openVoice } = await import('../dist/host/platform/win32/voice.js')
const { openKeys } = await import('../dist/host/platform/win32/keys.js')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}
const waitFor = async (predicate, timeoutMs = 3000) => {
  const until = Date.now() + timeoutMs
  while (!predicate() && Date.now() < until) {
    await new Promise(resolve => setTimeout(resolve, 20))
  }
  assert.ok(predicate(), 'the condition was reached before the deadline')
}

// 1. Voice frames carry the selected address and channel; a duplicate within
// the dedupe window is forwarded once; close ends the transport.
{
  const address = '47:54:51:78:71:43'
  const frames = []
  const voice = await openVoice(address, {
    onFrame: (data, source) => frames.push({ data: [...data], source }),
  })
  assert.equal(voice.write(Uint8Array.from([0x01, 0x02])), true)
  await waitFor(() => frames.length > 0)
  await new Promise(resolve => setTimeout(resolve, 60))
  assert.equal(frames.length, 1)
  assert.deepEqual(frames[0].data, [0x0a, 0x01])
  assert.deepEqual(frames[0].source, { address, channel: 'win32-audio' })
  voice.close()
  await voice.ended
  assert.equal(voice.write(Uint8Array.from([0x01])), false)
  ok('voice frames are deduplicated, attributed to the selected remote, and end on close')
}

// 2. A key report from the stand-in as eight bytes arrives as a report-1 body
// the shared decoder reads, with the address and the etw path recorded.
{
  const address = '47:54:51:78:71:43'
  const reports = []
  let path = null
  const keys = await openKeys(
    address,
    {
      onReport: (data, source) => reports.push({ data: [...data], source }),
      onPath: value => {
        path = value
      },
    },
    { firmware: async () => '26.2', waitForBinding: async () => 0x0200 },
  )
  await waitFor(() => reports.length > 0)
  assert.deepEqual(reports[0].data, [0x01, 0x05, 0x00])
  assert.deepEqual(reports[0].source, { address, channel: 'win32-etw' })
  assert.equal(path, 'etw')
  assert.equal(keys.path, `win32:${address}`)
  keys.close()
  await keys.ended
  ok('key reports are normalized and attributed to the selected remote as the etw path')
}

// 3. A report from the direct HID path is forwarded as-is and announces `hid`,
// not the ETW path.
{
  const address = '70:4F:08:22:05:30'
  const reports = []
  let path = null
  const keys = await openKeys(
    address,
    {
      onReport: (data, source) => reports.push({ data: [...data], source }),
      onPath: value => {
        path = value
      },
    },
    { firmware: async () => '26.5' },
  )
  await waitFor(() => reports.length > 0)
  assert.deepEqual(reports[0].data, [0x01, 0x07, 0x00])
  assert.deepEqual(reports[0].source, { address, channel: 'win32-hid' })
  assert.equal(path, 'hid')
  keys.close()
  await keys.ended
  ok('direct HID reports are forwarded unchanged and announce the hid path')
}

console.log(`\n${passed} assertions passed`)
