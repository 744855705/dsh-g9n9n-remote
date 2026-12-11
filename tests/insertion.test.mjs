/**
 * A transcript is appended, and a vanished target must not swallow it.
 */
import assert from 'node:assert/strict'

class FieldStub {
  constructor(value) {
    this._value = value
    this.isConnected = true
    this.type = 'text'
    this.disabled = false
    this.readOnly = false
    this.selectionStart = 0
    this.selectionEnd = 0
    this.events = []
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
  focus() {}
  setSelectionRange() {}
  getBoundingClientRect() {
    return { width: 200, height: 24, top: 0, left: 0, right: 200, bottom: 24 }
  }
  getClientRects() {
    return [{}]
  }
  dispatchEvent(event) {
    this.events.push(event.type)
    return true
  }
}

class EditableStub extends FieldStub {
  constructor() {
    super('')
    this.isContentEditable = true
  }
}

globalThis.HTMLElement = FieldStub
globalThis.HTMLInputElement = FieldStub
globalThis.HTMLTextAreaElement = class extends FieldStub {}
globalThis.Element = FieldStub
globalThis.document = { activeElement: null, querySelector: () => null, querySelectorAll: () => [] }

const { insertTranscript } = await import('../src/input/insertion.ts')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// 1. The captured field still exists: the words land at its caret.
const field = new FieldStub('hello')
field.selectionStart = 5
field.selectionEnd = 5
assert.equal(insertTranscript('world', { element: field, kind: 'field' }), true)
assert.equal(field.value, 'hello world')
ok('a live captured field receives the transcript at its caret')

// 1b. A caret in the middle inserts there, not at the end.
const middle = new FieldStub('say please')
middle.selectionStart = 4
middle.selectionEnd = 4
assert.equal(insertTranscript('it', { element: middle, kind: 'field' }), true)
assert.equal(middle.value, 'say it please')
ok('a caret in the middle inserts exactly there')

// 2. It vanished: the focused field takes it instead.
const captured = new FieldStub('old')
captured.isConnected = false
const focused = new FieldStub('draft')
focused.selectionStart = 5
focused.selectionEnd = 5
document.activeElement = focused
assert.equal(insertTranscript('again', { element: captured, kind: 'field' }), true)
assert.equal(focused.value, 'draft again')
ok('a vanished target falls back to the focused field')

// 3. Nothing can take it: report failure so the caller keeps it pending.
document.activeElement = null
assert.equal(insertTranscript('orphan', null), false)
ok('with no target at all the transcript is reported as uninserted')

console.log('\n3 assertions passed')
