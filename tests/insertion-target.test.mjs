/**
 * Where a remote transcript lands when no field has focus.
 *
 * The remote is used while the user looks at the conversation, not while they
 * are typing in it, so "no caret anywhere" is the normal case rather than an
 * error. These cases pin the order: focus, surface, composer.
 */
import assert from 'node:assert/strict'

class FieldStub {
  constructor(value) {
    this._value = value
    this.isConnected = true
    this.type = 'text'
    this.disabled = false
    this.readOnly = false
    this.isContentEditable = false
    this.selectionStart = value.length
    this.selectionEnd = value.length
    this.events = []
    this.attributes = new Map()
  }
  get value() {
    return this._value
  }
  set value(next) {
    this._value = next
  }
  closest(selector) {
    return this._closest === undefined ? null : this._closest(selector)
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

globalThis.HTMLElement = FieldStub
globalThis.HTMLInputElement = FieldStub
globalThis.HTMLTextAreaElement = class extends FieldStub {}
globalThis.Element = FieldStub

/** The composer input the plugin resolves when nothing else is focused. */
const composer = new FieldStub('')
const composerRoot = new FieldStub('')
composerRoot._closest = selector => (selector === '[data-composer-card]' ? composerRoot : null)
composer._closest = selector => (selector === '[data-composer-card]' ? composerRoot : null)

let active = null
globalThis.document = {
  get activeElement() {
    return active
  },
  querySelector: selector =>
    selector === '[data-composer-card] [data-composer-input]' ? composer : null,
  querySelectorAll: () => [],
  getSelection: () => null,
}

const { liveTarget } = await import('../src/input/insertion.ts')
const { classify, composerField } = await import('../src/input/targets.ts')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// 1. The composer is not a classify target: the floating control must not appear there.
assert.equal(classify(composer), null, 'the composer stays out of classify')
ok('the composer is still excluded from the floating control')

// 2. But it is a valid destination, resolved separately.
assert.deepEqual(composerField(), { element: composer, kind: 'field' })
ok('the composer resolves as a destination')

// 3. With nothing focused at all, words still land in the composer.
active = null
const fallback = liveTarget()
assert.equal(fallback?.element, composer, 'the composer is the last resort')
ok('no focus anywhere still yields the composer')

// 4. Focus wins when it is a real field.
const plain = new FieldStub('draft')
plain._closest = () => null
active = plain
assert.equal(liveTarget()?.element, plain, 'a focused field keeps the words')
ok('a focused field outranks the composer')

// 5. Focus inside the composer is excluded from classify, so the composer fallback
//    supplies the same element — the transcript still lands where the caret is.
active = composer
assert.equal(classify(composer), null, 'classify refuses the composer')
assert.equal(liveTarget()?.element, composer, 'the fallback supplies it anyway')
ok('a caret inside the composer still resolves to the composer')

console.log(`\n${passed} assertions passed`)
