/**
 * Which page is in front.
 */
import type { RouteContext, RouteDeps } from './deps.ts'
import { pageOf, paramsOf } from './query.ts'

/** The path a page reports its focus to. */
const FOCUS_PATH = '/g9n9n-remote/focus'

/**
 * Register the focus route.
 * @param ctx - host plugin context.
 * @param deps - the host state the route reads.
 */
export function registerFocusRoute(ctx: RouteContext, deps: RouteDeps): void {
  // Which page is in front is a fact only the page can report, and it decides
  // where the next sentence lands. Anonymous for the same reason as the others:
  // the answer is this machine's own state, and a session check would make the
  // remote stop working whenever the page happened not to be admitted.
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: FOCUS_PATH,
        auth: 'anonymous',
        handler: (req: any, res: any) => {
          if (req.method !== 'POST') {
            res.writeHead(405).end()
            return
          }
          const page = pageOf(req.url)
          if (page === null) {
            res.writeHead(400).end()
            return
          }
          deps.delivery.focus(page, paramsOf(req.url).get('focused') === '1')
          res.writeHead(204, { 'cache-control': 'no-store' }).end()
        },
      }),
    'g9n9n-remote: focus route',
  )
}
