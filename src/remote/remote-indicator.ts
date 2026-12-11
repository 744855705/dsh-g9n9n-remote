/**
 * The remote's recording badge.
 *
 * The page cannot see the remote's microphone: its audio never enters the
 * browser, so the official capture row — which is driven by a MediaRecorder —
 * has nothing to show. This is the one piece of feedback that tells the user
 * the remote is listening; it draws nothing and captures nothing, so it cannot
 * touch the system microphone the other path owns.
 *
 * The badge is owned here rather than by each caller. A badge that a caller had
 * to remember to remove would eventually be left behind by a caller that was
 * itself torn down mid-recording, and a leftover node would then make every later
 * attempt believe a recording was already showing.
 */

/** Where the badge is placed: fixed, bottom centre, above the composer. */
const STYLE = [
  'position:fixed',
  'left:50%',
  'bottom:96px',
  'transform:translateX(-50%)',
  'z-index:2147483000',
  'display:flex',
  'align-items:center',
  'gap:8px',
  'padding:8px 14px',
  'border-radius:999px',
  'background:rgba(24,24,27,0.92)',
  'color:#fff',
  'font:500 13px/1.2 system-ui,sans-serif',
  'box-shadow:0 6px 20px rgba(0,0,0,0.28)',
  'pointer-events:none',
  'user-select:none',
].join(';')

/** The pulsing dot, keyed on its own animation so a second mount cannot stack. */
const KEYFRAMES = 'g9n9n-remote-recording'

/** The element id, which is also what makes a second mount findable. */
const ID = 'g9n9n-remote-recording'

/** Which phase the badge is describing. */
export type BadgePhase = 'recording' | 'transcribing'

/** Colour of the dot: red while listening, amber while recognising. */
const DOT_COLOUR: Record<BadgePhase, string> = {
  recording: '#ef4444',
  transcribing: '#d29922',
}

/** The badge currently on screen, if any. */
let mounted: { dot: HTMLElement; text: HTMLElement } | null = null

/**
 * Write the identity out once.
 */
function ensureStyle(): void {
  if (document.getElementById('g9n9n-remote-recording-style') !== null) return
  const style = document.createElement('style')
  style.id = 'g9n9n-remote-recording-style'
  style.textContent = `@keyframes ${KEYFRAMES}{0%,100%{opacity:1}50%{opacity:.25}}`
  document.head.appendChild(style)
}

/**
 * Show the badge, or update the one already showing.
 *
 * Calling this twice is not an error and does not stack: the second call changes
 * the label and colour of the badge that exists, which is exactly what the
 * transition from listening to recognising is. That idempotence is the point —
 * the previous version returned a do-nothing remover when a badge was already
 * mounted, so one that outlived its owner made the badge permanent.
 * @param label - text to display, already translated.
 * @param phase - whether the remote is still listening or the words are being
 *   recognised; only the dot changes, so the two read as one continuous state.
 * @returns a function that clears the badge; safe to call more than once.
 */
export function showRecording(label: string, phase: BadgePhase = 'recording'): () => void {
  if (typeof document === 'undefined') return () => {}
  ensureStyle()

  if (mounted === null) {
    // The module variable is not the only source of truth: a page that reloaded
    // the plugin, or a remover that ran while this module was being re-evaluated,
    // leaves the variable null while the node is still in the document. Trusting
    // the variable alone appended a second badge on top of the first, and each
    // one animates forever, so the page kept compositing until it locked up.
    const existing = document.getElementById(ID)
    if (existing !== null) {
      const dot = existing.firstElementChild
      const text = existing.lastElementChild
      if (dot instanceof HTMLElement && text instanceof HTMLElement && dot !== text) {
        mounted = { dot, text }
      } else {
        // A node this id but not this shape is a leftover worth replacing rather
        // than reusing.
        existing.remove()
      }
    }
  }

  if (mounted === null) {
    const badge = document.createElement('div')
    badge.id = ID
    badge.setAttribute('role', 'status')
    badge.setAttribute('aria-live', 'polite')
    badge.setAttribute('style', STYLE)

    const dot = document.createElement('span')
    const text = document.createElement('span')
    badge.append(dot, text)
    document.body.appendChild(badge)
    mounted = { dot, text }
  }

  const { dot, text } = mounted
  dot.setAttribute(
    'style',
    [
      'width:8px',
      'height:8px',
      'border-radius:50%',
      `background:${DOT_COLOUR[phase]}`,
      `animation:${KEYFRAMES} 1.1s ease-in-out infinite`,
    ].join(';'),
  )
  text.textContent = label

  // Only this exact badge is removed. A remover handed out earlier must not tear
  // down a badge that has since been re-shown, which is why the node is checked
  // rather than a flag.
  const own = mounted
  let removed = false
  return () => {
    if (removed) return
    removed = true
    // This remover owns one node and always takes it down. Skipping when the
    // module variable points elsewhere left that node in the document forever:
    // onRecorded swaps the handle, so the recording badge's remover was dropped
    // on the floor and every episode left one more permanently animated node
    // behind.
    //
    // The badge is the dot's parent. Removing one level further would take the
    // body with it, so the parent is named rather than walked to.
    own.dot.parentElement?.remove()
    if (mounted === own) mounted = null
  }
}

