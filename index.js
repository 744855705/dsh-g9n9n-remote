/**
 * Host half.
 *
 * Two jobs: publish the profile's configuration to the browser, and own the
 * remote's microphone, which no browser can reach because it is a vendor GATT
 * characteristic rather than an audio device.
 */
import { ensureConfigFile, profileDirOf, readConfigPayload } from './host/config.mjs'
import { CaptureService } from './host/capture-service.ts'
import { DEFAULT_ADDRESS, normalizeAddress } from './host/device.ts'
import { openAtvv } from './host/transport/bluez.mjs'

export const name = 'g9n9n-remote'

/** The route needs the host web server; the plugin parks until it exists. */
export const inject = ['webServer', 'profileContext']

/** Public route; the body is the plugin's allowlist, never a secret. */
const ROUTE = '/g9n9n-remote/config.json'

/** Arms the remote microphone and returns one recording. */
const CAPTURE_ROUTE = '/g9n9n-remote/capture'

/**
 * Create the working directory and register the host routes.
 * @param ctx - host plugin context.
 */
export function apply(ctx) {
  const profileDir = profileDirOf(ctx)
  if (profileDir === null) {
    console.warn('[g9n9n-remote] no profile context; the configuration stays empty')
    return
  }
  try {
    ensureConfigFile(profileDir)
  } catch (error) {
    console.warn(`[g9n9n-remote] cannot prepare ${profileDir}: ${error instanceof Error ? error.message : String(error)}`)
    return
  }
  // The route is anonymous on purpose: the body is the user's selector list,
  // never a secret, and requiring a session would silently disable every plain
  // field whenever the browser's fetch is not admitted.
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ROUTE,
    auth: 'anonymous',
    resource: async () => new Response(readConfigPayload(profileDir).payload, {
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    }),
  }), 'g9n9n-remote: config route')

  const address = normalizeAddress(process.env.G9N9N_ADDRESS ?? DEFAULT_ADDRESS)
  const captures = new CaptureService(async (handlers) => {
    if (address === null) throw new Error('no remote address configured')
    return await openAtvv(address, handlers)
  })

  // Anonymous for the same reason as the configuration: the answer is audio the
  // local user just spoke, and a session check here would make the remote work
  // only while the page happened to be admitted.
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: CAPTURE_ROUTE,
    auth: 'anonymous',
    handler: async (req, res) => {
      if (req.method !== 'POST') { res.writeHead(405).end(); return }
      let result
      try {
        result = await captures.capture()
      } catch (error) {
        result = { ok: false, reason: 'unavailable', detail: error instanceof Error ? error.message : String(error) }
      }
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
      res.end(JSON.stringify(result))
    },
  }), 'g9n9n-remote: capture route')
}
