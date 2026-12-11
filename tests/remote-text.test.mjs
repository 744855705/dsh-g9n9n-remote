/**
 * Claiming one press's text from the host.
 *
 * The two answers a caller must tell apart are pinned here: there is nothing
 * waiting for that press, and the host could not be asked at all. The first is
 * silence, the second is a message.
 */
import assert from 'node:assert/strict'
import { claimText } from '../src/remote/remote-text.ts'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

const realFetch = globalThis.fetch

/** Make the next request answer with one reply. */
function answer(body, { ok = true } = {}) {
  globalThis.fetch = async () => ({ ok, json: async () => body })
}

/** Make the next request fail while parsing. */
function unparsable() {
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => {
      throw new SyntaxError('not json')
    },
  })
}

try {
  // The ordinary path: the host hands over the sentence it was holding.
  {
    const seen = []
    globalThis.fetch = async (url, init) => {
      seen.push([url, init])
      return {
        ok: true,
        json: async () => ({ ok: true, episode: 7, text: '你好', seconds: 2.5, reason: 'remote' }),
      }
    }
    const claimed = await claimText(7)
    assert.deepEqual(claimed, { episode: 7, text: '你好', seconds: 2.5, reason: 'remote' })
    assert.equal(seen.length, 1)
    assert.equal(seen[0][0], '/g9n9n-remote/text?episode=7')
    assert.equal(seen[0][1].method, 'POST', 'claiming is not a read: it takes the text')
    ok('a claim names the press and returns its words')
  }

  // Already taken, or older than the age limit. Both are silence rather than an
  // error, because there is nothing the user could do about either.
  {
    answer({ ok: false, reason: 'not-ready' })
    assert.equal(await claimText(3), 'not-ready')
    ok('a press whose text is gone answers not-ready')
  }

  // A reply that claims success but carries no sentence is treated as nothing
  // being there: inserting `undefined` would be worse than saying nothing.
  {
    answer({ ok: true, episode: 3 })
    assert.equal(await claimText(3), 'not-ready')
    ok('a success reply without text is not handed to the inserter')
  }

  // The route is not mounted, or the host answered an error status.
  {
    answer({ ok: true, episode: 3, text: 'x' }, { ok: false })
    assert.equal(await claimText(3), 'unavailable')
    ok('a non-2xx answer is reported as unreachable')
  }

  // A body that is not JSON means the route is not the one this page expects.
  {
    unparsable()
    assert.equal(await claimText(3), 'unavailable')
    ok('an unreadable reply is reported as unreachable')
  }

  // A thrown fetch is the host being absent altogether, not a failure of some
  // press: the page has a different sentence for it.
  {
    globalThis.fetch = async () => {
      throw new TypeError('fetch failed')
    }
    assert.equal(await claimText(3), 'unavailable')
    ok('a failed request is reported as unreachable')
  }

  // A host that omits the optional fields still produces something insertable.
  {
    answer({ ok: true, episode: 9, text: 'ok' })
    const claimed = await claimText(9)
    assert.deepEqual(claimed, { episode: 9, text: 'ok', seconds: 0, reason: 'remote' })
    ok('missing optional fields fall back instead of failing the claim')
  }
} finally {
  globalThis.fetch = realFetch
}

console.log(`\n${passed} assertions passed`)
