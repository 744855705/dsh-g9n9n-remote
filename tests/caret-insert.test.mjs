/**
 * Where a transcript lands when the caret moved while it was being spoken.
 *
 * The popup case these lock down: dictating into a dialog's field must insert at
 * the caret the person left, not at the end of the value — even though pressing
 * the microphone took focus away from the field.
 */
import assert from 'node:assert/strict'

class FakeInput {
  constructor(value) {
    this._value = value
    this.isConnected = true
    this.type = 'text'
    this.disabled = false
    this.readOnly = false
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
  contains(node) {
    return this._nodes?.has(node) === true
  }
  focus() {
    this.focused = true
  }
  setSelectionRange(start, end) {
    this.selectionStart = start
    this.selectionEnd = end
  }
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

class FakeTextArea extends FakeInput {}
Object.defineProperty(
  FakeTextArea.prototype,
  'value',
  Object.getOwnPropertyDescriptor(FakeInput.prototype, 'value'),
)

class FakeEditor extends FakeInput {
  constructor(text) {
    super('')
    this.text = text
    this.isContentEditable = true
    this.isConnected = true
  }
  get innerText() {
    return this.text
  }
  get textContent() {
    return this.text
  }
}

globalThis.HTMLElement = FakeInput
globalThis.HTMLInputElement = FakeInput
globalThis.HTMLTextAreaElement = FakeTextArea

/** The one selection the page has; an insertion reads it. */
const selection = {
  ranges: [],
  get rangeCount() {
    return this.ranges.length
  },
  getRangeAt(index) {
    return this.ranges[index]
  },
  removeAllRanges() {
    this.ranges = []
  },
  addRange(range) {
    this.ranges = [range]
  },
}

/** A range over string offsets, which is all the editor path needs. */
function makeRange() {
  return {
    startContainer: null,
    startOffset: 0,
    endContainer: null,
    endOffset: 0,
    get collapsed() {
      return this.startOffset === this.endOffset
    },
    setStart(container, offset) {
      this.startContainer = container
      this.startOffset = offset
      return this
    },
    setEnd(container, offset) {
      this.endContainer = container
      this.endOffset = offset
      return this
    },
    selectNodeContents(node) {
      this.startContainer = node
      this.endContainer = node
      this.startOffset = 0
      this.endOffset = node.innerText.length
      return this
    },
    // DOM semantics: collapse(true) goes to the start, collapse(false) to the end.
    collapse(toStart) {
      if (toStart === true) this.endOffset = this.startOffset
      else this.startOffset = this.endOffset
      return this
    },
  }
}

let editor = new FakeEditor('hello world')
/** The microphone button that takes focus away: an element, but never an editable. */
const BUTTON = { isConnected: true }

globalThis.document = {
  activeElement: null,
  querySelector: () => null,
  querySelectorAll: () => [],
  getSelection: () => selection,
  createRange: () => makeRange(),
  execCommand: (_command, _ui, payload) => {
    const range = selection.getRangeAt(0)
    const from = Math.max(0, Math.min(range.startOffset, editor.text.length))
    const to = Math.max(from, Math.min(range.endOffset, editor.text.length))
    editor.text = editor.text.slice(0, from) + payload + editor.text.slice(to)
    return true
  },
}

const { insertText } = await import('../src/input/targets.ts')
const { captureSpan, insertTranscript, liveTarget } = await import('../src/input/insertion.ts')
const { rememberCaret } = await import('../src/input/caret.ts')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// 1. The caret captured at recording start outranks a control that now reports
//    its selection at the end. This is the popup: the microphone took focus, and
//    the control re-rendered while blurred.
{
  const popup = new FakeTextArea('say please')
  popup.selectionStart = popup.value.length
  popup.selectionEnd = popup.value.length
  assert.equal(
    insertText({ element: popup, kind: 'field' }, 'it', { kind: 'field', start: 4, end: 4 }),
    true,
  )
  assert.equal(popup.value, 'say it please')
  ok('the captured caret wins over a control that reports the end')
}

// 2. A captured selection still collapses to its end: never delete the user's text.
{
  const rename = new FakeTextArea('rename me')
  assert.equal(
    insertText({ element: rename, kind: 'field' }, 'new', { kind: 'field', start: 0, end: 9 }),
    true,
  )
  assert.equal(rename.value, 'rename me new')
  ok('a captured selection appends after itself instead of replacing it')
}

// 3. Without a snapshot the live caret is still honoured.
{
  const live = new FakeTextArea('say please')
  live.selectionStart = 4
  live.selectionEnd = 4
  assert.equal(insertText({ element: live, kind: 'field' }, 'it'), true)
  assert.equal(live.value, 'say it please')
  ok('a live caret is used when nothing was captured')
}

// 4. Focus leaves for the microphone; the caret it left is what a snapshot gets.
{
  const field = new FakeTextArea('say please')
  document.activeElement = field
  field.selectionStart = 4
  field.selectionEnd = 4
  assert.equal(rememberCaret(field, 'field'), true)
  document.activeElement = BUTTON
  field.selectionStart = field.value.length
  field.selectionEnd = field.value.length
  const span = captureSpan({ element: field, kind: 'field' })
  assert.deepEqual(span.caret, { kind: 'field', start: 4, end: 4 })
  assert.equal(insertTranscript('it', span), true)
  assert.equal(field.value, 'say it please')
  ok('the caret remembered on the way out is restored after focus moved')
}

// 5. With nothing focused, the field the caret was last in outranks a dialog's
//    first field (and the composer).
{
  const remembered = new FakeTextArea('say please')
  document.activeElement = remembered
  remembered.selectionStart = 4
  remembered.selectionEnd = 4
  assert.equal(rememberCaret(remembered, 'field'), true)
  document.activeElement = BUTTON
  assert.equal(liveTarget()?.element, remembered)
  ok('the last edited field is the target when the microphone holds focus')
}

// 6. An editor's captured caret is put back before the insert.
{
  editor = new FakeEditor('hello world')
  const node = { editor }
  editor._nodes = new Set([node])
  document.activeElement = null
  assert.equal(
    insertText({ element: editor, kind: 'editor' }, 'X', {
      kind: 'editor',
      startContainer: node,
      startOffset: 6,
      endContainer: node,
      endOffset: 6,
    }),
    true,
  )
  assert.equal(editor.text, 'hello Xworld')
  ok('an editor inserts at the captured caret, not at its end')
}

// 7. A captured editor selection collapses to its end, keeping its text.
{
  editor = new FakeEditor('hello world')
  const node = { editor }
  editor._nodes = new Set([node])
  document.activeElement = null
  assert.equal(
    insertText({ element: editor, kind: 'editor' }, 'X', {
      kind: 'editor',
      startContainer: node,
      startOffset: 0,
      endContainer: node,
      endOffset: 5,
    }),
    true,
  )
  assert.equal(editor.text, 'helloX world')
  ok('a captured editor selection is appended after, not replaced')
}

// 8. A snapshot over detached nodes falls back to the end rather than failing.
{
  editor = new FakeEditor('hello')
  const node = { editor }
  editor._nodes = new Set()
  document.activeElement = null
  assert.equal(
    insertText({ element: editor, kind: 'editor' }, '!', {
      kind: 'editor',
      startContainer: node,
      startOffset: 1,
      endContainer: node,
      endOffset: 1,
    }),
    true,
  )
  assert.equal(editor.text, 'hello!')
  ok('a stale editor snapshot falls back to the end')
}

console.log(`\n${passed} assertions passed`)
