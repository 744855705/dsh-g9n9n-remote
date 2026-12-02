/**
 * Which microphone an utterance uses, decided once, from who pressed what.
 */
import assert from 'node:assert/strict'
import { sourceFor } from '../src/voice-source.ts'

assert.equal(sourceFor('remote-key', true), 'remote')
console.log('ok 1 - the remote key uses the remote microphone')

assert.equal(sourceFor('shortcut', true), 'system')
assert.equal(sourceFor('button', true), 'system')
assert.equal(sourceFor('official', true), 'system')
console.log('ok 2 - every local trigger uses the system microphone, even with a remote present')

assert.equal(sourceFor('remote-key', false), 'system')
console.log('ok 3 - a remote key with no transport falls back instead of failing')

console.log('\n3 assertions passed')
