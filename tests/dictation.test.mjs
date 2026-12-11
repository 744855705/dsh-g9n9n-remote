/**
 * The page's end of a dictation: what it takes from the host, in what order, and
 * what it does with the badge.
 *
 * The host is faked at `fetch`, because the two rules this file exists for are
 * both about ordering rather than about the network: the words of several presses
 * have to be claimed one after another so they are inserted in the order they
 * were spoken, and a late answer for an older press must not tear down the badge
 * of the recording that is happening now.
 */
import assert from 'node:assert/strict'
import { createDictation } from '../src/remote/dictation.ts'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/** Let pending promise chains run. */
async function settle(rounds = 8) {
  for (let i = 0; i < rounds; i += 1) await new Promise(resolve => setTimeout(resolve, 0))
}

/**
 * A document that can count the badges appended to it.
 *
 * The indicator is a browser module: it looks its node up by id before mounting,
 * so the stub has to answer that too, otherwise every show would append a second
 * badge and the count would prove nothing.
 */
function makeDocument() {
  const nodes = []
  const element = tag => ({
    tag,
    id: '',
    textContent: '',
    style: {},
    children: [],
    parentElement: null,
    firstElementChild: null,
    lastElementChild: null,
    append(...kids) {
      for (const kid of kids) {
        kid.parentElement = this
        this.children.push(kid)
      }
      this.firstElementChild = this.children[0] ?? null
      this.lastElementChild = this.children[this.children.length - 1] ?? null
    },
    setAttribute(key, value) {
      if (key === 'id') this.id = value
    },
    remove() {
      const at = nodes.indexOf(this)
      if (at >= 0) nodes.splice(at, 1)
    },
  })
  const body = {
    appendChild(node) {
      nodes.push(node)
      node.parentElement = body
    },
  }
  return {
    nodes,
    document: {
      body,
      head: { appendChild() {} },
      createElement: tag => element(tag),
      getElementById: id => nodes.find(node => node.id === id) ?? null,
      activeElement: null,
      querySelector: () => null,
      querySelectorAll: () => [],
    },
  }
}

const { nodes, document: fakeDocument } = makeDocument()
globalThis.document = fakeDocument

/** Where the badge's label is, once one is mounted. */
const label = () => nodes[0]?.children?.[1]?.textContent

/** What one dictation reports. */
function recorder() {
  const notices = []
  const recorded = []
  return {
    notices,
    recorded,
    deps: {
      t: key => key,
      // No field can be resolved without a real DOM; the failure path is what
      // this file needs to observe, and it is reported rather than thrown.
      span: () => null,
      record: (level, key) => {
        recorded.push([level, key])
      },
      notify: (level, key) => {
        notices.push([level, key])
      },
    },
  }
}

/** Answer every claim with the same outcome. */
function answering(reply) {
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push(url)
    const episode = Number(new URL(url, 'http://host').searchParams.get('episode'))
    return reply(episode, init)
  }
  return calls
}

const realFetch = globalThis.fetch

