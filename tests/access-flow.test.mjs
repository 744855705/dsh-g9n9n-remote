/**
 * The presence rule every access probe starts with.
 *
 * Three answers, three remedies, and the copy belongs to the rule rather than to
 * each platform. The platform only takes over once a single remote is chosen.
 */
import assert from 'node:assert/strict'
import { presenceOf } from '../dist/host/core/access-flow.js'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

const one = [{ address: '30:A1:81:E1:4D:4E' }]
const two = [{ address: '30:A1:81:E1:4D:4E' }, { address: 'AA:BB:CC:DD:EE:FF' }]

// 1. Nothing connected: pair one.
{
  const presence = presenceOf([], null)
  assert.equal(presence.kind, 'none')
  assert.equal(presence.state.detail, 'the remote is not connected')
  assert.equal(presence.state.steps.length, 1)
  ok('nothing connected asks the user to pair a remote')
}

// 2. One connected remote is adopted without asking.
{
  const presence = presenceOf(one, null)
  assert.equal(presence.kind, 'chosen')
  assert.equal(presence.remote.address, '30:A1:81:E1:4D:4E')
  ok('the only connected remote is adopted')
}

// 3. A remembered choice is compared in canonical form.
{
  const presence = presenceOf(one, '30a181e14d4e')
  assert.equal(presence.kind, 'chosen', 'a differently spelled address is the same remote')
  ok('a remembered address is compared in canonical form')
}

// 4. A remembered remote that is gone is reported by name.
{
  const presence = presenceOf(two, 'AA:BB:CC:DD:EE:FF')
  assert.equal(presence.kind, 'chosen', 'the matching one among two is honoured')
  const missing = presenceOf(two, '00:00:00:00:00:00')
  assert.equal(missing.kind, 'missing')
  assert.match(missing.state.detail, /00:00:00:00:00:00/u)
  ok('a remembered remote that is gone is reported by name')
}

// 5. Several connected and none chosen is a question only the user can answer.
{
  const presence = presenceOf(two, null)
  assert.equal(presence.kind, 'ambiguous')
  assert.equal(presence.state.detail, 'more than one remote is connected')
  ok('several remotes and no choice is reported as ambiguous')
}

// 6. An invalid remembered value is not a choice.
{
  const presence = presenceOf(one, 'nonsense')
  assert.equal(presence.kind, 'chosen', 'an unusable value falls back to the only remote')
  ok('an unusable remembered value is not a choice')
}

console.log(`\n${passed} assertions passed`)
