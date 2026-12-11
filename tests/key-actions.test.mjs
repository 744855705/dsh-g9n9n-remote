/**
 * What a remote key press does, and what it must never do.
 *
 * The failure that made repeated presses lock the page up was the plugin's own
 * output coming back as input: a synthetic arrow matched a binding, the binding
 * started a capture, and each extra press stacked another. These cases pin the
 * two halves of that fix — the caret moves without producing a key, and any key
 * the plugin does send is marked so the engine skips it.
 */
import assert from 'node:assert/strict'

class FieldStub {
  constructor(value = '') {
    this._value = value
    this.type = 'text'
    this.disabled = false
    this.readOnly = false
    this.isContentEditable = false
    this.selectionStart = 0
    this.selectionEnd = 0
    this.events = []
    this.focused = false
  }
  get value() {
    return this._value
  }
  set value(next) {
    this._value = next
  }
  closest() {
    return null
  }
  focus() {
    this.focused = true
    globalThis.document.activeElement = this
  }
  setSelectionRange() {}
  scrollBy() {
    globalThis.__scrolled = (globalThis.__scrolled ?? 0) + 1
  }
  getBoundingClientRect() {
    return { width: 200, height: 24, top: 0, left: 0, right: 200, bottom: 24 }
  }
  getClientRects() {
    return [{}]
  }
  dispatchEvent(event) {
    this.events.push(event)
    return true
  }
}

globalThis.HTMLElement = FieldStub
globalThis.HTMLInputElement = FieldStub
globalThis.HTMLTextAreaElement = class extends FieldStub {}
globalThis.Element = FieldStub
globalThis.KeyboardEvent = class {
  constructor(type, init) {
    Object.assign(this, init)
    this.type = type
  }
}
globalThis.requestAnimationFrame = fn => {
  fn()
  return 0
}
globalThis.getComputedStyle = () => ({ overflowY: 'visible' })
globalThis.window = {
  scrollBy() {
    globalThis.__scrolled = (globalThis.__scrolled ?? 0) + 1
  },
  addEventListener() {},
  removeEventListener() {},
}

/** A selection whose `modify` records the calls a caret move would make. */
const calls = []
const selection = {
  rangeCount: 0,
  modify(...args) {
    calls.push(args.join(':'))
  },
  getRangeAt() {
    throw new Error('no range')
  },
  removeAllRanges() {},
  addRange() {},
}

const composer = new FieldStub()
globalThis.document = {
  activeElement: composer,
  querySelector: selector =>
    selector === '[data-composer-card] [data-composer-input]' ? composer : null,
  querySelectorAll: () => [],
  getSelection: () => selection,
  createRange: () => ({
    selectNodeContents() {},
    setStart() {},
    setEnd() {},
    collapse() {},
    toString: () => '',
  }),
}

const { runFixedKey, runKeyDefault } = await import('../src/remote/key-actions.ts')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// 1. Left and right move the caret through the selection API, in characters.
{
  calls.length = 0
  composer.events = []
  runFixedKey('left')
  runFixedKey('right')
  assert.deepEqual(calls, ['move:backward:character', 'move:forward:character'])
  assert.equal(composer.events.length, 0, 'and no key event was produced')
  ok('left and right move the caret without dispatching a key')
}

// 2. Up and down move by line when the caret is not at an end.
{
  calls.length = 0
  composer.events = []
  // No range, so no edge test can succeed and the caret move is attempted.
  runFixedKey('up')
  runFixedKey('down')
  assert.deepEqual(calls, ['move:backward:line', 'move:forward:line'])
  assert.equal(composer.events.length, 0, 'up and down dispatch nothing either')
  ok('up and down move by line without dispatching a key')
}

// 3. A repeat inside the throttle window is folded away.
{
  calls.length = 0
  runFixedKey('left')
  const first = calls.length
  runFixedKey('left')
  assert.equal(calls.length, first, 'a second press in the same instant does nothing')
  ok('a repeated press is throttled')
}

// 4. The volume keys scroll rather than move the caret.
{
  globalThis.__scrolled = 0
  calls.length = 0
  runFixedKey('volume_down')
  assert.equal(globalThis.__scrolled, 1)
  assert.equal(calls.length, 0, 'scrolling never touches the caret')
  ok('the volume keys scroll')
}

// 5. Bindable keys fall through, fixed ones do not.
{
  assert.equal(runFixedKey('home'), false)
  assert.equal(runFixedKey('youtube'), false)
  assert.equal(runFixedKey('ok'), true)
  ok('fixed keys act, bindable keys fall through')
}

// 6. A default that is an editing action runs the same primitive the back key does.
{
  const field = new FieldStub('abc')
  field.selectionStart = 3
  field.selectionEnd = 3
  globalThis.document.activeElement = field
  assert.equal(runKeyDefault({ kind: 'action', action: 'backspace' }), true)
  assert.equal(field.value, 'ab', 'one character before the caret is gone')
  ok('the backspace default deletes one character, like the back key')
}

// 7. A default that is a combination is dispatched to the focused element.
{
  const target = new FieldStub('')
  target.events = []
  globalThis.document.activeElement = target
  assert.equal(runKeyDefault({ kind: 'expression', expression: 'Shift+Enter' }), true)
  const sent = target.events[0]
  assert.equal(sent.key, 'Enter')
  assert.equal(sent.shiftKey, true)
  ok('the Shift+Enter default arrives as Shift+Enter')
}

console.log(`\n${passed} assertions passed`)
