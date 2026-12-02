/**
 * The recording badge, and the two ways it used to become permanent.
 *
 * The badge is the only sign that the remote is listening, so a badge that stays
 * up after the recording ends is worse than no badge at all: it claims work that
 * is not happening. These cases pin the two properties that keep it honest —
 * showing twice updates rather than stacks, and a remover clears the badge that
 * was on screen.
 */
import assert from 'node:assert/strict'

class Node_ {
  constructor(tag) {
    this.tagName = tag
    this.children = []
    this.attributes = new Map()
    this.textContent = ''
    this.parentElement = null
    this.removed = false
  }
  setAttribute(name, value) { this.attributes.set(name, value) }
  getAttribute(name) { return this.attributes.get(name) ?? null }
  append(...nodes) { for (const child of nodes) { child.parentElement = this; this.children.push(child) } }
  appendChild(child) { this.append(child); return child }
  remove() {
    this.removed = true
    if (this.parentElement !== null) {
      const at = this.parentElement.children.indexOf(this)
      if (at !== -1) this.parentElement.children.splice(at, 1)
    }
  }
}

const head = new Node_('head')
const body = new Node_('body')

globalThis.document = {
  head,
  body,
  getElementById(id) {
    const walk = (node) => {
      if (node.attributes.get('id') === id) return node
      for (const child of node.children) { const hit = walk(child); if (hit !== null) return hit }
      return null
    }
    return walk(body) ?? walk(head)
  },
  createElement(tag) { return new Node_(tag) }
}

const { showRecording, clearRecording } = await import('../src/remote/remote-indicator.ts')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// 1. Showing twice updates the badge that is already there.
{
  clearRecording()
  showRecording('listening', 'recording')
  const first = body.children.length
  showRecording('recognising', 'transcribing')
  assert.equal(body.children.length, first, 'a second show does not stack a badge')
  const badge = body.children[0]
  assert.equal(badge.children[1].textContent, 'recognising', 'the label followed the phase')
  ok('showing twice updates one badge instead of stacking another')
}

// 2. The remover clears the badge, and only the badge.
{
  // Start from nothing, so "one badge was removed" is distinguishable from
  // "one badge was reused and left in place".
  clearRecording()
  const hide = showRecording('listening', 'recording')
  assert.equal(body.children.length, 1, 'the badge is on screen')
  hide()
  assert.equal(body.children.length, 0, 'the badge was removed')
  assert.equal(body.removed, false, 'the body was left alone')
  ok('the remover takes the badge and nothing else')
}

// 3. A remover from an earlier show must not clear a later badge.
{
  clearRecording()
  const stale = showRecording('first', 'recording')
  clearRecording()
  showRecording('second', 'recording')
  stale()
  assert.equal(body.children.length, 1, 'the newer badge survived the older remover')
  ok('a stale remover cannot clear a badge it no longer owns')
}

// 4. Teardown can clear the badge without holding its remover.
{
  clearRecording()
  assert.equal(body.children.length, 0, 'nothing is left on screen')
  ok('teardown clears the badge with no handle in hand')
}

console.log(`\n${passed} assertions passed`)
