/**
 * The key device is polled, not streamed.
 *
 * A blocking read on a character device with nothing to say occupies a libuv
 * pool thread until a key is pressed. That is invisible until the host is asked
 * to stop: `process.exit()` cannot settle an outstanding blocking read, so the
 * process hangs with the main thread in `futex_wait` and no signal handler left
 * able to run. The last case here is exactly that regression — a child opens the
 * device, does nothing, and must still be able to exit.
 *
 * A fifo stands in for the device: opening one with `O_NONBLOCK` also returns at
 * once with no writer, and reading it gives `EAGAIN`, which is the same shape.
 */
import assert from 'node:assert/strict'
import { spawnSync, execFileSync } from 'node:child_process'
import {
  closeSync,
  constants,
  mkdtempSync,
  openSync,
  rmSync,
  writeFileSync,
  writeSync,
} from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { takeReports, watchDevice } from '../host/platform/linux/hidraw.ts'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

try {
  // Framing is a pure function, so it is pinned without a device.
  {
    const first = takeReports(Buffer.alloc(0), Buffer.from([1, 2, 3, 4]))
    assert.deepEqual(
      first.reports.map(report => [...report]),
      [[1, 2, 3]],
      'a whole report is taken',
    )
    assert.deepEqual([...first.pending], [4], 'the partial tail is carried, not dropped')
    const second = takeReports(first.pending, Buffer.from([5, 6, 7]))
    assert.deepEqual(
      second.reports.map(report => [...report]),
      [[4, 5, 6]],
      'the carried tail completes',
    )
    assert.deepEqual([...second.pending], [7])
    ok('reports are framed across reads')
  }

  if (process.platform !== 'linux') {
    console.log('ok (skipped) - the fifo cases need Linux')
    console.log(`\n${passed + 1} assertions passed`)
    process.exit(0)
  }

  const scratch = mkdtempSync(join(process.cwd(), '.tmp-hidraw-poll-'))
  const fifo = name => {
    const path = join(scratch, name)
    execFileSync('mkfifo', [path])
    return path
  }

  try {
    // A quiet device is readable and costs nothing; a report that arrives is
    // delivered whole.
    {
      const path = fifo('keys.fifo')
      // A fifo with no writer reads as end-of-file, which a character device
      // never does; holding both ends makes "nothing yet" mean EAGAIN, the way
      // an idle hidraw node behaves.
      const io = openSync(path, constants.O_RDWR)
      const seen = []
      const watch = watchDevice(path, data => {
        seen.push([...data])
      })
      await sleep(60)
      assert.deepEqual(seen, [], 'a quiet device delivers nothing')
      writeSync(io, Buffer.from([2, 4, 0, 2, 0, 0]))
      await sleep(120)
      assert.deepEqual(
        seen,
        [
          [2, 4, 0],
          [2, 0, 0],
        ],
        'two key reports arrive in order',
      )
      watch.close()
      await watch.ended
      closeSync(io)
      ok('a polled device delivers the reports that arrive')
    }

    // The regression: a process that has the device open must still be able to
    // exit. With a blocking read it hangs here forever.
    {
      const path = fifo('exit.fifo')
      const io = openSync(path, constants.O_RDWR)
      const module = fileURLToPath(new URL('../host/platform/linux/hidraw.ts', import.meta.url))
      const probe = join(scratch, 'probe.mjs')
      writeFileSync(
        probe,
        [
          `import { watchDevice } from ${JSON.stringify(module)}`,
          `watchDevice(${JSON.stringify(path)}, () => {})`,
          'setTimeout(() => process.exit(0), 300)',
        ].join('\n'),
      )
      const run = spawnSync(process.execPath, [probe], { timeout: 5_000, encoding: 'utf8' })
      assert.equal(
        run.status,
        0,
        `a host with the key device open can exit (signal ${run.signal ?? 'none'})`,
      )
      closeSync(io)
      ok('a host with the key device open can still exit')
    }

    // Closing stops the watch, and the end signal fires even though nothing was
    // ever read.
    {
      const path = fifo('close.fifo')
      const io = openSync(path, constants.O_RDWR)
      const watch = watchDevice(path, () => {
        throw new Error('a closed watch must not deliver')
      })
      watch.close()
      await Promise.race([
        watch.ended,
        sleep(500).then(() => {
          throw new Error('the end signal never fired')
        }),
      ])
      closeSync(io)
      ok('closing an idle watch ends it at once')
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
} finally {
  console.log(`\n${passed} assertions passed`)
}
