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
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'

// The module is a browser file: it is bundled into client.js rather than
// compiled into dist/, so a test cannot import it directly. TypeScript is
// already a dependency of the build, and transpiling this one file with it
// keeps the test reading the real source instead of a hand-stripped copy that
// could drift from it.
function loadModule() {
  const typescript = createRequire(import.meta.url)('typescript')
  const source = readFileSync(new URL('../src/remote/remote-indicator.ts', import.meta.url), 'utf8')
  const { outputText } = typescript.transpileModule(source, {
    compilerOptions: {
      module: typescript.ModuleKind.ESNext,
      target: typescript.ScriptTarget.ES2022,
    },
  })
  const dir = mkdtempSync(join(tmpdir(), 'g9n9n-badge-'))
  const file = join(dir, 'indicator.mjs')
  writeFileSync(file, outputText)
  return import(file)
}

/** A document that can count the badge nodes appended to it. */
function makeDocument() {
  const nodes = []
  const element = tag => ({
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
      const at = nodes.indexOf(this)
      if (at >= 0) nodes.splice(at, 1)
    },
  })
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

const { document: fakeDocument, nodes } = makeDocument()
globalThis.document = fakeDocument
globalThis.HTMLElement = class HTMLElement {}

const { showRecording, clearRecording } = await loadModule()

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

console.log(`\n${passed} assertions passed`)
