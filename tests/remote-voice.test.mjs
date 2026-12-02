/**
 * The remote dictation path: capture from the host, transcribe officially.
 */
import assert from 'node:assert/strict'
import { describeFailure, dictateFromRemote } from '../src/remote/remote-voice.ts'

const signal = new AbortController().signal

/** Replace fetch for one test and restore it afterwards. */
async function withFetch(reply, run) {
  const original = globalThis.fetch
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => reply,
  })
  try { return await run() } finally { globalThis.fetch = original }
}

const speech = {
  calls: 0,
  async transcribe(request) {
    this.calls += 1
    assert.equal(typeof request.audioBase64, 'string')
    return { text: '  hello  ' }
  },
}

// The happy path trims the transcript and keeps the stop reason for reporting.
const ok = await withFetch({ ok: true, audioBase64: 'AAAA', seconds: 1.5, reason: 'remote' },
  () => dictateFromRemote(speech, signal))
assert.deepEqual(ok, { text: 'hello', seconds: 1.5, stopReason: 'remote' })
console.log('ok 1 - a capture is transcribed and trimmed')

// The recognizer answering with whitespace is a failure, not an empty insert.
const blank = { async transcribe() { return { text: '   ' } } }
const empty = await withFetch({ ok: true, audioBase64: 'AAAA', seconds: 1, reason: 'silence' }, () =>
  dictateFromRemote(blank, signal))
assert.equal(empty, 'empty')
console.log('ok 2 - a blank transcript is reported, never inserted')

// No speech service: the remote path must say so rather than record for nothing.
assert.equal(await dictateFromRemote(null, signal), 'not-ready')
console.log('ok 3 - a missing speech service is refused before recording')

// A host refusal passes through with its reason.
const busy = await withFetch({ ok: false, reason: 'busy' }, () => dictateFromRemote(speech, signal))
assert.equal(busy, 'busy')
console.log('ok 4 - a busy host is reported as busy')

// A transport that throws is a failure, not a rejection.
const original = globalThis.fetch
globalThis.fetch = async () => { throw new Error('offline') }
try {
  assert.equal(await dictateFromRemote(speech, signal), 'unavailable')
} finally { globalThis.fetch = original }
console.log('ok 5 - a thrown fetch is unavailable, not an exception')

assert.equal(describeFailure('empty'), 'remote_mic_empty')
assert.equal(describeFailure('speech-failed'), 'speech_failed')
console.log('ok 6 - every failure has its own message key')

console.log('\n6 assertions passed')
