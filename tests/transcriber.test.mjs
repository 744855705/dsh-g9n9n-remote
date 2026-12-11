/**
 * The host's serial transcription queue.
 *
 * The speech service is faked, because what is being tested is the queue's own
 * promises: what it reports when the recognizer is missing, unusable, slow or
 * silent, that two presses are recognized one after the other, and that a session
 * ending silences the answer it was waiting for.
 */
import assert from 'node:assert/strict'
import { Transcriber } from '../host/core/transcriber.ts'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/** Let pending promise chains run. */
async function settle(rounds = 6) {
  for (let i = 0; i < rounds; i += 1) await new Promise(resolve => setTimeout(resolve, 0))
}

/** One finished utterance, as the listener would hand it over. */
const capture = (id, seconds = 1) => ({
  id,
  wav: Uint8Array.from([id, 0, 0, 0]),
  seconds,
  reason: 'remote',
})

/** Records everything reported. */
function recorder() {
  const texts = []
  const failures = []
  const phases = []
  return {
    texts,
    failures,
    phases,
    sink: {
      text: (utterance, value) => {
        texts.push([utterance.id, value])
      },
      failed: (utterance, reason) => {
        failures.push([utterance.id, reason])
      },
      phase: (utterance, phase) => {
        phases.push([utterance.id, phase])
      },
    },
  }
}

// The ordinary path: the recognizer answers, and the words are trimmed before
// anyone sees them.
{
  const seen = recorder()
  const transcriber = new Transcriber(
    () => ({ resolve: () => ({ spec: true }), transcribe: async () => ({ text: '  你好  ' }) }),
    seen.sink,
  )
  transcriber.enqueue(capture(1, 2.5))
  await settle()
  assert.deepEqual(seen.texts, [[1, '你好']])
  assert.deepEqual(seen.failures, [])
  ok('a recognized press reports its words')
}

// No speech service at all: a profile without the plugin. That is a setup
// problem, and the page has a sentence for it.
{
  const seen = recorder()
  const transcriber = new Transcriber(() => undefined, seen.sink)
  transcriber.enqueue(capture(1))
  await settle()
  assert.deepEqual(seen.failures, [[1, 'unavailable']])
  assert.deepEqual(seen.texts, [])
  ok('a missing speech service is reported as unavailable')
}

// A local model that is still loading is waited for, not reported as a failure:
// the page is told it moved to "recognizing" once the model is up, and the wait
// has no duration of its own because a load is not a request.
{
  const seen = recorder()
  let phase = 'loading'
  const prepared = []
  const transcriber = new Transcriber(
    () => ({
      resolve: () => ({}),
      transcribe: async () => ({ text: '醒了' }),
      snapshot: () => ({
        providers: [{ id: 'local', preparation: { phase } }],
        selection: { providerId: 'local' },
      }),
      prepare: id => {
        prepared.push(id)
        phase = 'ready'
      },
    }),
    seen.sink,
  )
  transcriber.enqueue(capture(1), true)
  await new Promise(resolve => setTimeout(resolve, 500))
  assert.deepEqual(prepared, ['local'], 'the recognizer was asked to load')
  assert.deepEqual(seen.phases, [[1, 'recognizing']], 'the page was told it stopped waiting')
  assert.deepEqual(seen.texts, [[1, '醒了']])
  assert.deepEqual(seen.failures, [])
  ok('a loading recognizer is woken and waited for instead of failing')
}

// A recognizer that cannot become usable is reported at once: waiting would only
// leave the badge saying "waking" forever.
{
  const seen = recorder()
  const transcriber = new Transcriber(
    () => ({
      resolve: () => ({}),
      transcribe: async () => ({ text: 'never' }),
      snapshot: () => ({
        providers: [{ id: 'local', preparation: { phase: 'unavailable' } }],
        selection: { providerId: 'local' },
      }),
      prepare: () => {},
    }),
    seen.sink,
  )
  transcriber.enqueue(capture(1))
  await settle()
  assert.deepEqual(seen.failures, [[1, 'not-ready']])
  assert.deepEqual(seen.texts, [])
  assert.deepEqual(seen.phases, [])
  ok('a recognizer that cannot be used is reported without waiting')
}

