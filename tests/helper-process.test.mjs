/**
 * The helper protocol against a process that really speaks it.
 *
 * The framing rules — ready, ended, error, a death after ready — are the part
 * that breaks silently and the part a test that reads `main.swift` as text can
 * never check. A script stands in for the compiled helper: it prints the same
 * lines, in the same order, and the module under test cannot tell the difference.
 *
 * What is *not* covered here is anything that needs CoreBluetooth: whether a
 * subscription is confirmed before readiness, whether a sleeping remote reports
 * its end. Those are manual checks on a real remote, and claiming otherwise would
 * be the pretend test this file exists to replace.
 */
import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const scratch = mkdtempSync(join(tmpdir(), 'g9n9n-helper-'))
process.on('exit', () => {
  rmSync(scratch, { recursive: true, force: true })
})

// The stand-ins are Node scripts. On macOS a shebang runs them directly; Windows cannot
// do that, so the module is told which program should interpret them. Production spawns
// the compiled helper with no prefix at all.
process.env.G9N9N_HELPER_PREFIX = process.execPath

/**
 * Write an executable stand-in for the helper.
 * @param name - file name, so failures name the script they came from.
 * @param body - what the script does, as a Node program.
 * @returns its path.
 */
function script(name, body) {
  const file = join(scratch, name)
  writeFileSync(file, `#!${process.execPath}\n${body}\n`, 'utf8')
  chmodSync(file, 0o755)
  return file
}

// The module reads the override when it loads, so it has to be set first.
const READY = script(
  'ready.mjs',
  `
  const out = line => process.stdout.write(JSON.stringify(line) + '\\n')
  out({ event: 'ready' })
  process.stdin.setEncoding('utf8')
  process.stdin.on('data', chunk => {
    if (chunk.includes('quit')) out({ event: 'ended', reason: 'quit' })
  })
  setInterval(() => {}, 1000)
`,
)
process.env.G9N9N_HELPER_PATH = READY

const { startHelper, readInputMonitoring, helperProblem, helperPath } =
  await import('../dist/host/platform/darwin/helper-process.js')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

assert.equal(helperPath(), READY, 'the override is what the module spawns')
ok('the helper path is overridable for tests')

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// 1. Ready is ready: the call resolves once the line arrives, not on spawn.
{
  const helper = await startHelper('voice', ['30:A1:81:E1:4D:4E'], () => {})
  assert.equal(typeof helper.send, 'function')
  helper.stop()
  await helper.ended
  ok('the helper is ready when it says so')
}

// 2. A failure before ready is a rejection carrying the helper's own reason,
//    not a twenty-second wait and a generic message.
{
  process.env.G9N9N_HELPER_PATH = script(
    'fail-before-ready.mjs',
    `
    const out = line => process.stdout.write(JSON.stringify(line) + '\\n')
    out({ event: 'error', reason: 'could not subscribe to AB5E0003' })
    setInterval(() => {}, 1000)
  `,
  )
  const module = await import('../dist/host/platform/darwin/helper-process.js?fail-before')
  const started = Date.now()
  await assert.rejects(
    () => module.startHelper('voice', ['30:A1:81:E1:4D:4E'], () => {}),
    /could not subscribe to AB5E0003/u,
    'the reason the helper gave is the reason the caller sees',
  )
  assert.ok(Date.now() - started < 3000, 'and it is reported at once, not on the ready deadline')
  ok('a failure before ready rejects with its reason, well inside the deadline')
}

// 3. A failure *after* ready is the end of the stream, not a silent stop: the
//    caller is told the helper is gone and can reconnect at once. This is the
//    contract a subscription that could not be re-established relies on.
{
  process.env.G9N9N_HELPER_PATH = script(
    'fail-after-ready.mjs',
    `
    const out = line => process.stdout.write(JSON.stringify(line) + '\\n')
    out({ event: 'ready' })
    setTimeout(() => { out({ event: 'error', reason: 'the subscription was lost' }) }, 60)
    setInterval(() => {}, 1000)
  `,
  )
  const module = await import('../dist/host/platform/darwin/helper-process.js?fail-after')
  const messages = []
  let endedReason = null
  const helper = await module.startHelper(
    'voice',
    ['30:A1:81:E1:4D:4E'],
    message => {
      messages.push(message)
    },
    () => {
      endedReason = messages.length
    },
  )
  const started = Date.now()
  await helper.ended
  assert.ok(Date.now() - started < 3000, 'the end is reported at once')
  assert.ok(
    messages.some(m => m.event === 'error'),
    'the reason reached the caller',
  )
  assert.notEqual(endedReason, null, 'and the end callback ran')
  ok('a failure after ready ends the helper promptly and says why')
}

// 4. A recoverable note is passed through and tears nothing down: the helper is
//    retrying a subscription and may still become ready.
{
  process.env.G9N9N_HELPER_PATH = script(
    'retry-then-ready.mjs',
    `
    const out = line => process.stdout.write(JSON.stringify(line) + '\\n')
    out({ event: 'log', reason: 'could not subscribe; retrying' })
    setTimeout(() => { out({ event: 'ready' }) }, 60)
    setInterval(() => {}, 1000)
  `,
  )
  const module = await import('../dist/host/platform/darwin/helper-process.js?retry')
  const messages = []
  const helper = await module.startHelper('voice', ['30:A1:81:E1:4D:4E'], message => {
    messages.push(message)
  })
  assert.ok(
    messages.some(m => m.event === 'log'),
    'the retry note reached the caller',
  )
  helper.stop()
  await helper.ended
  ok('a retry note does not tear the helper down')
}

