/**
 * The page's selector list, served as the profile file has it.
 */
import type { RouteContext, RouteDeps } from './deps.ts'

/** The path the page fetches its configuration from. */
const CONFIG_PATH = '/g9n9n-remote/config.json'

/**
 * Register the configuration route.
 * @param ctx - host plugin context.
 * @param deps - the host state the route reads.
 */
export function registerConfigRoute(ctx: RouteContext, deps: RouteDeps): void {
  // The route is anonymous on purpose: the body is the user's selector list,
  // never a secret, and requiring a session would silently disable every plain
  // field whenever the browser's fetch is not admitted.
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: CONFIG_PATH,
        auth: 'anonymous',
        resource: async () =>
          new Response(deps.readConfigPayload(deps.profileDir).payload, {
            headers: {
              'content-type': 'application/json; charset=utf-8',
              'cache-control': 'no-store',
            },
          }),
      }),
    'g9n9n-remote: config route',
  )
}
