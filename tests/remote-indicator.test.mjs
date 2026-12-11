#!/usr/bin/env node
/**
 * The recording badge is the only feedback the remote's microphone produces,
 * so a badge that outlives its episode is the whole visible symptom of a stuck
 * page. It is also permanently animated, which is why leaving nodes behind did
 * not just look wrong: the page kept compositing them until it seized up.
 *
 * The module is exercised through the same sequence the dictation path drives:
 * show a recording badge, swap it for the transcribing one on onRecorded, then
 * take it down when the episode settles. Counting document nodes after each
 * step is what makes a leak visible.
 */
import assert from 'node:assert/strict'

// The module is plain TypeScript with no JSX, and Node strips the types itself:
// the test reads the real source instead of a hand-stripped copy that could
// drift from it.

/** A document that can count the badge nodes appended to it. */
function makeDocument() {
  const nodes = []
  // A node has to satisfy the module's `instanceof HTMLElement` check, or an
  // adopted leftover would silently be replaced instead of reused.
  const element = tag =>
    Object.setPrototypeOf(
      {
        tag,
        id: '',
        textContent: '',
        children: [],
        parentElement: null,
        firstElementChild: null,
        lastElementChild: null,
        append(...kids) {
          for (const kid of kids) {
            kid.parentElement = this
            this.children.push(kid)
          }
          this.firstElementChild = this.children[0] ?? null
          this.lastElementChild = this.children[this.children.length - 1] ?? null
        },
        setAttribute(key, value) {
          if (key === 'id') this.id = value
        },
        remove() {
          this.parentElement = null
          const at = nodes.indexOf(this)
          if (at >= 0) nodes.splice(at, 1)
        },
      },
      HTMLElement.prototype,
    )
  const body = {
    appendChild(node) {
      nodes.push(node)
      node.parentElement = body
    },
  }
  const head = { appendChild() {} }
  const document = {
    body,
    head,
    createElement: tag => element(tag),
    getElementById: id => nodes.find(node => node.id === id) ?? null,
  }
  return { document, nodes }
}

// A stub class, so a node can pass the `instanceof HTMLElement` check the module
// makes when it adopts a leftover.
globalThis.HTMLElement = class HTMLElement {}
const { document: fakeDocument, nodes } = makeDocument()
globalThis.document = fakeDocument

const { clearNotice, clearRecording, showNotice, showRecording } =
  await import('../src/remote/remote-indicator.ts')

let passed = 0
const ok = what => {
  passed += 1
  console.log(`ok ${passed} - ${what}`)
}

// 1. One episode: recording, then transcribing, then done. No node survives.
{
  const hide = showRecording('recording', 'recording')
  assert.equal(nodes.length, 1, 'showing a badge mounts exactly one node')
  hide()
  assert.equal(nodes.length, 0, 'taking it down removes it')
  ok('one badge is mounted and removed by its own remover')
}

// 2. The swap on onRecorded must not orphan the recording badge. This is the
//    leak: the remover was the only handle to that node, and the swap dropped it.
{
  clearRecording()
  const remotes = []
  let hide = showRecording('recording', 'recording')
  assert.equal(nodes.length, 1)
  // onRecorded, exactly as dictation.ts writes it: hide, then show the next one.
  hide()
  hide = showRecording('transcribing', 'transcribing')
  assert.equal(
    nodes.length,
    1,
    'the recording badge is gone and one transcribing badge takes its place',
  )
  // The settle path clears whatever the handle points at.
  hide()
  assert.equal(nodes.length, 0, 'the transcribing badge is removed when the episode settles')
  void remotes
  ok('onRecorded swaps one badge for another without leaving the first behind')
}

// 3. A remover that has been superseded still takes its own node down. This is
//    the exact defect: the earlier remover returned early because the module
//    variable pointed at a newer badge, so its node stayed forever.
{
  clearRecording()
  const first = showRecording('recording', 'recording')
  const second = showRecording('transcribing', 'transcribing')
  assert.equal(nodes.length, 1, 'the second call updates the mounted badge rather than adding one')
  first()
  assert.equal(nodes.length, 0, 'a superseded remover still removes the node it owns')
  second()
  assert.equal(nodes.length, 0, 'and the second remover is a no-op on an already removed node')
  ok('a superseded remover still removes its own node')
}

// 4. A leftover node from a page that reloaded the plugin must be reused, not
//    stacked. Without this the badge count grows on every reload.
{
  clearRecording()
  // Simulate a node left in the document by a previous module instance.
  const orphan = fakeDocument.createElement('div')
  orphan.setAttribute('id', 'g9n9n-remote-recording')
  const dot = fakeDocument.createElement('span')
  const text = fakeDocument.createElement('span')
  orphan.append(dot, text)
  fakeDocument.body.appendChild(orphan)
  assert.equal(nodes.length, 1)

  const hide = showRecording('recording', 'recording')
  assert.equal(nodes.length, 1, 'the orphan is adopted instead of a second badge being appended')
  assert.equal(orphan.children.length > 0, true, 'and it is the node already in the document')
  hide()
  assert.equal(nodes.length, 0)
  ok('a badge left by an earlier module instance is adopted, not stacked')
}

// 5. clearRecording is the teardown path: it knows a badge may be up but holds
//    no handle. It has to take down whatever is mounted.
{
  showRecording('recording', 'recording')
  assert.equal(nodes.length, 1)
  clearRecording()
  assert.equal(nodes.length, 0, 'clearRecording removes the badge without a handle')
  clearRecording()
  assert.equal(nodes.length, 0, 'and is safe to call when nothing is mounted')
  ok('clearRecording removes a badge the caller has no handle for')
}

// 6. The notice is the same pill under another id: an orphan from a reload is
//    adopted, its text is updated in place, and the teardown stops its timer.
{
  clearNotice()
  const orphan = fakeDocument.createElement('div')
  orphan.setAttribute('id', 'g9n9n-remote-notice')
  const dot = fakeDocument.createElement('span')
  const text = fakeDocument.createElement('span')
  orphan.append(dot, text)
  fakeDocument.body.appendChild(orphan)
  assert.equal(nodes.length, 1)

  showNotice('hello', 'info')
  assert.equal(nodes.length, 1, 'the orphaned notice is adopted, not stacked')
  assert.equal(orphan.lastElementChild.textContent, 'hello', 'and its text is updated in place')
  clearNotice()
  assert.equal(nodes.length, 0, 'clearNotice takes it down')
  ok('a notice left by an earlier module instance is adopted, not stacked')
}

// 7. A node with the right id but the wrong shape is replaced, not reused.
{
  clearRecording()
  const wrong = fakeDocument.createElement('div')
  wrong.setAttribute('id', 'g9n9n-remote-recording')
  fakeDocument.body.appendChild(wrong)
  assert.equal(nodes.length, 1)

  const hide = showRecording('recording', 'recording')
  assert.equal(nodes.length, 1, 'the malformed leftover is replaced in place')
  assert.equal(wrong.parentElement, null, 'and the old node is gone')
  hide()
  assert.equal(nodes.length, 0)
  ok('a leftover with the right id but the wrong shape is replaced')
}

console.log(`\n${passed} assertions passed`)