/**
 * Clear the badge without being handed a remover.
 *
 * Teardown paths need this: an effect being disposed knows a badge may be up but
 * no longer holds the handle that was returned when it was shown.
 */
export function clearRecording(): void {
  if (mounted === null) return
  const own = mounted
  mounted = null
  own.dot.parentElement?.remove()
}

/**
 * The one-line message a dictation owes the user when it produced no words.
 *
 * It is drawn as the same pill as the badge — same shape, size, colours and
 * place, one step higher so the two never overlap — because it is the same kind
 * of statement: what the remote is doing with this press. A bordered box of its
 * own read as a different feature, and a message that looks like another feature
 * is one people learn to ignore.
 */

/** The notice's element id, separate from the badge so both can exist. */
const NOTICE_ID = 'g9n9n-remote-notice'

/** Same pill, lifted clear of the badge. */
const NOTICE_STYLE = STYLE.replace('bottom:96px', 'bottom:148px')

/** How long a message stays before it takes itself down. */
const NOTICE_MS = 4_000

/** Which colour the dot takes: a failure is worth noticing, a remark is not. */
export type NoticeLevel = 'info' | 'error'

const NOTICE_DOT: Record<NoticeLevel, string> = {
  info: '#a1a1aa',
  error: '#ef4444',
}

/** The message currently on screen, if any. */
let notice: { dot: HTMLElement; text: HTMLElement } | null = null

/** The pending removal, so a second message restarts the clock instead of stacking. */
let noticeTimer: ReturnType<typeof setTimeout> | null = null

/**
 * Remove the message, if one is showing.
 *
 * Safe from any teardown path: an effect being disposed knows a message may be
 * up but no longer holds anything that owns it.
 */
export function clearNotice(): void {
  if (noticeTimer !== null) {
    clearTimeout(noticeTimer)
    noticeTimer = null
  }
  const own = notice
  notice = null
  own?.dot.parentElement?.remove()
}

/**
 * Show one sentence, replacing whatever was there.
 * @param label - the sentence, already translated.
 * @param level - a failure is drawn differently from a remark.
 */
export function showNotice(label: string, level: NoticeLevel = 'info'): void {
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return

  if (notice === null) {
    // The node may outlive the module variable after a reload, exactly like the
    // badge: trusting the variable alone appended a second pill on top.
    const existing = document.getElementById(NOTICE_ID)
    if (existing !== null) {
      const dot = existing.firstElementChild
      const text = existing.lastElementChild
      if (dot instanceof HTMLElement && text instanceof HTMLElement && dot !== text)
        notice = { dot, text }
      else existing.remove()
    }
  }

  if (notice === null) {
    const box = document.createElement('div')
    box.id = NOTICE_ID
    box.setAttribute('role', 'status')
    box.setAttribute('aria-live', 'polite')
    box.setAttribute('style', NOTICE_STYLE)
    const dot = document.createElement('span')
    const text = document.createElement('span')
    box.append(dot, text)
    document.body.appendChild(box)
    notice = { dot, text }
  }

  const { dot, text } = notice
  dot.setAttribute(
    'style',
    `width:8px;height:8px;border-radius:50%;background:${NOTICE_DOT[level]}`,
  )
  text.textContent = label
  // One message at a time: the newest describes what just happened, and the
  // clock restarts so it is readable in full.
  if (noticeTimer !== null) clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => {
    clearNotice()
  }, NOTICE_MS)
}
