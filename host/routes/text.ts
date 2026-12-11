/**
 * Claiming the words one press produced.
 */
import type { RouteContext, RouteDeps } from './deps.ts'
import { episodeOf } from './query.ts'

/** The path a page claims its text from. */
const TEXT_PATH = '/g9n9n-remote/text'

/**
 * Register the route the page claims transcribed words from.
 * @param ctx - host plugin context.
 * @param deps - the host state the route reads.
 */
export function registerTextRoute(ctx: RouteContext, deps: RouteDeps): void {
  // Anonymous for the same reason as the configuration: the answer is words the
  // local user just spoke, and a session check here would make the remote work
  // only while the page happened to be admitted.
  //
  // Claiming is atomic: the text is removed here, so a second tab — or the same
  // tab asking twice — is told there is nothing left instead of writing the same
  // sentence a second time.
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: TEXT_PATH,
        auth: 'anonymous',
        handler: async (req: any, res: any) => {
          if (req.method !== 'POST') {
            res.writeHead(405).end()
            return
          }
          const episode = episodeOf(req.url)
          const claimed = deps.bucket.take(episode === 0 ? undefined : episode)
          res.writeHead(200, {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          })
          if (claimed === null) {
            // Nothing for that press: already taken, or older than the age limit.
            res.end(JSON.stringify({ ok: false, reason: 'not-ready' }))
            return
          }
          deps.delivery.forget(claimed.episode)
          res.end(
            JSON.stringify({
              ok: true,
              episode: claimed.episode,
              text: claimed.text,
              seconds: claimed.seconds,
              reason: claimed.reason,
            }),
          )
        },
      }),
    'g9n9n-remote: text route',
  )
}
