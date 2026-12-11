/**
 * The configuration profile that unlocks the dropped key reports.
 */
import type { RouteContext, RouteDeps } from './deps.ts'

/** The path the page downloads the logging profile from. */
const PROFILE_PATH = '/g9n9n-remote/bluetooth-logging.mobileconfig'

/**
 * Register the logging-profile download route.
 * @param ctx - host plugin context.
 * @param deps - the host state the route reads.
 */
export function registerProfileRoute(ctx: RouteContext, deps: RouteDeps): void {
  // Served rather than copied by hand because it has to be installable exactly as
  // built: a profile edited on the way to disk is one the plugin can no longer
  // reason about. The page offers it as a download, and the body is the shipped
  // file byte for byte. The route is registered everywhere, even where the file
  // is only useful: a page that offers a download link must not 404 on the
  // platform where it is not needed, or the link looks broken rather than
  // inapplicable.
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: PROFILE_PATH,
        auth: 'anonymous',
        handler: async (req: any, res: any) => {
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            res.writeHead(405).end()
            return
          }
          const body = deps.readProfile()
          if (body === null) {
            res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
            res.end('this build does not ship the configuration profile')
            return
          }
          // Downloaded, not rendered: a browser that displays it would invite the user
          // to save a copy that no longer matches the file the plugin checks for.
          res.writeHead(200, {
            'content-type': 'application/x-apple-aspen-config',
            'content-disposition':
              'attachment; filename="g9n9n-remote-bluetooth-logging.mobileconfig"',
            'cache-control': 'no-store',
          })
          res.end(body)
        },
      }),
    'g9n9n-remote: logging profile',
  )
}
