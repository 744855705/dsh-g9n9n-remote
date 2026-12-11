/**
 * The shared child lifecycle: spawn, ready, deadline, stderr, end, guard.
 *
 * Every case runs against a real child process that speaks the line protocol, so
 * the framing and the ordering are exercised rather than described.
 */
import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { startChildTransport } from '../dist/host/core/link/child-transport.js'

const scratch = mkdtempSync(join(tmpdir(), 'g9-child-'))
process.on('exit', () => rmSync(scratch, { recursive: true, force: true }))

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/**
 * Write one stand-in script.
 * @param name - file name, so failures name the script they came from.
 * @param body - what it prints.
 */
function script(name, body) {
  const path = join(scratch, name)
  writeFileSync(path, body, 'utf8')
  chmodSync(path, 0o755)
  return path
}

/**
 * Start a transport on one stand-in script.
 * @param path - the script to run.
 * @param options - deadline and hooks.
 */
function start(path, options = {}) {
  return startChildTransport({
    command: process.execPath,
    args: [path],
    label: 'the stand-in helper',
    readyTimeoutMs: 500,
    ...options,
  })
}

/** Await a promise, failing the test rather than hanging. */
async function within(promise, ms, what) {
  return await Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${what} did not happen within ${ms}ms`)), ms),
    ),
  ])
}

// 1. A helper that reports ready is usable, and stopping ends it.
{
  const path = script(
    'ready.mjs',
    [
      'process.stdout.write(JSON.stringify({ event: "ready" }) + "\\n")',
      'setInterval(() => {}, 1000)',
    ].join('\n'),
  )
  const transport = await start(path, { quitCommand: 'quit' })
  assert.equal(transport.send('anything'), true)
  transport.stop()
  await within(transport.ended, 2_000, 'the end after stop')
  ok('a helper that reports ready is usable, and stopping ends it')
}

// 2. An error before ready is why the link cannot open.
{
  const path = script(
    'error-before.mjs',
    'process.stdout.write(JSON.stringify({ event: "error", reason: "no bluetooth" }) + "\\n")',
  )
  await assert.rejects(() => start(path), /no bluetooth/u)
  ok('an error before ready rejects with its reason')
}

// 3. An error after ready is the link ending, not a failed start.
{
  const messages = []
  const path = script(
    'error-after.mjs',
    [
      'process.stdout.write(JSON.stringify({ event: "ready" }) + "\\n")',
      'setTimeout(() => { process.stdout.write(JSON.stringify({ event: "error", reason: "the remote went away" }) + "\\n") }, 30)',
      'setInterval(() => {}, 1000)',
    ].join('\n'),
  )
  const transport = await start(path, { onMessage: message => messages.push(message) })
  await within(transport.ended, 2_000, 'the end after a ready-time error')
  assert.equal(messages.at(-1).reason, 'the remote went away')
  ok('an error after ready ends the stream instead of failing the start')
}

// 4. A helper that never says ready fails on the deadline instead of hanging.
{
  const path = script('silent.mjs', 'setInterval(() => {}, 1000)')
  const started = Date.now()
  await assert.rejects(() => start(path, { readyTimeoutMs: 150 }), /did not become ready/u)
  assert.ok(Date.now() - started < 2_000, 'the deadline is what ended it')
  ok('a helper that never reports ready fails on the deadline')
}

// 5. A helper that dies before ready reports its LAST stderr line.
{
  const path = script(
    'dies.mjs',
    [
      'process.stderr.write("a harmless warning\\n")',
      'process.stderr.write("CoreBluetooth is powered off\\n")',
      'process.exit(1)',
    ].join('\n'),
  )
  await assert.rejects(() => start(path), /CoreBluetooth is powered off/u)
  ok('a helper that exits before ready reports the last stderr line')
}

console.log(`\n${passed} assertions passed`)