// A recognizer that is already usable is left alone, and the page is not told
// about a phase it is already showing.
{
  const seen = recorder()
  const prepared = []
  const transcriber = new Transcriber(
    () => ({
      resolve: () => ({}),
      transcribe: async () => ({ text: 'ok' }),
      snapshot: () => ({
        providers: [{ id: 'local', preparation: { phase: 'standby' } }],
        selection: { providerId: 'local' },
      }),
      prepare: id => {
        prepared.push(id)
      },
    }),
    seen.sink,
  )
  transcriber.enqueue(capture(1))
  await settle()
  assert.deepEqual(prepared, [], 'a ready recognizer is not told to load')
  assert.deepEqual(seen.phases, [], 'a press announced as recognizing is not repeated')
  assert.deepEqual(seen.texts, [[1, 'ok']])
  ok('a ready recognizer is used without waking it')
}

// A snapshot that does not name the selected recognizer, or one without a
// preparation block, must not crash the queue: the first version read a field
// that is not there and took the whole host down with it.
{
  const seen = recorder()
  const transcriber = new Transcriber(
    () => ({
      resolve: () => ({}),
      transcribe: async () => ({ text: '兜住了' }),
      // Entries with no `id` at all are what a wrong assumption sees in practice.
      snapshot: () => ({
        providers: [{}, { preparation: { phase: 'waking' } }],
        selection: { providerId: 'local' },
      }),
      prepare: () => {},
    }),
    seen.sink,
  )
  transcriber.enqueue(capture(1))
  await settle()
  assert.deepEqual(seen.texts, [[1, '兜住了']])
  assert.deepEqual(seen.failures, [])
  ok('an unrecognized provider entry does not crash the queue')
}

// Nothing that happens while recognizing may reach the caller: this queue is fed
// from a Bluetooth frame handler, where a throw is a fatal host failure.
{
  const seen = recorder()
  let threw = false
  const sink = {
    ...seen.sink,
    failed: (utterance, reason) => {
      seen.sink.failed(utterance, reason)
      if (!threw) {
        threw = true
        throw new Error('the page stream is gone')
      }
    },
  }
  const transcriber = new Transcriber(
    () => ({
      resolve: () => {
        throw new Error('no provider')
      },
      transcribe: async () => ({ text: 'never' }),
    }),
    sink,
  )
  transcriber.enqueue(capture(1))
  transcriber.enqueue(capture(2))
  await settle(12)
  assert.equal(threw, true, 'the first failure did throw')
  assert.deepEqual(
    seen.failures.map(entry => entry[0]),
    [1, 2],
    'and the queue still took the next press',
  )
  ok('a throwing sink does not stop the queue')
}

// The service exists but has no provider it can use yet. Distinct from missing:
// the user has to configure or wait, not install.
{
  const seen = recorder()
  const transcriber = new Transcriber(
    () => ({
      resolve: () => {
        throw new Error('speech provider is unavailable')
      },
      transcribe: async () => ({ text: 'never' }),
    }),
    seen.sink,
  )
  transcriber.enqueue(capture(1))
  await settle()
  assert.deepEqual(seen.failures, [[1, 'not-ready']])
  ok('a resolver that refuses is reported as not ready')
}

// A recognizer that answers with nothing heard nothing usable, and saying so
// beats inserting an empty string.
{
  const seen = recorder()
  const transcriber = new Transcriber(
    () => ({ resolve: () => ({}), transcribe: async () => ({ text: '   ' }) }),
    seen.sink,
  )
  transcriber.enqueue(capture(1))
  await settle()
  assert.deepEqual(seen.failures, [[1, 'empty']])
  ok('empty recognized text is reported as empty')
}

