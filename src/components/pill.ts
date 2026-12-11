/**
 * The status pill the remote's feedback is drawn on.
 *
 * The recording badge and the notice are the same object: a fixed pill with a
 * dot and one line of text. A page that reloaded the plugin can leave a node
 * behind, so the DOM is trusted by id before a second one is appended.
 */

/** The nodes a pill is made of. */
export interface Pill {
  /** The outer element, by which the pill is found again. */
  readonly node: HTMLElement
  /** The coloured dot. */
  readonly dot: HTMLElement
  /** The line of text. */
  readonly text: HTMLElement
}

/**
 * Find the pill with one id, or create it.
 *
 * A node may outlive the module variable after a reload, so the DOM is asked
 * first; a node with the id but not this shape is a leftover worth replacing
 * rather than reusing.
 * @param id - the element id.
 * @param style - the inline style the pill carries.
 * @returns the pill, whether adopted or created.
 */
export function ensurePill(id: string, style: string): Pill {
  const existing = document.getElementById(id)
  if (existing !== null) {
    const dot = existing.firstElementChild
    const text = existing.lastElementChild
    if (dot instanceof HTMLElement && text instanceof HTMLElement && dot !== text) {
      return { node: existing, dot, text }
    }
    existing.remove()
  }
  const node = document.createElement('div')
  node.id = id
  node.setAttribute('role', 'status')
  node.setAttribute('aria-live', 'polite')
  node.setAttribute('style', style)
  const dot = document.createElement('span')
  const text = document.createElement('span')
  node.append(dot, text)
  document.body.appendChild(node)
  return { node, dot, text }
}

/**
 * Remove one pill.
 *
 * The pill is the dot's parent; removing one level further would take the body
 * with it, so the parent is named rather than walked to.
 * @param pill - the pill to take down.
 */
export function removePill(pill: Pill): void {
  pill.dot.parentElement?.remove()
}
