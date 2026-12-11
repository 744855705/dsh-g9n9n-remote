/**
 * The two recording controls share one listener pair.
 *
 * A press is taken in the capture phase, before the page can act on it: the
 * combination being recorded must not fire the action it configures.
 */
import assert from 'node:assert/strict'

const added = []
const removed = []
globalThis.window = {
  addEventListener: (type, handler, capture) => {
    added.push({ type, handler, capture })
  },
  removeEventListener: (type, handler, capture) => {
    removed.push({ type, handler, capture })
  },
}

const { listenForCapture } = await import('../src/settings/capture.ts')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

const seen = []
const stop = listenForCapture(event => {
  seen.push(event)
})
assert.deepEqual(
  added.map(entry => [entry.type, entry.capture]),
  [
    ['keydown', true],
    ['mousedown', true],
  ],
)
ok('a recording control listens to keys and mouse buttons in the capture phase')

const event = { key: 'A' }
for (const entry of added) entry.handler(event)
assert.deepEqual(seen, [event, event])
ok('both listeners hand the event to the caller')

stop()
assert.deepEqual(
  removed.map(entry => [entry.type, entry.capture]),
  [
    ['keydown', true],
    ['mousedown', true],
  ],
)
ok('stopping removes exactly what was added')

console.log(`\n${passed} assertions passed`)