// Two thrown errors are told apart by the code the service puts on them; the
// rest is a failure the user can only retry.
{
  const seen = recorder()
  const codes = ['service-unavailable', 'invalid-audio', 'service-error', 'rate-limited']
  const transcriber = new Transcriber(
    () => ({
      resolve: () => ({}),
      transcribe: async () => {
        const error = new Error('recognizer says no')
        error.code = codes.shift()
        throw error
      },
    }),
    seen.sink,
  )
  for (let id = 1; id <= 4; id += 1) transcriber.enqueue(capture(id))
  await settle(12)
  assert.deepEqual(seen.failures, [
    [1, 'not-ready'],
    [2, 'failed'],
    [3, 'failed'],
    [4, 'failed'],
  ])
  ok('a not-ready provider is told apart from a failed one')
}

// A recognizer that never answers must not hold the queue forever. The short
// deadline here is the whole reason the timeout is a constructor argument.
{
  const seen = recorder()
  const transcriber = new Transcriber(
    () => ({
      resolve: () => ({}),
      transcribe: (spec, signal) =>
        new Promise((resolve, reject) => {
          signal.addEventListener('abort', () => reject(new Error('aborted')))
        }),
    }),
    seen.sink,
    20,
  )
  transcriber.enqueue(capture(1))
  await new Promise(resolve => setTimeout(resolve, 80))
  assert.deepEqual(seen.failures, [[1, 'timeout']])
  ok('a wedged recognition times out instead of hanging the queue')
}

// The queue is serial and first in first out: the order the words arrive in is
// the order the keys were pressed, which is the only order the user can see.
{
  const seen = recorder()
  const log = []
  const transcriber = new Transcriber(
    () => ({
      resolve: promise => promise,
      transcribe: async spec => {
        const id = spec.audio[0]
        log.push(`start ${id}`)
        // The first press is the slower one: a queue that ran them in parallel
        // would finish the second first.
        await new Promise(resolve => setTimeout(resolve, id === 1 ? 30 : 0))
        log.push(`end ${id}`)
        return { text: `words ${id}` }
      },
    }),
    seen.sink,
  )
  transcriber.enqueue(capture(1))
  transcriber.enqueue(capture(2))
  await new Promise(resolve => setTimeout(resolve, 120))
  assert.deepEqual(log, ['start 1', 'end 1', 'start 2', 'end 2'])
  assert.deepEqual(seen.texts, [
    [1, 'words 1'],
    [2, 'words 2'],
  ])
  ok('two presses are recognized one after the other, in order')
}

// A session ending cancels what is in flight and says nothing about it: the
// page that would have acted on the answer is gone as well. The queue must still
// work afterwards, because the next session starts on the same instance.
{
  const seen = recorder()
  let mode = 'hang'
  const transcriber = new Transcriber(
    () => ({
      resolve: () => ({}),
      transcribe: (spec, signal) =>
        new Promise((resolve, reject) => {
          if (mode === 'hang') signal.addEventListener('abort', () => reject(new Error('aborted')))
          else resolve({ text: 'after' })
        }),
    }),
    seen.sink,
  )
  transcriber.enqueue(capture(1))
  await settle()
  transcriber.clear()
  await settle()
  assert.deepEqual(seen.texts, [], 'the cancelled press reported nothing')
  assert.deepEqual(seen.failures, [], 'not even the abort it threw')

  mode = 'answer'
  transcriber.enqueue(capture(2))
  await settle()
  assert.deepEqual(seen.texts, [[2, 'after']], 'the queue still works after a clear')
  ok('clearing cancels silently and leaves the queue usable')
}

// Queued-but-not-started work is dropped by a clear as well; running it after
// the session ended would insert words into a page that is no longer there.
{
  const seen = recorder()
  const transcriber = new Transcriber(
    () => ({ resolve: () => ({}), transcribe: async () => ({ text: 'late' }) }),
    seen.sink,
  )
  // Enqueue while the queue is busy, then clear before the second one starts.
  transcriber.enqueue(capture(1))
  transcriber.enqueue(capture(2))
  transcriber.clear()
  await settle()
  assert.deepEqual(seen.texts, [])
  assert.deepEqual(seen.failures, [])
  ok('clearing drops what was still queued')
}

console.log(`\n${passed} assertions passed`)
