/**
 * Walking a question card with the remote's keys.
 *
 * The card is a grid: options stack vertically, the custom field sits below
 * them, and the bars of buttons are horizontal. Up and down change row, left
 * and right change column inside a bar, and OK presses what is highlighted.
 */
import assert from 'node:assert/strict'

class Stub {
  constructor(tag = 'DIV', role = null) {
    this.tagName = tag
    this.role = role
    this.attrs = new Map()
    this.style = {}
    this.children = []
    this.clicked = 0
    this.events = []
    this.textContent = ''
    this.disabled = false
    this.isConnected = true
  }
  hasAttribute(name) {
    return name === 'role' ? this.role !== null : this.attrs.has(name)
  }
  getAttribute(name) {
    return this.attrs.get(name) ?? null
  }
  setAttribute(name, value) {
    this.attrs.set(name, value)
  }
  removeAttribute(name) {
    this.attrs.delete(name)
  }
  click() {
    this.clicked += 1
  }
  focus() {}
  dispatchEvent(event) {
    this.events.push(event)
    return true
  }
  closest(selector) {
    if (!selector.includes('role=')) return null
    return this.role === null ? null : this
  }
  querySelectorAll(selector) {
    if (selector === '[role="radio"], [role="checkbox"]') return this.options
    if (selector === 'div, footer') return this.bars
    if (selector.startsWith('[g9n9n-highlight]')) return this.options
    return []
  }
  querySelector(selector) {
    return this.field ?? null
  }
}

globalThis.HTMLElement = Stub
globalThis.KeyboardEvent = class {
  constructor(type, init) {
    Object.assign(this, init)
    this.type = type
  }
}

const optionA = new Stub('DIV', 'radio')
const optionB = new Stub('DIV', 'radio')
const field = new Stub('TEXTAREA')

const prev = new Stub('BUTTON')
const next = new Stub('BUTTON')
const pager = new Stub('DIV')
pager.children = [prev, next]
pager.querySelectorAll = () => []

const skip = new Stub('BUTTON')
skip.textContent = 'Skip'
const submit = new Stub('BUTTON')
submit.textContent = 'Submit'
const footer = new Stub('DIV')
footer.children = [skip, submit]

const card = new Stub('DIV')
card.options = [optionA, optionB]
card.field = field
card.bars = [pager, footer]

globalThis.document = {
  querySelector: selector => (selector === '[data-question-key]' ? card : null),
  querySelectorAll: selector =>
    selector === 'div, footer' || selector.startsWith('[g9n9n-highlight]') ? [] : [],
}

const nav = await import('../src/remote/popup-navigation.ts')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// 1. Rows are the options, then the field, then each bar of buttons.
{
  const rows = nav.rowsOf(card)
  assert.equal(rows.length, 5, 'two options, the field, and two bars')
  assert.equal(rows[0].kind, 'single')
  assert.equal(rows[2].kind, 'single')
  assert.equal(rows[3].kind, 'bar', 'the pager is a bar')
  assert.equal(rows[4].kind, 'bar', 'the footer is a bar')
  console.log('ok 1 - the rows are options, field, then the bars')
}

// 2. Down walks the options, then the field, then the two bars in order.
{
  nav.clearRows(card)
  const seen = []
  for (let i = 0; i < 5; i += 1) {
    nav.moveRow(card, 1)
    seen.push(nav.highlighted(card))
  }
  assert.deepEqual(
    seen,
    [optionA, optionB, field, prev, skip],
    'the walk is options, field, pager, footer',
  )
  console.log('ok 2 - down reaches the pager and the footer in reading order')
}

// 3. Right and left move inside a bar only.
{
  nav.clearRows(card)
  for (let i = 0; i < 5; i += 1) nav.moveRow(card, 1)
  assert.equal(nav.highlighted(card), skip, 'the footer is reached')
  assert.equal(nav.moveColumn(card, 1), true, 'the footer has a second column')
  assert.equal(nav.highlighted(card), submit, 'the column moved to the next button')
  // Moving back up carries the column, which the pager also has, so the
  // highlight lands on its second button rather than resetting to the first.
  nav.moveRow(card, -1)
  assert.equal(nav.onBar(card), true, 'the pager is a bar too')
  assert.equal(nav.highlighted(card), next, 'the column survived the row change')
  console.log('ok 3 - the horizontal keys walk a bar')
}

// 4. A single row has no columns, so the horizontal keys do nothing there.
{
  nav.clearRows(card)
  nav.moveRow(card, 1)
  const before = nav.highlighted(card)
  assert.equal(nav.moveColumn(card, 1), false)
  assert.equal(nav.highlighted(card), before)
  console.log('ok 4 - an option row has no columns')
}

// 5. OK presses a button, and a field is given Return instead.
{
  nav.clearRows(card)
  for (let i = 0; i < 3; i += 1) nav.moveRow(card, 1)
  assert.equal(nav.highlighted(card), field, 'the field is the third row')
  assert.equal(nav.onField(card), true)
  nav.activate(card)
  assert.equal(field.events.length, 1)
  assert.equal(field.events[0].key, 'Enter')

  nav.moveRow(card, 1)
  assert.equal(nav.highlighted(card), prev)
  nav.activate(card)
  assert.equal(prev.clicked, 1, 'the pager button was pressed')
  console.log('ok 5 - OK presses buttons and gives the field Return')
}

// 6. The pager buttons are ordinary rows: OK presses them, and a disabled one
// is left alone because a click on it does nothing anyway.
{
  nav.clearRows(card)
  for (let i = 0; i < 4; i += 1) nav.moveRow(card, 1)
  assert.equal(nav.highlighted(card), prev, 'the pager row is reachable')
  nav.activate(card)
  assert.equal(prev.clicked, 2, 'and pressing it steps back')
  console.log('ok 6 - the pager row is pressed like any other button')
}

// 7. Two cards keep their own places: walking one must not move the other.
{
  nav.clearRows(card)
  // A second card with its own rows, as when a question is replaced by another.
  const other = new Stub('DIV')
  const otherA = new Stub('DIV', 'radio')
  const otherB = new Stub('DIV', 'radio')
  other.options = [otherA, otherB]
  other.field = undefined
  other.bars = []

  nav.clearRows(other)
  nav.moveRow(card, 1)
  nav.moveRow(card, 1)
  assert.equal(nav.highlighted(card), optionB, 'the first card is on its second row')
  nav.moveRow(other, 1)
  assert.equal(nav.highlighted(other), otherA, 'the second card starts at its own first row')
  assert.equal(nav.highlighted(card), optionB, 'and the first card did not move')
  console.log('ok 7 - two cards keep separate positions')
}

console.log(`\n${passed} assertions passed`)
