/**
 * Binding storage: what the user recorded for a key, and what it runs.
 */
import assert from 'node:assert/strict'

const store = new Map()
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => { store.set(key, value) },
}

class Stub {
  constructor() { this.events = [] }
  dispatchEvent(event) { this.events.push(event); return true }
}
globalThis.HTMLElement = Stub
globalThis.KeyboardEvent = class {
  constructor(type, init) { Object.assign(this, init); this.type = type }
}

const { BINDABLE_KEYS, loadKeyBindings, saveKeyBindings, withBinding, triggerOf, runBinding } = await import('../src/remote/key-bindings.ts')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// 1. Nothing stored reads as an empty map, not as a crash.
assert.deepEqual(loadKeyBindings(), {})
ok('an empty store reads as no bindings')

// 2. Binding a key stores it, and unbinding removes it entirely.
let bindings = withBinding({}, 'home', 'ctrl+shift+r')
assert.equal(bindings.home, 'ctrl+shift+r')
bindings = withBinding(bindings, 'home', '')
assert.equal('home' in bindings, false, 'an empty expression removes the binding')
ok('a binding can be set and cleared')

// 3. What is saved is what is read back.
saveKeyBindings({ youtube: 'alt+y' })
assert.deepEqual(loadKeyBindings(), { youtube: 'alt+y' })
ok('bindings survive a save and load')

// 4. The stored text parses into a trigger the engine understands.
const trigger = triggerOf('ctrl+shift+r')
assert.equal(trigger?.kind, 'key')
assert.equal(trigger.code, 'KeyR')
assert.equal(trigger.ctrl, true)
assert.equal(trigger.shift, true)
ok('a stored combination parses into a trigger')

// 5. Running a binding delivers the combination to the focused element.
const target = new Stub()
globalThis.document = { activeElement: target }
assert.equal(runBinding('youtube', { youtube: 'alt+y' }), true)
assert.ok(target.events.length > 0, 'an event reached the target')
const sent = target.events[0]
assert.equal(sent.altKey, true, 'the modifier travelled with it')
ok('running a binding dispatches the combination')

// 6. An unbound key does nothing at all.
assert.equal(runBinding('mute', {}), false)
assert.equal(runBinding('mute', { mute: 'not a real expression' }), false)
ok('an unbound or unparsable binding is inert')

// 7. The bindable list covers what the plan promised.
assert.deepEqual([...BINDABLE_KEYS].sort(), ['home', 'input', 'mute', 'netflix', 'power', 'youtube'])
ok('six keys are bindable, and they are the ones without fixed meaning')

console.log(`\n${passed} assertions passed`)
