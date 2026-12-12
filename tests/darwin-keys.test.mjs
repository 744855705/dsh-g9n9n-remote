/**
 * The macOS key transport: both paths open at once, neither tearing the other
 * down, and the page told which one actually carried a report.
 *
 * The transport's two real collaborators are replaced here, because the point of
 * this file is what the transport decides, not what IOHID or the log does.
 */
import assert from 'node:assert/strict'
import { openKeys } from '../dist/host/platform/darwin/keys.js'
import { KeySource } from '../dist/host/core/key-source.js'

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/** A native helper stand-in that records what the transport does to it. */
function fakeNative() {
  const state = { stops: 0, emit: null }
  const ended = new Promise(() => {})
  const start = async (mode, args, onMessage) => {
    state.emit = data => onMessage({ event: 'report', data })
    return {
      send() {},
      stop() {
        state.stops += 1
      },
      ended,
    }
  }
  return { state, start }
}

// 1. Six seconds of silence is not evidence of anything: the native path stays,
//    and the log path opens beside it rather than in place of it.
{
  const native = fakeNative()
  const logState = { opened: 0, closed: 0 }
  const openLog = async () => {
    logState.opened += 1
    return {
      path: 'log',
      ended: new Promise(() => {}),
      close() {
        logState.closed += 1
      },
    }
  }
  const seen = { reports: 0, paths: [] }
  const transport = await openKeys(
    '47:54:51:78:68:6E',
    {
      onReport: () => {
        seen.reports += 1
      },
      onPath: path => {
        seen.paths.push(path)
      },
    },
    { startNative: native.start, openLog, profileInstalled: async () => true },
  )
  await sleep(50)
  assert.equal(logState.opened, 1, 'the log path opens beside the native one')
  assert.equal(native.state.stops, 0, 'silence does not tear the native path down')
  native.state.emit('02004100')
  assert.equal(seen.reports, 1)
  assert.deepEqual(seen.paths, ['hid'], 'the page is told the native path carried it')
  transport.close()
  assert.equal(native.state.stops, 1, 'closing the session stops the helper')
  assert.equal(logState.closed, 1, 'and closes the log stream')
  ok('silence never tears the native path down, and closing stops both')
}

// 2. A missing profile is reported only after a recheck, never immediately — a
//    working remote would otherwise be told its reports are being dropped.
{
  const native = fakeNative()
  const seen = { silent: 0 }
  const transport = await openKeys(
    'addr',
    {
      onReport: () => {},
      onSilent: () => {
        seen.silent += 1
      },
    },
    {
      startNative: native.start,
      openLog: async () => {
        throw new Error('must not open without the profile')
      },
      profileInstalled: async () => false,
      recheckMs: 20,
    },
  )
  await sleep(10)
  assert.equal(seen.silent, 0, 'nothing is claimed before a press could have happened')
  assert.equal(native.state.stops, 0)
  await sleep(80)
  assert.ok(seen.silent >= 1, 'after the recheck an empty link with no profile says so')
  transport.close()
  ok('a missing profile is reported only after the recheck, and never stops the native path')
}

// 3. Both paths may carry the same report. The fold makes that cost nothing: an
//    unchanged level snapshot produces no edge, so no key fires twice.
{
  const source = new KeySource()
  const down = Uint8Array.from([0x02, 0x41, 0x00])
  const first = source.accept(down)
  const second = source.accept(Uint8Array.from([0x02, 0x41, 0x00]))
  assert.equal(first.length, 1, 'the first report is one press')
  assert.equal(second.length, 0, 'the same snapshot from the other path is not a second press')
  ok('the same report arriving twice still fires one key')
}

// 4. When only the log carries a report, that is the path the page is told about.
{
  const native = fakeNative()
  let logReport = null
  const seen = { paths: [], reports: 0 }
  const transport = await openKeys(
    'addr',
    {
      onReport: () => {
        seen.reports += 1
      },
      onPath: path => {
        seen.paths.push(path)
      },
    },
    {
      startNative: native.start,
      openLog: async (address, handlers) => {
        logReport = handlers.onReport
        return { path: 'log', ended: new Promise(() => {}), close() {} }
      },
      profileInstalled: async () => true,
    },
  )
  await sleep(20)
  logReport(new Uint8Array([0x02, 0x41, 0x00]))
  assert.deepEqual(seen.paths, ['log'], 'the page is told the log carried it')
  assert.equal(seen.reports, 1)
  transport.close()
  ok('the path the page sees is the one that actually carried the report')
}

console.log(`\n${passed} assertions passed`)