try {
  // The badge follows the newest press, and only the newest press may take it
  // down. A success that belongs to the press before this one must leave it up:
  // otherwise the indicator disappears while the microphone is still recording.
  {
    answering(async episode => ({
      ok: true,
      json: async () => ({ ok: false, reason: 'not-ready' }),
    }))
    const seen = recorder()
    const dictation = createDictation(seen.deps)

    dictation.voice(1)
    assert.equal(nodes.length, 1)
    assert.equal(label(), 'remote_recording')

    dictation.transcribing(1)
    assert.equal(label(), 'remote_transcribing')

    dictation.voice(2)
    assert.equal(nodes.length, 1, 'one badge, updated rather than stacked')
    assert.equal(label(), 'remote_recording')

    dictation.ready(1)
    assert.equal(nodes.length, 1, 'a delayed answer for press 1 leaves press 2 badge alone')
    assert.equal(label(), 'remote_recording')

    dictation.ready(2)
    assert.equal(nodes.length, 0, 'the newest press taking its words down clears the badge')
    dictation.stop()
    await settle()
    ok('the badge follows the newest press')
  }

  // An older press's recognition must not overwrite the badge of a press that is
  // recording right now.
  {
    answering(async () => ({ ok: true, json: async () => ({ ok: false, reason: 'not-ready' }) }))
    const seen = recorder()
    const dictation = createDictation(seen.deps)
    dictation.voice(3)
    dictation.voice(4)
    dictation.transcribing(3)
    assert.equal(label(), 'remote_recording', 'press 4 is recording; press 3 cannot say otherwise')
    dictation.stop()
    await settle()
    ok('an older recognition does not overwrite a newer recording')
  }

  // Waiting for the model and recognizing it are different sentences: the first
  // is a load, the second is a request, and only one of them can be long.
  {
    answering(async () => ({ ok: true, json: async () => ({ ok: false, reason: 'not-ready' }) }))
    const seen = recorder()
    const dictation = createDictation(seen.deps)
    dictation.voice(20)
    dictation.transcribing(20, 'waking')
    assert.equal(label(), 'remote_waking')
    dictation.transcribing(20, 'recognizing')
    assert.equal(label(), 'remote_transcribing')
    dictation.stop()
    await settle()
    ok('a waking recognizer is shown as waking')
  }

  // Claims are made one at a time, in the order the presses happened. Two
  // requests in flight could come back in either order, and the second sentence
  // would then be inserted first.
  {
    const log = []
    globalThis.fetch = async url => {
      const episode = Number(new URL(url, 'http://host').searchParams.get('episode'))
      log.push(`start ${episode}`)
      // The earlier press is the slower one on purpose: a chain that did not
      // serialize would finish press 2 first.
      await new Promise(resolve => setTimeout(resolve, episode === 1 ? 30 : 0))
      log.push(`end ${episode}`)
      return {
        ok: true,
        json: async () => ({
          ok: true,
          episode,
          text: `words ${episode}`,
          seconds: 1,
          reason: 'remote',
        }),
      }
    }
    const seen = recorder()
    const dictation = createDictation(seen.deps)
    dictation.ready(1)
    dictation.ready(2)
    await new Promise(resolve => setTimeout(resolve, 120))
    assert.deepEqual(log, ['start 1', 'end 1', 'start 2', 'end 2'])
    dictation.stop()
    ok('the words of two presses are claimed in the order they were spoken')
  }

  // A repeated "the words are ready" for the same press must not claim twice.
  {
    const calls = answering(async episode => ({
      ok: true,
      json: async () => ({ ok: true, episode, text: 'x', seconds: 1, reason: 'remote' }),
    }))
    const seen = recorder()
    const dictation = createDictation(seen.deps)
    dictation.ready(5)
    dictation.ready(5)
    await settle()
    assert.equal(calls.length, 1, 'the second notice was the same press')
    dictation.stop()
    ok('a repeated ready notice claims once')
  }

  // Nothing waiting for that press is silence: the sentence either went into
  // another page or has aged out, and neither is worth a message.
  {
    answering(async () => ({ ok: true, json: async () => ({ ok: false, reason: 'not-ready' }) }))
    const seen = recorder()
    const dictation = createDictation(seen.deps)
    dictation.ready(6)
    await settle()
    assert.deepEqual(seen.notices, [])
    dictation.stop()
    ok('a press whose text is gone says nothing')
  }

  // A host that cannot be reached is a failure the user can act on.
  {
    answering(async () => ({ ok: false, json: async () => ({}) }))
    const seen = recorder()
    const dictation = createDictation(seen.deps)
    dictation.ready(7)
    await settle()
    assert.deepEqual(seen.notices, [['error', 'remote_dictation_failed']])
    dictation.stop()
    ok('an unreachable host is reported')
  }

  // Each failure the host names has its own sentence, and "no speech" is not an
  // error: a silent press is the ordinary way a word is missed.
  {
    const seen = recorder()
    const dictation = createDictation(seen.deps)
    dictation.failed(8, 'empty')
    assert.deepEqual(seen.notices, [['info', 'remote_mic_empty']])
    dictation.failed(9, 'timeout')
    dictation.failed(10, 'failed')
    dictation.failed(11, 'unavailable')
    dictation.failed(12, 'not-ready')
    assert.deepEqual(seen.notices.slice(1), [
      ['error', 'remote_mic_timeout'],
      ['error', 'speech_failed'],
      ['error', 'speech_missing'],
      ['error', 'speech_not_ready'],
    ])
    assert.deepEqual(seen.recorded, seen.notices, 'diagnostics see what the user sees')
    dictation.stop()
    ok('every failure reason has its own sentence')
  }

  // An empty press takes the badge down with it, the same as a delivered one.
  {
    const seen = recorder()
    const dictation = createDictation(seen.deps)
    dictation.voice(13)
    assert.equal(nodes.length, 1)
    dictation.empty(13)
    assert.equal(nodes.length, 0)
    // A tap, or the empty press this firmware emits after a real one, must not
    // put a message on screen: the user may be reading words that just landed.
    assert.deepEqual(seen.notices, [], 'an empty press says nothing')
    assert.deepEqual(seen.recorded, [['info', 'remote_mic_empty']], 'but diagnostics still keep it')
    dictation.stop()
    ok('an empty press clears its own badge and stays quiet')
  }

  // Teardown takes the badge down and stops answering: a claim that came back
  // after the page went away must not be inserted anywhere.
  {
    const calls = answering(async episode => ({
      ok: true,
      json: async () => ({ ok: true, episode, text: 'late', seconds: 1, reason: 'remote' }),
    }))
    const seen = recorder()
    const dictation = createDictation(seen.deps)
    dictation.voice(14)
    dictation.ready(14)
    dictation.stop()
    assert.equal(nodes.length, 0, 'teardown leaves no badge behind')
    const before = calls.length
    dictation.ready(15)
    await settle()
    assert.equal(calls.length, before, 'a torn-down dictation claims nothing')
    ok('teardown clears the badge and stops claiming')
  }
} finally {
  globalThis.fetch = realFetch
  delete globalThis.document
}

console.log(`\n${passed} assertions passed`)
