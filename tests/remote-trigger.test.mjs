/**
 * One remote dictation: where the words land, and what the user is told.
 */
import assert from 'node:assert/strict'

// The insertion path writes into a real field, so this test supplies just
// enough of a DOM for it: one detached textarea and the event names it uses.
// The inserter writes through the prototype accessor, exactly as it must with
// a controlled React input, so the stub has to expose one.
function fieldLike() {
  return class {
    constructor() { this._value = ''; this.isConnected = true }
    get value() { return this._value }
    set value(next) { this._value = next }
    focus() {}
    setSelectionRange() {}
    dispatchEvent() { this.events = (this.events ?? 0) + 1; return true }
  }
}
globalThis.HTMLTextAreaElement = fieldLike()
globalThis.HTMLInputElement = fieldLike()
globalThis.Event = class { constructor(type) { this.type = type } }
globalThis.document = { activeElement: null, getSelection: () => null }

const { runRemoteDictation } = await import('../src/remote/remote-trigger.ts')

const signal = new AbortController().signal
const field = new HTMLTextAreaElement()
const span = { element: field, kind: 'field' }

/** Replace the global fetch for one test. */
async function withReply(reply, run) {
  const original = globalThis.fetch
  globalThis.fetch = async () => ({ ok: true, json: async () => reply })
  try { return await run() } finally { globalThis.fetch = original }
}

/** A page that records what it was told and where text was asked to go. */
function page(transcript = 'hello', extras = {}) {
  const notices = []
  const written = []
  const recorded = []
  const aborts = []
  return {
    notices,
    written,
    recorded,
    aborts,
    hooks: {
      speech: () => ({ transcribe: async () => ({ text: transcript }) }),
      span: () => span,
      notify: (level, text) => { notices.push([level, text]) },
      say: key => key,
      onRecorded: () => { recorded.push(Date.now()) },
      abort: () => { aborts.push(Date.now()) },
      ...extras,
    },
  }
}

// The transcript reaches the field captured before recording started.
const ok = page()
await withReply({ ok: true, audioBase64: 'AA', seconds: 2, reason: 'remote' }, () =>
  runRemoteDictation(ok.hooks, signal))
assert.equal(ok.notices.length, 0, 'a clean dictation says nothing')
assert.equal(field.value, 'hello', 'and the words land in the captured field')
console.log('ok 1 - a clean dictation inserts without a notice')

// A silent press is the common case and must not look like an error.
const silent = page('   ')
await withReply({ ok: true, audioBase64: 'AA', seconds: 1, reason: 'remote' }, () =>
  runRemoteDictation(silent.hooks, signal))
assert.deepEqual(silent.notices, [['info', 'remote_mic_empty']])
console.log('ok 2 - an empty transcript is reported as info, not an error')

// A stream whose link ended mid-sentence keeps the words but warns that the
// tail may be gone.
const cut = page('hello')
await withReply({ ok: true, audioBase64: 'AA', seconds: 61, reason: 'ended' }, () =>
  runRemoteDictation(cut.hooks, signal))
assert.deepEqual(cut.notices, [['info', 'remote_link_lost']])
console.log('ok 3 - a link that ended is surfaced after the text lands')

// A press whose stop frame arrived late was still recorded whole. Warning about
// a missing tail there would teach the user to distrust a working dictation.
const delayed = page('hello')
await withReply({ ok: true, audioBase64: 'AA', seconds: 2, reason: 'superseded' }, () =>
  runRemoteDictation(delayed.hooks, signal))
assert.deepEqual(delayed.notices, [], 'a late stop frame is not a warning')
console.log('ok 3b - a press that merely waited for its stop frame is not warned about')

// A transport failure is an error, and no text is invented.
const down = page()
globalThis.fetch = async () => { throw new Error('offline') }
const original = globalThis.fetch
try { await runRemoteDictation(down.hooks, signal) } finally { globalThis.fetch = original }
assert.deepEqual(down.notices, [['error', 'remote_mic_unavailable']])
console.log('ok 4 - an unavailable remote is an error with a reason')

// The speech service may not be mounted yet; that is reported, not thrown.
const late = page('hello', { speech: () => null })
await runRemoteDictation(late.hooks, signal)
assert.deepEqual(late.notices, [['error', 'speech_not_ready']])
console.log('ok 5 - a missing speech service is reported, not thrown')

// The recording ends before transcription begins: that boundary is what lets a
// page stop saying "listening" while the recognizer is still thinking.
{
  let duringTranscribe = null
  const order = page('hello', {
    speech: () => ({
      transcribe: async () => { duringTranscribe = order.recorded.length; return { text: 'hi' } },
    }),
  })
  await withReply({ ok: true, audioBase64: 'AA', seconds: 1, reason: 'remote' }, () =>
    runRemoteDictation(order.hooks, signal))
  assert.equal(order.recorded.length, 1, 'the recording boundary fired once')
  assert.equal(duringTranscribe, 1, 'and it fired before the recognizer was asked')
  console.log('ok 6 - the recording boundary fires before transcription')
}

// A failed capture still ends the recording: the remote really did stop.
{
  const failed = page()
  const saved = globalThis.fetch
  globalThis.fetch = async () => { throw new Error('offline') }
  try { await runRemoteDictation(failed.hooks, signal) } finally { globalThis.fetch = saved }
  assert.equal(failed.recorded.length, 1, 'a failed capture still ends the recording')
  console.log('ok 7 - a failed capture still closes the recording phase')
}

console.log('\n7 assertions passed')
