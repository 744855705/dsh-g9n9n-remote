/**
 * Which microphone the remote's voice key drives.
 */
import type { RouteContext, RouteDeps } from './deps.ts'
import { paramsOf } from './query.ts'

/** The path the page reads and switches the microphone mode. */
const MIC_PATH = '/g9n9n-remote/mic'

/**
 * Register the microphone-mode route.
 * @param ctx - host plugin context.
 * @param deps - the host state the route reads.
 */
export function registerMicRoute(ctx: RouteContext, deps: RouteDeps): void {
  // The remote's microphone is a choice this profile keeps, so the page can
  // switch it off without switching anything else off. Read with GET, changed
  // with POST ?mode=…: the body would only ever carry one word, and the focus
  // report next door already speaks this way.
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: MIC_PATH,
        auth: 'anonymous',
        handler: (req: any, res: any) => {
          const send = (body: unknown) => {
            res.writeHead(200, {
              'content-type': 'application/json; charset=utf-8',
              'cache-control': 'no-store',
            })
            res.end(JSON.stringify(body))
          }
          if (req.method === 'GET') {
            send({ mode: deps.micMode() })
            return
          }
          if (req.method !== 'POST') {
            res.writeHead(405).end()
            return
          }
          const wanted = paramsOf(req.url).get('mode')
          if (wanted !== 'remote' && wanted !== 'system') {
            res.writeHead(400, { 'content-type': 'application/json; charset=utf-8' })
            res.end(JSON.stringify({ error: 'mode must be remote or system' }))
            return
          }
          try {
            deps.writeMicMode(deps.profileDir, wanted)
          } catch (error) {
            console.warn(
              `[g9n9n-remote] cannot store the microphone mode: ${error instanceof Error ? error.message : String(error)}`,
            )
            res.writeHead(500, { 'content-type': 'application/json; charset=utf-8' })
            res.end(JSON.stringify({ error: 'the configuration file could not be written' }))
            return
          }
          deps.setMicMode(wanted)
          // The link is already open in most cases; a mode change must not need a
          // restart, and must not wait for the next reconnect.
          deps.voiceSession()?.setMicMode(deps.micMode())
          send({ ok: true, mode: deps.micMode() })
        },
      }),
    'g9n9n-remote: microphone mode',
  )
}
