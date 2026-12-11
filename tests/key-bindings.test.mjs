/**
 * Binding storage: what the user recorded for a key, and what it runs.
 */
import assert from 'node:assert/strict'

const store = new Map()
globalThis.localStorage = {
  getItem: key => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => {
    store.set(key, value)
  },
}

class Stub {
  constructor() {
    this.events = []
  }
  dispatchEvent(event) {
    this.events.push(event)
    return true
  }
}
globalThis.HTMLElement = Stub
globalThis.KeyboardEvent = class {
  constructor(type, init) {
    Object.assign(this, init)
    this.type = type
  }
}

const {
  BINDABLE_KEYS,
  HID_KEYS,
  KEY_DEFAULTS,
  defaultOf,
  dispatchExpression,
  isIgnored,
  loadIgnoredKeys,
  loadKeyBindings,
  saveIgnoredKeys,
  saveKeyBindings,
  withBinding,
  withIgnored,
  triggerOf,
  runBinding,
} = await import('../src/remote/key-bindings.ts')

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
assert.deepEqual([...BINDABLE_KEYS].sort(), [
  'home',
  'input',
  'mute',
  'netflix',
  'power',
  'youtube',
])
ok('six keys are bindable, and they are the ones without fixed meaning')

// 8. Two of them keep working without a recorded combination.
assert.deepEqual(defaultOf('youtube'), { kind: 'action', action: 'backspace' })
assert.deepEqual(defaultOf('netflix'), { kind: 'expression', expression: 'Shift+Enter' })
assert.equal(
  defaultOf('home'),
  undefined,
  'a key without a default stays whoever the user makes it',
)
assert.deepEqual(Object.keys(KEY_DEFAULTS).sort(), ['netflix', 'youtube'])
ok('the two typing keys carry defaults and the rest carry none')

// 9. A recorded combination wins; deleting it leaves the default, which is what
//    makes "remove" mean "restore" rather than "dead key".
let bound = withBinding({}, 'youtube', 'alt+y')
assert.equal(runBinding('youtube', bound), true)
bound = withBinding(bound, 'youtube', '')
assert.equal('youtube' in bound, false, 'the recorded combination is gone')
assert.equal(runBinding('youtube', bound), false, 'and running the binding does nothing')
assert.deepEqual(
  defaultOf('youtube'),
  { kind: 'action', action: 'backspace' },
  'the default is what is left',
)
ok('a recorded combination outranks the default, and deleting it restores the default')

// 10. An expression default is delivered exactly like a binding, Shift included.
const shiftTarget = new Stub()
globalThis.document = { activeElement: shiftTarget }
assert.equal(dispatchExpression('Shift+Enter'), true)
const shiftSent = shiftTarget.events[0]
assert.equal(shiftSent.key, 'Enter')
assert.equal(shiftSent.shiftKey, true)
ok('a default expression dispatches the same combination a binding would')

// 11. An expression the plugin cannot parse is inert, default or not.
assert.equal(dispatchExpression('not a real expression'), false)
ok('an unusable default expression stays inert')

// 12. The pass-through list is the fourteen HID keys; the voice key is not one.
assert.deepEqual([...HID_KEYS].sort(), [
  'back',
  'down',
  'home',
  'input',
  'left',
  'mute',
  'netflix',
  'ok',
  'power',
  'right',
  'up',
  'volume_down',
  'volume_up',
  'youtube',
])
assert.equal(HID_KEYS.includes('voice'), false, 'the voice key is not reported over HID')
ok('the pass-through list covers the fourteen HID keys and no voice key')

// 13. A key can be handed to the system and taken back without losing anything.
assert.deepEqual(loadIgnoredKeys(), [])
let handed = withIgnored([], 'ok', true)
assert.deepEqual(handed, ['ok'])
assert.deepEqual(withIgnored(handed, 'ok', true), ['ok'], 'asking twice changes nothing')
assert.deepEqual(withIgnored(handed, 'ok', false), [], 'taking it back removes it')
assert.equal(isIgnored('ok', handed), true)
assert.equal(isIgnored('back', handed), false)
ok('a key can be handed over and taken back')

// 14. The list survives a reload, and junk in it is dropped rather than trusted.
saveIgnoredKeys(['back', 'left'])
assert.deepEqual(loadIgnoredKeys(), ['back', 'left'])
globalThis.localStorage.setItem('dsh.g9n9n-remote.key-ignored', JSON.stringify(['ok', 7, '']))
assert.deepEqual(loadIgnoredKeys(), ['ok'], 'only key names come back')
globalThis.localStorage.setItem('dsh.g9n9n-remote.key-ignored', '{"nope":true}')
assert.deepEqual(loadIgnoredKeys(), [], 'a value that is not a list reads as nothing')
ok('the pass-through list survives a reload and drops junk')

console.log(`\n${passed} assertions passed`)
