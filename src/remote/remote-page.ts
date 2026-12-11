/**
 * This page's identity, and whether it is the one in front.
 *
 * A press's words go to one window, because two tabs writing the same sentence
 * into two different fields is not twice as useful. The host cannot see the
 * window's focus — that is a fact only the page has — so the page reports it,
 * under an id it makes up for itself. The id is the page's own and is dropped
 * when the page stops: two tabs are two pages, and a reload is a third.
 *
 * Reporting is best effort by design. The host may not be mounted yet, the route
 * may be about to disappear, and a failure here must never affect dictation: the
 * host falls back to the page that connected last, which is still usable.
 */

/** Where the host records which page is in front. */
export const FOCUS_URL = '/g9n9n-remote/focus'

/**
 * Make up an id for this page.
 *
 * `randomUUID` needs a secure context, which `ws://` and plain `http://` on a
 * non-localhost origin do not provide, so the fallback matters in a real install
 * rather than only in old browsers.
 * @returns an id the host's route accepts.
 */
function pageId(): string {
  try {
    // `unknown` because the method is missing entirely on an insecure origin,
    // where this throws rather than returning nothing.
    const uuid: unknown = crypto.randomUUID()
    if (typeof uuid === 'string' && uuid.length > 0) return uuid
  } catch {
    // No secure context; the timestamp form below is enough for one host.
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

/**
 * Observe this page.
 * @returns the id to address the page by, and how to start and stop reporting.
 */
export function createPage(): { readonly id: string; start(): void; stop(): void } {
  const id = pageId()
  let attached = false

  /**
   * Report the current focus, ignoring a host that is not there.
   * @param focused - whether this page is the one in front.
   */
  const report = (focused: boolean): void => {
    try {
      void fetch(`${FOCUS_URL}?page=${encodeURIComponent(id)}&focused=${focused ? '1' : '0'}`, {
        method: 'POST',
      }).catch(() => {})
    } catch {
      // A page whose fetch is unavailable has no host to tell.
    }
  }

  /** @returns whether this page is in front right now. */
  const hasFocus = (): boolean => {
    try {
      return document.hasFocus()
    } catch {
      // A document without the method cannot answer, and claiming focus would be
      // worse than letting the host decide from the connection order.
      return false
    }
  }

  const onFocus = (): void => {
    report(true)
  }
  const onBlur = (): void => {
    report(false)
  }
  const onVisibility = (): void => {
    if (document.visibilityState === 'hidden') {
      report(false)
      return
    }
    // Coming back without the focus event — some desktop shells deliver only
    // visibility — still means this page is the one being looked at.
    if (hasFocus()) report(true)
  }

  return {
    id,
    /**
     * Start observing, and report where this page stands.
     *
     * Safe to call again: the listeners are attached once, and the report is
     * repeated. That is how a reconnected stream recovers a focus report the
     * host never saw — after it was reloaded, or before its route existed.
     */
    start(): void {
      if (!attached) {
        attached = true
        window.addEventListener('focus', onFocus)
        window.addEventListener('blur', onBlur)
        document.addEventListener('visibilitychange', onVisibility)
      }
      report(hasFocus())
    },
    /** Stop observing, and tell the host this page is no longer in front. */
    stop(): void {
      if (attached) {
        attached = false
        window.removeEventListener('focus', onFocus)
        window.removeEventListener('blur', onBlur)
        document.removeEventListener('visibilitychange', onVisibility)
      }
      report(false)
    },
  }
}
