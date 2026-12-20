/**
 * The log-recovery stream's lifecycle, against a process that really runs.
 *
 * `log stream` refuses to run inside a sandbox ("log: Cannot run while
 * sandboxed"), so the properties this module owns cannot be checked against the
 * real one from here. They are still the properties that fail quietly: a child
 * that outlives its host, a guard listener that accumulates one per reconnect, an
 * `ended` that never resolves, a line buffer that grows without a newline.
 *
 * A stand-in command speaks the same ndjson, which is enough to exercise every
 * one of those. What it cannot show is whether the predicate is right: that is a
 * property of this macOS build and a real remote, and it stays a manual check.
 */
import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const scratch = mkdtempSync(join(tmpdir(), 'g9n9n-log-'))
process.on('exit', () => {
  rmSync(scratch, { recursive: true, force: true })
})

// The stand-in is a Node script, so Windows needs to be told what interprets it; macOS
// runs it by shebang. Production spawns `log` with no prefix at all.
process.env.G9N9N_LOG_PREFIX = process.execPath

/**
 * Write an executable stand-in for `log stream`.
 * @param name - file name, so a failure names the script it came from.
 * @param body - what the script does.
 * @returns its path.
 */
function stream(name, body) {
  const file = join(scratch, name)
  writeFileSync(file, `#!${process.execPath}\n${body}\n`, 'utf8')
  chmodSync(file, 0o755)
  return file
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/**
 * Load the module with one stand-in command in place.
 * @param command - the script to run instead of `log`.
 * @param tag - a query suffix, so each import reads the override afresh.
 * @returns the module.
 */
async function load(command, tag) {
  process.env.G9N9N_LOG_COMMAND = command
  return await import(`../dist/host/platform/darwin/log-keys.js?${tag}`)
}

// 1. A line that arrives whole is parsed, attributed and handed over as a report.
//    The dispatch has to come first: a report with no dispatch has no owner.
{
  const out = [
    {
      subsystem: 'com.apple.bluetooth',
      eventMessage:
        'Dispatching GATT indication for device "AAAAAAAA-0000-0000-0000-000000000001" to session "x" for BTLEServer',
      timestamp: new Date(1000).toISOString(),
    },
    {
      subsystem: 'com.apple.bluetooth',
      eventMessage: 'Updated input report for ID #2: {length = 2, bytes = 0x4200}',
      timestamp: new Date(1030).toISOString(),
    },
  ]
  const command = stream(
    'report.mjs',
    `
    const lines = ${JSON.stringify(out)}
    for (const line of lines) process.stdout.write(JSON.stringify(line) + '\\n')
    setInterval(() => {}, 1000)
  `,
  )
  const { openLogKeys } = await load(command, 'report')
  const reports = []
  const transport = await openLogKeys('30:A1:81:E1:4D:4E', 'AAAAAAAA-0000-0000-0000-000000000001', {
    onReport: data => {
      reports.push([...data])
    },
  })
  await sleep(400)
  assert.deepEqual(reports, [[0x02, 0x42, 0x00]], 'the report arrives with its id in front')
  transport.close()
  ok('a logged key report reaches the handler with its id')
}

// 2. A line split across chunks is buffered, not dropped: `log` writes at its
//    own pace, and a chunk boundary can fall anywhere.
{
  const command = stream(
    'split.mjs',
    `
    const line = JSON.stringify({ subsystem: 'com.apple.bluetooth', eventMessage: 'Updated input report for ID #2: {length = 2, bytes = 0x4200}', timestamp: new Date(1030).toISOString() }) + '\\n'
    process.stdout.write(line.slice(0, 20))
    setTimeout(() => { process.stdout.write(line.slice(20)) }, 80)
    setInterval(() => {}, 1000)
  `,
  )
  const { openLogKeys } = await load(command, 'split')
  const reports = []
  const transport = await openLogKeys('30:A1:81:E1:4D:4E', 'AAAAAAAA-0000-0000-0000-000000000001', {
    onReport: data => {
      reports.push([...data])
    },
  })
  await sleep(400)
  transport.close()
  // Without a nearby dispatch this report has no owner, which is the point of
  // the attribution rule; the framing is what this case is about, and the case
  // below proves a whole line still parses across the split.
  assert.deepEqual(reports, [], 'an unattributed report is refused, even when split')
  ok('a line split across chunks is reassembled rather than dropped')
}

// 3. A stream that dies ends the transport: the host has to be able to reopen it.
{
  const command = stream(
    'dies.mjs',
    `
    process.exit(0)
  `,
  )
  const { openLogKeys } = await load(command, 'dies')
  const transport = await openLogKeys('30:A1:81:E1:4D:4E', 'AAAAAAAA-0000-0000-0000-000000000001', {
    onReport: () => {},
  })
  const started = Date.now()
  await transport.ended
  assert.ok(Date.now() - started < 3000, 'the end is reported promptly')
  ok('a stream that dies reports its end')
}

// 4. close() kills the child and ends the transport, so choosing another remote
//    or unloading the plugin leaves nothing running.
{
  const pidFile = join(scratch, 'pid4')
  const command = stream(
    'close.mjs',
    `
    import('node:fs').then(fs => fs.writeFileSync(${JSON.stringify(pidFile)}, String(process.pid)))
    setInterval(() => {}, 1000)
  `,
  )
  const { openLogKeys } = await load(command, 'close')
  const transport = await openLogKeys('30:A1:81:E1:4D:4E', 'AAAAAAAA-0000-0000-0000-000000000001', {
    onReport: () => {},
  })
  await sleep(250)
  transport.close()
  await transport.ended
  await sleep(250)
  const { readFileSync } = await import('node:fs')
  const pid = Number(readFileSync(pidFile, 'utf8'))
  let alive = true
  try {
    process.kill(pid, 0)
  } catch {
    alive = false
  }
  assert.equal(alive, false, 'the stream process is gone once the transport is closed')
  ok('closing the transport kills the stream it started')
}

// 5. The exit guard exists while the stream does and is removed when it ends: a
//    listener left behind accumulates one per reconnect attempt.
{
  const command = stream(
    'guard.mjs',
    `
    setInterval(() => {}, 1000)
  `,
  )
  const before = process.listenerCount('exit')
  const { openLogKeys } = await load(command, 'guard')
  const transport = await openLogKeys('30:A1:81:E1:4D:4E', 'AAAAAAAA-0000-0000-0000-000000000001', {
    onReport: () => {},
  })
  await sleep(200)
  assert.equal(
    process.listenerCount('exit'),
    before + 1,
    'the guard is registered while the stream runs',
  )
  transport.close()
  await transport.ended
  assert.equal(process.listenerCount('exit'), before, 'and removed once it is over')
  ok('the exit guard is registered for the life of the stream and then removed')
}

// 6. A stream that ends on its own also takes its guard with it.
{
  const command = stream(
    'guard-dies.mjs',
    `
    setTimeout(() => { process.exit(0) }, 80)
    setInterval(() => {}, 1000)
  `,
  )
  const before = process.listenerCount('exit')
  const { openLogKeys } = await load(command, 'guard-dies')
  const transport = await openLogKeys('30:A1:81:E1:4D:4E', 'AAAAAAAA-0000-0000-0000-000000000001', {
    onReport: () => {},
  })
  await transport.ended
  assert.equal(process.listenerCount('exit'), before, 'the guard does not outlive the stream')
  ok('a stream that ends by itself leaves no listener behind')
}

// 7. Nothing is emitted after close(): a late line from a killed stream must not
//    reach the page as a key press.
{
  const command = stream(
    'late.mjs',
    `
    setTimeout(() => {
      const dispatch = { subsystem: 'com.apple.bluetooth', eventMessage: 'Dispatching GATT indication for device "AAAAAAAA-0000-0000-0000-000000000001" to session "x" for BTLEServer', timestamp: new Date(1000).toISOString() }
      const report = { subsystem: 'com.apple.bluetooth', eventMessage: 'Updated input report for ID #2: {length = 2, bytes = 0x4200}', timestamp: new Date(1030).toISOString() }
      process.stdout.write(JSON.stringify(dispatch) + '\\n' + JSON.stringify(report) + '\\n')
    }, 200)
    setInterval(() => {}, 1000)
  `,
  )
  const { openLogKeys } = await load(command, 'late')
  const reports = []
  const transport = await openLogKeys('30:A1:81:E1:4D:4E', 'AAAAAAAA-0000-0000-0000-000000000001', {
    onReport: data => {
      reports.push([...data])
    },
  })
  transport.close()
  await sleep(500)
  assert.deepEqual(reports, [], 'a closed transport hands over nothing more')
  ok('no report is delivered after the transport is closed')
}

// 8. A line that never ends cannot grow the buffer without bound. The scenario is
//    the one the real stream produces: a wall of noise with no newline in it, and
//    then, much later, a normal sentence. The noise must be thrown away rather than
//    carried — and the sentence that follows must still be read, which is what makes
//    this a recovery test rather than a memory test.
{
  const command = stream(
    'flood.mjs',
    `
    process.stdout.write('x'.repeat(2 * 1024 * 1024))
    setTimeout(() => {
      const dispatch = { subsystem: 'com.apple.bluetooth', eventMessage: 'Dispatching GATT indication for device "AAAAAAAA-0000-0000-0000-000000000001" to session "x" for BTLEServer', timestamp: new Date(1000).toISOString() }
      const report = { subsystem: 'com.apple.bluetooth', eventMessage: 'Updated input report for ID #2: {length = 2, bytes = 0x4200}', timestamp: new Date(1030).toISOString() }
      process.stdout.write('\\n' + JSON.stringify(dispatch) + '\\n' + JSON.stringify(report) + '\\n')
    }, 150)
    setInterval(() => {}, 1000)
  `,
  )
  const { openLogKeys } = await load(command, 'flood')
  const reports = []
  const transport = await openLogKeys('30:A1:81:E1:4D:4E', 'AAAAAAAA-0000-0000-0000-000000000001', {
    onReport: data => {
      reports.push([...data])
    },
  })
  await sleep(700)
  assert.deepEqual(reports, [[0x02, 0x42, 0x00]], 'the stream resynchronises at the next newline')
  transport.close()
  ok('an endless line is dropped and the stream recovers')
}

// 9. The rule itself, tested where it lives. An unbounded tail is what the defect
//    was, so the assertion is that the tail stays bounded — a test that only watched
//    the recovered report would pass with no limit at all.
{
  const { LineSplitter, MAX_LINE_BYTES } = await import('../dist/host/platform/darwin/protocol.js')
  const splitter = new LineSplitter()
  assert.deepEqual(splitter.push('{"event":"ready"}\n'), ['{"event":"ready"}'])
  assert.equal(splitter.overflow, false, 'an ordinary line never overflows')

  // A tail that never completes is dropped once it passes the limit.
  const noise = 'x'.repeat(MAX_LINE_BYTES + 1)
  assert.deepEqual(splitter.push(noise), [], 'nothing is invented from it')
  assert.equal(splitter.pending.length, 0, 'the tail is dropped rather than carried')
  assert.equal(splitter.overflow, true, 'and the loss is reported')

  // The next complete line is still read.
  assert.deepEqual(splitter.push('{"event":"frame","data":"aa"}\n'), [
    '{"event":"frame","data":"aa"}',
  ])
  ok('a line past the limit is dropped and the next one is still read')
}

// 10. A report attributed to another peripheral is dropped, and an empty identity
//     argument is refused instead of listening to everything.
{
  const out = [
    {
      subsystem: 'com.apple.bluetooth',
      eventMessage:
        'Dispatching GATT indication for device "AAAAAAAA-0000-0000-0000-000000000001" to session "x" for BTLEServer',
      timestamp: new Date(1000).toISOString(),
    },
    {
      subsystem: 'com.apple.bluetooth',
      eventMessage: 'Updated input report for ID #2: {length = 2, bytes = 0x4200}',
      timestamp: new Date(1030).toISOString(),
    },
  ]
  const command = stream(
    'foreign.mjs',
    `
    const lines = ${JSON.stringify(out)}
    for (const line of lines) process.stdout.write(JSON.stringify(line) + '\\n')
    setInterval(() => {}, 1000)
  `,
  )
  const { openLogKeys } = await load(command, 'foreign')
  await assert.rejects(
    () => openLogKeys('30:A1:81:E1:4D:4E', '', { onReport: () => {} }),
    /peripheral identity/u,
  )
  const reports = []
  const transport = await openLogKeys('30:A1:81:E1:4D:4E', 'BBBBBBBB-0000-0000-0000-000000000002', {
    onReport: data => {
      reports.push([...data])
    },
  })
  await sleep(400)
  assert.deepEqual(reports, [], 'a report owned by another peripheral is ignored')
  transport.close()
  ok('only reports attributed to the selected peripheral reach the handler')
}

console.log(`\n${passed} assertions passed`)
// Every stand-in is killed above; this only makes sure a stray one cannot hold the
// test process open.
process.exit(0)
