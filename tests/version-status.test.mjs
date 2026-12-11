/**
 * The build-identity comparison: the plugin version names its DSH release.
 */
import assert from 'node:assert/strict'
import { evaluateVersion } from '../src/core/version-status.ts'

const BASIS = { version: '0.2.3-alpha.3', commit: '841f76d' }
const PLUGIN = '0.2.3-alpha.3.0.1'

const same = evaluateVersion(BASIS, PLUGIN, '0.2.3-alpha.3')
assert.deepEqual(same, {
  state: 'match',
  plugin: PLUGIN,
  built: '0.2.3-alpha.3',
  builtCommit: '841f76d',
  running: '0.2.3-alpha.3',
  reason: null,
})
console.log('ok 1 - the release the plugin names is a match')

const moved = evaluateVersion(BASIS, PLUGIN, '0.2.3-alpha.4')
assert.equal(moved.state, 'differs')
assert.match(moved.reason, /alpha\.4/)
assert.equal(moved.built, '0.2.3-alpha.3')
console.log('ok 2 - a newer host is reported as differing, not refused')

const silent = evaluateVersion(BASIS, PLUGIN, null)
assert.equal(silent.state, 'unknown')
assert.match(silent.reason, /no release/)
console.log('ok 3 - a host that publishes no release is unknown')

const empty = evaluateVersion(BASIS, PLUGIN, '')
assert.equal(empty.state, 'unknown')
console.log('ok 4 - an empty release string is unknown, not a mismatch')

const noCommit = evaluateVersion(
  { version: '0.2.3-alpha.3', commit: null },
  PLUGIN,
  '0.2.3-alpha.3',
)
assert.equal(noCommit.state, 'match')
assert.equal(noCommit.builtCommit, null)
console.log('ok 5 - a build outside a checkout still matches')

console.log('\n5 assertions passed')
