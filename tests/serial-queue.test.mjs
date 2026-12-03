/**
 * The page's serial queue: one transcript at a time, and no press dropped.
 *
 * The invariant is the whole point — a press that arrives during a transcript
 * was already recorded on the host, so the page must serve it rather than ignore
 * it — and this is where that rule can be checked without a browser.
 */
import assert from 'node:assert/strict'
import { createSerialQueue } from '../src/remote/serial-queue.ts'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

const tick = () => new Promise(resolve => setTimeout(resolve, 0))

// 1. Jobs run one at a time, in the order they were pushed.
{
  const started = []
  let release = () => {}
  const queue = createSerialQueue(async (job) => {
    started.push(job)
    await new Promise((resolve) => { release = resolve })
  })
  queue.push(1)
  queue.push(2)
  queue.push(3)
  assert.deepEqual(started, [1], 'only the first job runs')
  assert.equal(queue.depth, 3, 'the other two are waiting')
  release()
  await tick()
  assert.deepEqual(started, [1, 2], 'the second starts when the first finishes')
  release()
  await tick()
  release()
  await tick()
  assert.deepEqual(started, [1, 2, 3])
  assert.equal(queue.depth, 0)
  ok('jobs run one at a time, in order')
}

// 2. A press that arrives during a transcript is queued, not dropped.
{
  const started = []
  let release = () => {}
  const queue = createSerialQueue(async (job) => {
    started.push(job)
    await new Promise((resolve) => { release = resolve })
  })
  queue.push(1)
  await tick()
  // The user presses the key again while the first transcript is still running.
  queue.push(2)
  assert.deepEqual(started, [1], 'the second press waits')
  release()
  await tick()
  assert.deepEqual(started, [1, 2], 'and is served as soon as the first ends')
  release()
  await tick()
  ok('a press during a transcript is queued, never dropped')
}

// 3. Stopping drops what is waiting and refuses more; the running job finishes.
{
  const started = []
  const finished = []
  let release = () => {}
  const queue = createSerialQueue(async (job) => {
    started.push(job)
    await new Promise((resolve) => { release = resolve })
    finished.push(job)
  })
  queue.push(1)
  queue.push(2)
  await tick()
  queue.stop()
  queue.push(3)
  assert.equal(queue.depth, 1, 'only the running job is left')
  release()
  await tick()
  assert.deepEqual(started, [1], 'the dropped job never starts')
  assert.deepEqual(finished, [1], 'and the running one was allowed to finish')
  ok('stopping clears the queue without abandoning the running job')
}

// 4. A job that fails is reported by itself; the queue keeps going.
{
  const seen = []
  const queue = createSerialQueue(async (job) => {
    seen.push(job)
    if (job === 1) throw new Error('boom')
  })
  queue.push(1)
  queue.push(2)
  await tick()
  assert.deepEqual(seen, [1, 2], 'the failure did not stall the queue')
  assert.equal(queue.depth, 0)
  ok('a failed job does not stall the queue')
}

console.log(`\n${passed} assertions passed`)
