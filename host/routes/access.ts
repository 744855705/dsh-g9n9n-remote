/**
 * Whether this account may reach the remote.
 */
import type { RouteContext, RouteDeps } from './deps.ts'

/** The path the settings page asks for the permission state. */
const ACCESS_PATH = '/g9n9n-remote/access'

/**
 * Register the permission route.
 * @param ctx - host plugin context.
 * @param deps - the host state the route reads.
 */
export function registerAccessRoute(ctx: RouteContext, deps: RouteDeps): void {
  // The settings page asks this before showing its permission hint, so the
  // rule never has to be described from memory: the answer comes from the
  // device itself.
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: ACCESS_PATH,
        auth: 'anonymous',
        resource: async (req: any) => {
          // The platform declares what it needs; this route only forwards it, so the
          // page never carries an instruction that belongs to another OS.
          //
          // The answer is cached by the platform, and the page's own "Check again"
          // button is the one caller that must not be: it exists for a user who just
          // changed something and expects to see the change now.
          const fresh = String(req?.url ?? '').includes('fresh=1')
          const backend = await deps.loadBackend().catch(() => null)
          const access =
            backend === null
              ? deps.accessFor(process.platform)
              : await backend
                  .access(deps.address(), { fresh })
                  .catch(() => ({ state: 'unknown', detail: 'the permission probe failed' }))
          // Which path the keys are actually arriving by, when the platform has more
          // than one. The field is omitted, not sent as null: a platform with a single
          // path has nothing to say here, and a null reached the settings page as the
          // macOS wording on Linux.
          const keyPath = deps.keyPath()
          return new Response(
            JSON.stringify({
              platform: process.platform,
              ...(keyPath === null ? {} : { keyPath }),
              ...access,
            }),
            {
              headers: {
                'content-type': 'application/json; charset=utf-8',
                'cache-control': 'no-store',
              },
            },
          )
        },
      }),
    'g9n9n-remote: access route',
  )
}
