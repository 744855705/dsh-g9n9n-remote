/**
 * The query a route reads out of a request target.
 *
 * Node reports the target as it arrived, so the parameters are parsed here
 * rather than carried around: every route that needs one wants the same three
 * (page, episode, focused), and a second parser is a second set of rules.
 */

/** A page id the routes and the stream both accept. */
const PAGE_ID = /^[A-Za-z0-9_-]{1,64}$/u

/**
 * The query of a request, as Node reports its target.
 * @param url - the request's target.
 * @returns the parameters; empty when the target carries no query.
 */
export function paramsOf(url: unknown): URLSearchParams {
  if (typeof url !== 'string') return new URLSearchParams()
  const at = url.indexOf('?')
  return new URLSearchParams(at < 0 ? '' : url.slice(at + 1))
}

/**
 * The press a text request names.
 *
 * The page sends back the number the host gave the press, so words that became
 * ready later are never mistaken for the sentence spoken now. A request without
 * the number claims the oldest one waiting, which is what a hand-made probe can
 * still do.
 * @param url - the request's target, as Node reports it.
 * @returns the press number, or 0 for "the oldest one waiting".
 */
export function episodeOf(url: unknown): number {
  const number = Number(paramsOf(url).get('episode'))
  return Number.isInteger(number) && number > 0 ? number : 0
}

/**
 * The page a request names, when it names a well-formed one.
 * @param url - the request's target.
 * @returns the page id, or null when there is no usable one.
 */
export function pageOf(url: unknown): string | null {
  const page = (paramsOf(url).get('page') ?? '').trim()
  return PAGE_ID.test(page) ? page : null
}
