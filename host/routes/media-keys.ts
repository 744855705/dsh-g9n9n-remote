/**
 * The system media-key switch, on the one machine profile it was measured on.
 */
import type { RouteContext, RouteDeps } from './deps.ts'

/** The path the settings page asks for the media-key switch. */
const MEDIA_KEYS_PATH = '/g9n9n-remote/media-keys'

/**
 * Register the media-key switch route.
 * @param ctx - host plugin context.
 * @param deps - the host state the route reads.
 */
export function registerMediaKeysRoute(ctx: RouteContext, deps: RouteDeps): void {
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: MEDIA_KEYS_PATH,
        auth: 'anonymous',
        handler: async (req: any, res: any) => {
          if (req.method !== 'GET') {
            res.writeHead(405).end()
            return
          }
          const backend = await deps.loadBackend().catch(() => null)
          const mediaKeys = backend?.mediaKeys
          // Absent on every platform but the one that implements it, and null on a
          // machine whose profile was not measured. Both are 404: an inapplicable
          // instruction is worse than none.
          if (mediaKeys === undefined) {
            res.writeHead(404).end()
            return
          }
          const answer = await mediaKeys.describe().catch(() => null)
          if (answer === null) {
            res.writeHead(404).end()
            return
          }
          res.writeHead(200, {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          })
          res.end(JSON.stringify(answer))
        },
      }),
    'g9n9n-remote: media key switch',
  )
}
