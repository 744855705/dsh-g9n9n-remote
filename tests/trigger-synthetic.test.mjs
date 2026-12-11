/**
 * The trigger engine must never answer the plugin's own synthetic keys.
 *
 * A remote key that dispatches a shortcut-like key would otherwise match a user
 * binding, run its action, and — when that action captures audio — repeat on the
 * next press. Stacking captures is what made the page stop responding.
 */
import assert from 'node:assert/strict'

const listeners = []
globalThis.window = {
  addEventListener: (type, fn) => {
    listeners.push({ type, fn })
  },
  removeEventListener: () => {},
}

const { startTriggers } = await import('../src/trigger/engine.ts')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/** Build one key event the way a synthetic dispatch would. */
function keyEvent(overrides = {}) {
  return {
    type: 'keydown',
    key: 'Enter',
    code: 'Enter',
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    metaKey: false,
    repeat: false,
    isComposing: false,
    preventDefault() {
      this.defaultPrevented = true
    },
    stopPropagation() {},
    getModifierState: () => false,
    ...overrides,
  }
}

/** Run the registered keydown listener with one event. */
function dispatch(event) {
  const entry = listeners.find(item => item.type === 'keydown')
  entry.fn(event)
}

let fires = 0
const stop = startTriggers([
  {
    triggers: () => [
      { kind: 'key', code: 'Enter', ctrl: false, alt: false, shift: false, meta: false },
    ],
    fire: () => {
      fires += 1
    },
  },
])

// 1. A real key press still matches: the engine has not stopped working.
dispatch(keyEvent())
assert.equal(fires, 1, 'a genuine press fires the binding')
ok('a genuine press still fires its binding')

// 2. The same event carrying the plugin's marker is ignored.
const marked = keyEvent()
Object.defineProperty(marked, 'g9n9nSynthetic', { value: true })
dispatch(marked)
assert.equal(fires, 1, "the plugin's own key is not treated as a press")
ok('a synthetic key is ignored by the engine')

// 3. Another genuine press still works afterwards.
dispatch(keyEvent())
assert.equal(fires, 2, 'ignoring the marker did not wedge the engine')
ok('the engine keeps working after ignoring a synthetic key')

stop()
console.log(`\n${passed} assertions passed`)