// 5. A helper that dies before ready rejects with the last thing it printed to
//    stderr: a warning followed by a failure has to report the failure.
{
  process.env.G9N9N_HELPER_PATH = script(
    'die.mjs',
    `
    process.stderr.write('a harmless warning\\n')
    process.stderr.write('CoreBluetooth is powered off\\n')
    process.exit(3)
  `,
  )
  const module = await import('../dist/host/platform/darwin/helper-process.js?die')
  await assert.rejects(
    () => module.startHelper('voice', ['30:A1:81:E1:4D:4E'], () => {}),
    /CoreBluetooth is powered off/u,
    'the last stderr line is the reason, not the first',
  )
  ok('a helper that exits before ready reports its last stderr line')
}

// 6. A helper that ends its link is not a helper that died: `ended` is passed
//    through and the process is kept, because it reconnects by itself.
{
  process.env.G9N9N_HELPER_PATH = script(
    'sleep-wake.mjs',
    `
    const out = line => process.stdout.write(JSON.stringify(line) + '\\n')
    out({ event: 'ready' })
    setTimeout(() => { out({ event: 'ended', reason: 'the remote disconnected' }) }, 60)
    setTimeout(() => { out({ event: 'ready' }) }, 200)
    setInterval(() => {}, 1000)
  `,
  )
  const module = await import('../dist/host/platform/darwin/helper-process.js?sleep')
  const messages = []
  const helper = await module.startHelper('voice', ['30:A1:81:E1:4D:4E'], message => {
    messages.push(message)
  })
  await sleep(320)
  assert.ok(
    messages.some(m => m.event === 'ended'),
    'the end of the link reached the caller',
  )
  assert.ok(
    messages.some(m => m.event === 'ready'),
    'and the recovery that followed it',
  )
  helper.stop()
  await helper.ended
  ok('a link that ends is reported without killing a helper that recovers')
}

// 7. The access probe answers with the state the helper measured, and an
//    unreadable answer is 'unknown' rather than a guess.
{
  process.env.G9N9N_HELPER_PATH = script(
    'access.mjs',
    `
    const out = line => process.stdout.write(JSON.stringify(line) + '\\n')
    out({ event: 'access', inputMonitoring: 'denied' })
  `,
  )
  const module = await import('../dist/host/platform/darwin/helper-process.js?access')
  assert.equal(await module.readInputMonitoring(), 'denied', 'the measured answer is returned')

  process.env.G9N9N_HELPER_PATH = script(
    'access-silent.mjs',
    `
    process.exit(0)
  `,
  )
  const silent = await import('../dist/host/platform/darwin/helper-process.js?access-silent')
  assert.equal(await silent.readInputMonitoring(), 'unknown', 'no answer is unknown, not granted')
  ok('the access probe reports what the helper measured, or unknown')
}

// 8. A missing helper is named as a build problem, never as a remote that went
//    quiet: the two need different fixes.
{
  process.env.G9N9N_HELPER_PATH = join(scratch, 'not-built')
  const module = await import('../dist/host/platform/darwin/helper-process.js?missing')
  const problem = module.helperProblem()
  assert.ok(
    problem !== null && problem.includes('build:helper'),
    'a missing helper says how to build it',
  )
  await assert.rejects(
    () => module.startHelper('keys', ['30:A1:81:E1:4D:4E'], () => {}),
    /build:helper/u,
  )
  assert.equal(
    await module.readInputMonitoring(),
    'unknown',
    'and the probe refuses rather than guessing',
  )
  ok('a missing helper is reported as a build problem')
}

// 10. A helper that writes a line past the limit is reported once, like the
//     log-recovery path: the two streams share one parser, so they must share
//     one observability too. Silence here would look like a helper that simply
//     stopped talking.
{
  process.env.G9N9N_HELPER_PATH = script(
    'flood.mjs',
    `
    const out = line => process.stdout.write(JSON.stringify(line) + '\\n')
    out({ event: 'ready' })
    // The noise has no newline of its own, so it swallows whatever follows it
    // until one arrives. That is exactly the shape a stuck helper produces: a
    // partial write, then the next real message glued onto it.
    setTimeout(() => { process.stdout.write('x'.repeat(2 * 1024 * 1024)) }, 80)
    setTimeout(() => { process.stdout.write('\\n'); out({ event: 'frame', data: 'aa' }) }, 240)
    setInterval(() => {}, 1000)
  `,
  )
  const module = await import('../dist/host/platform/darwin/helper-process.js?flood')
  const messages = []
  const warnings = []
  const original = console.warn
  console.warn = text => {
    warnings.push(String(text))
  }
  try {
    const helper = await module.startHelper('voice', ['30:A1:81:E1:4D:4E'], message => {
      messages.push(message)
    })
    await sleep(500)
    helper.stop()
    await helper.ended
  } finally {
    console.warn = original
  }
  assert.equal(
    warnings.filter(line => line.includes('past the limit')).length,
    1,
    'the loss is reported exactly once',
  )
  assert.ok(
    messages.some(m => m.event === 'frame'),
    'and the stream recovers afterwards',
  )
  ok('a line past the limit is reported once and the stream recovers')
}

console.log(`\n${passed} assertions passed`)
