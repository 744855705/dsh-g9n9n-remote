/**
 * Host half.
 *
 * Two jobs: publish the profile's configuration to the browser, and own the
 * remote, which no browser can reach. The remote arrives twice and both are
 * mounted here: its microphone over a vendor GATT service, its ordinary keys
 * over the kernel HID device. The page learns about both through one stream.
 *
 * The TypeScript sources are imported through `dist/`, not in place. A plugin is
 * always installed under a `node_modules` directory — a real one when it was
 * fetched, a symlink to the checkout when it was installed from a directory —
 * and Node refuses to strip types from any file under such a path. `npm run
 * build` compiles `host/` and `shared/` with `tsc`, so what the host imports is
 * already JavaScript and the loader's path never matters. `host/config.mjs` is
 * JavaScript to begin with and is imported where it sits.
 */
import { ensureConfigFile, profileDirOf, readConfigPayload, readRemoteAddress, writeRemoteAddress } from './host/config.mjs'
import { EventHub, sseMessage } from './dist/host/events.js'
import { watchKeys } from './dist/host/core/keys/key-session.js'
import { LatestCapture } from './dist/host/latest-capture.js'
import { VoiceSession } from './dist/host/core/voice-session.js'
import { resolveFirmwareProfile } from './dist/host/core/voice-firmware.js'
import { normalizeAddress } from './dist/host/device.js'
import { accessFor, loadBackend } from './dist/host/platform/index.js'
import { readAddressBody } from './dist/host/devices-body.js'
import { readProfile } from './dist/host/platform/darwin/profile.js'

export const name = 'g9n9n-remote'

/** The route needs the host web server; the plugin parks until it exists. */
export const inject = ['webServer', 'profileContext']

/** Public route; the body is the plugin's allowlist, never a secret. */
const ROUTE = '/g9n9n-remote/config.json'

/** Claims the recording the listener finished. */
const CAPTURE_ROUTE = '/g9n9n-remote/capture'

/** Server-sent stream of what the remote did. */
const EVENTS_ROUTE = '/g9n9n-remote/events'

/**
 * How long a page waits for one press to turn into an utterance.
 *
 * The request is made when the press starts, so this covers the whole hold:
 * the firmware stops streaming at release, and the stop frame that ends the
 * episode arrives about a second after that. It used to be ten seconds, which
 * was long enough only because a silence timer cut every episode short; with a
 * recording that lasts as long as the key is held, a ten-second window would
 * abandon a press that was still being spoken and leave its audio to be taken
 * by the next one. The listener's own text window is about a minute, and the
 * page gives up a dictation at ninety.
 */
const CAPTURE_WAIT_MS = 90_000

/** Reports whether the key device is readable, for the settings page. */
const ACCESS_ROUTE = '/g9n9n-remote/access'

/** Lists the remotes that are connected, and lets the page choose one. */
const DEVICES_ROUTE = '/g9n9n-remote/devices'

/**
 * The configuration profile that unlocks the dropped key reports.
 *
 * Served rather than copied by hand because it has to be installable exactly as
 * built: a profile edited on the way to disk is one the plugin can no longer
 * reason about. The page offers it as a download, and the body is the shipped
 * file byte for byte.
 */
const PROFILE_ROUTE = '/g9n9n-remote/bluetooth-logging.mobileconfig'

/**
 * The press a capture request names.
 *
 * The page sends back the number the host gave the press, so audio that
 * finished after its request was abandoned is never mistaken for the sentence
 * spoken now. A request without the number returns whatever is ready, which is
 * what a hand-made probe can still do.
 * @param url - the request's target, as Node reports it.
 * @returns the press number, or 0 for "whichever is next".
 */
function episodeOf(url) {
  if (typeof url !== 'string') return 0
  const at = url.indexOf('?')
  if (at < 0) return 0
  const number = Number(new URLSearchParams(url.slice(at + 1)).get('episode'))
  return Number.isInteger(number) && number > 0 ? number : 0
}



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

  // The remote is a choice this profile keeps, not a constant: a second remote
  // with the same ids would otherwise be silently interchangeable.
  //
  // A profile that has never chosen one starts with none — not with a built-in
  // address. `null` is what lets discovery answer: one connected remote is
  // adopted, several are a question for the settings page, none means none.
  // A built-in address would suppress that question and keep pointing at a unit
  // this machine may no longer have.
  let address = normalizeAddress(readRemoteAddress(profileDir) ?? process.env.G9N9N_ADDRESS)
  // Which path is carrying the keys right now, for the settings page. It belongs
  // to the connection, so it is cleared whenever the remote is reopened: a value
  // left over from the previous link would describe a device that is gone.
  let keyPath = null
  const hub = new EventHub()
  const ready = new LatestCapture()
  // What this firmware is assumed to do. The measured profile is the default;
  // the override exists for a batch whose frames are laid out differently, so a
  // new firmware is data rather than a change to the state machine. A broken
  // override falls back to the measured profile instead of silencing the mic.
  const firmware = resolveFirmwareProfile(process.env.G9N9N_VOICE_PROFILE)
  if (firmware.problems.length > 0) {
    console.warn(`[g9n9n-remote] voice profile: ${firmware.problems.join('; ')}`)
  }

  // The remote opens its own microphone when its voice key is pressed, so the
  // host has to be listening before the press, not after.
  // G9N9N_NO_LISTENER keeps a test that only inspects the wiring from opening
  // a Bluetooth subprocess and a device stream it would then have to kill.
  // Both links follow one address, so the connection to a remote is a value the
  // host can replace rather than a fact fixed at start-up. Choosing a different
  // remote in the settings page restarts this; without that the page would say
  // it had switched while the streams stayed on the old device.
  let stopRemote = () => {}
  let disposed = process.env.G9N9N_NO_LISTENER === '1'
  // How long to wait before asking discovery again when it had no answer.
  //
  // The host starts when the page or the process does, which is almost never
  // the moment the remote connects: a remote that is switched on a minute later
  // was invisible to the first look, and returning there left the microphone
  // dead until the host was restarted. An absent remote is a state that
  // changes, so it is re-asked on this interval rather than given up on.
  //
  // Several connected and none chosen is deliberately NOT retried: that is a
  // question for the settings page, and polling would not answer it. The
  // interval only covers the empty case, which the user fixes by pairing.
  const DISCOVERY_RETRY_MS = 5_000
  /** Pending re-discovery, so a stop or a new choice cancels it. */
  let discoveryRetry = null

  const connectRemote = () => {
    stopRemote()
    if (disposed) return
    const isDisposed = () => disposed
    let session = null
    let cancelled = false
    let keys = null
    // A re-discovery scheduled by the previous attempt would run against this
    // one's guards, so it is cancelled here rather than left to fire.
    if (discoveryRetry !== null) { clearTimeout(discoveryRetry); discoveryRetry = null }
    stopRemote = () => {
      cancelled = true
      if (discoveryRetry !== null) { clearTimeout(discoveryRetry); discoveryRetry = null }
      session?.stop()
      void keys?.stop()
      ready.clear()
      keyPath = null
    }
    void (async () => {
      const backend = await loadBackend()
      if (cancelled) return
      if (backend === null) {
        // No transport exists here, so the page says so rather than offering a
        // permission step for a platform that has nothing to permit.
        const state = accessFor(process.platform)
        console.warn(`[g9n9n-remote] ${state.detail ?? state.state}`)
        hub.publish({ kind: 'status', connected: false, reason: state.detail })
        return
      }
      // Which remote this run is about. A profile that never chose one has none,
      // so discovery answers: one connected remote is adopted, several stay a
      // question only the settings page may ask, none means none. This has to
      // happen before the probe — a probe without an address can only report
      // "pick one", which is the answer after the choice, not instead of it.
      if (address === null) address = normalizeAddress(await backend.choose(null))
      if (cancelled) return
      if (address === null) {
        // Nothing is openable yet. Which of the two reasons it is decides
        // whether waiting can help:
        //
        // - none connected: the remote is switched off or out of range. It can
        //   appear at any moment, and the host started whenever the process
        //   did, so this is re-asked on an interval. Without that, a remote
        //   that connected after start-up stayed invisible until a restart.
        // - several connected, none chosen: only the settings page can answer,
        //   and polling would never change it. Reported once, then left alone.
        const why = await backend.access(null).catch(() => null)
        hub.publish({ kind: 'status', connected: false, reason: why?.detail })
        if (cancelled || disposed) return
        // Asking discovery again is the structural answer to "why is there no
        // address": nothing found means it may yet appear, more than one found
        // means the page has to be asked. Reading that off the detail sentence
        // would make the retry depend on the wording of a user-facing string.
        const seen = await backend.list().catch(() => [])
        if (cancelled || disposed || seen.length > 0) return
        discoveryRetry = setTimeout(() => {
          discoveryRetry = null
          if (!disposed) connectRemote()
        }, DISCOVERY_RETRY_MS)
        // A pending retry is a live timer; the process should not be held open
        // by it, and neither should a test that is only checking the wiring.
        discoveryRetry.unref?.()
        return
      }
      // The platform is asked before anything is opened. A backend that says this
      // build cannot reach a remote has no transport to retry, and starting the
      // session anyway would make the page report an unplugged remote forever —
      // the difference between "pair it" and "this build cannot do it" is exactly
      // what the settings page is there to state.
      const access = await backend.access(address).catch(() => null)
      if (cancelled) return
      if (access !== null && access.state === 'unsupported') {
        console.warn(`[g9n9n-remote] ${access.detail ?? access.state}`)
        hub.publish({ kind: 'status', connected: false, keys: false, reason: access.detail })
        return
      }
      session = new VoiceSession(
        (handlers) => backend.openVoice(address, handlers),
        {
          onStart: (episode) => { hub.publish({ kind: 'voice', episode }) },
          onCapture: (capture) => {
            ready.put({
              id: capture.id,
              audioBase64: Buffer.from(capture.wav).toString('base64'),
              seconds: capture.seconds,
              reason: capture.reason,
            })
          },
          // A press that carried no audio ends that press, and it also ends any
          // page already waiting for it. Without this the request sat on its
          // deadline, and because a waiting request counts as "the microphone is
          // taken", every later press was refused until it expired.
          onEmpty: (episode) => {
            ready.abandon(episode)
            hub.publish({ kind: 'voiceEmpty' })
          },
          onLink: (connected) => { hub.publish({ kind: 'status', connected }) },
        },
        firmware.profile,
      )
      session.start()
      // The key loop belongs to this remote, so it is stopped by the same call that
      // stops the voice session. Leaving it to the process-wide flag would keep the
      // old remote's edges flowing into the stream after another one was chosen.
      keys = watchKeys(backend, address, {
        publish: (event) => { hub.publish(event) },
        onPath: (path) => { keyPath = path },
        isStopped: () => cancelled || disposed,
      })
      await keys.done
    })().catch((error) => {
      console.warn(`[g9n9n-remote] cannot start the remote: ${error instanceof Error ? error.message : String(error)}`)
    })
  }

  ctx.effect(() => {
    // `disposed` belongs to this mount, not to the process. It used to be set on
    // cleanup and never cleared, so the effect's next run returned at the first
    // line of connectRemote and the remote silently stopped existing: the helper
    // processes stayed, no status was ever published, and the page sat on
    // whatever it last showed. Clearing it here is what makes unmount and
    // remount behave like the reload it is.
    //
    // The reset honours the opt-out: a test that only inspects the wiring must
    // not open a Bluetooth process, and clearing the flag unconditionally put
    // that back on.
    disposed = process.env.G9N9N_NO_LISTENER === '1'
    connectRemote()
    return () => {
      disposed = true
      stopRemote()
      ready.clear()
    }
  }, 'g9n9n-remote: remote')

  // Anonymous for the same reason as the configuration: the answer is audio the
  // local user just spoke, and a session check here would make the remote work
  // only while the page happened to be admitted.
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: CAPTURE_ROUTE,
    auth: 'anonymous',
    handler: async (req, res) => {
      if (req.method !== 'POST') { res.writeHead(405).end(); return }
      // The listener owns the microphone and finishes an utterance on its own,
      // so this claims the result rather than starting anything.
      //
      // The wait is the length of one press, because that is what it covers: the
      // page asks when the key goes down, and the episode ends at the release.
      // A request names the press it wants, so a stale or abandoned one can only
      // ever consume its own recording — it cannot take the next press's, which
      // is why the window can be generous without one missed press costing more.
      const outcome = await ready.wait(CAPTURE_WAIT_MS, episodeOf(req.url))
      const result = outcome.kind === 'capture'
        ? {
          ok: true,
          audioBase64: outcome.capture.audioBase64,
          seconds: outcome.capture.seconds,
          reason: outcome.capture.reason,
        }
        // `empty` and `busy` are answers the page acts on differently: the first
        // means this press carried nothing, the second means another page is
        // already holding it. Collapsing them hid which had happened.
        : { ok: false, reason: outcome.kind }
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
      res.end(JSON.stringify(result))
    },
  }), 'g9n9n-remote: capture route')

  // The settings page asks this before showing its permission hint, so the
  // rule never has to be described from memory: the answer comes from the
  // device itself.
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ACCESS_ROUTE,
    auth: 'anonymous',
    resource: async (req) => {
      // The platform declares what it needs; this route only forwards it, so the
      // page never carries an instruction that belongs to another OS.
      //
      // The answer is cached by the platform, and the page's own "Check again"
      // button is the one caller that must not be: it exists for a user who just
      // changed something and expects to see the change now.
      const fresh = String(req?.url ?? '').includes('fresh=1')
      const backend = await loadBackend().catch(() => null)
      const access = backend === null
        ? accessFor(process.platform)
        : await backend.access(address, { fresh }).catch(() => ({ state: 'unknown', detail: 'the permission probe failed' }))
      // Which path the keys are actually arriving by, when the platform has more
      // than one. The field is omitted, not sent as null: a platform with a single
      // path has nothing to say here, and a null reached the settings page as the
      // macOS wording on Linux.
      return new Response(JSON.stringify({
        platform: process.platform,
        ...(keyPath === null ? {} : { keyPath }),
        ...access,
      }), {
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      })
    },
  }), 'g9n9n-remote: access route')

  // Discovery and choice for the page. Reading lists, writing selects: a remote
  // is chosen once and remembered, so the settings page can offer the list and
  // the host can keep using the answer after the page closes.
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: DEVICES_ROUTE,
    auth: 'anonymous',
    handler: async (req, res) => {
      const backend = await loadBackend().catch(() => null)
      const send = (body) => {
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
        res.end(JSON.stringify(body))
      }
      if (backend === null) { send({ available: [], chosen: null }); return }
      if (req.method === 'POST') {
        // The body names an address; validate it against what is actually here
        // so a stale page cannot bind the profile to a remote that went away.
        //
        // The route is anonymous, so any process on this machine can reach it.
        // Without a ceiling the body was concatenated until the allocator gave
        // up, which is a one-line memory exhaustion for a request that can never
        // legitimately be more than an address. The limit is checked both before
        // reading (a declared length that is already too big) and while reading
        // (a body that lies about its length, or sends none at all).
        const read = await readAddressBody(req, res)
        // The reader has already answered 413 for a body that was too large, and
        // there is nobody left to answer a client that hung up mid-body.
        if (read.kind === 'too-large' || read.kind === 'aborted') return
        const known = read.kind === 'address' ? await backend.choose(read.address) : null
        if (known === null) {
          res.writeHead(409, { 'content-type': 'application/json; charset=utf-8' })
          res.end(JSON.stringify({ error: 'that remote is not connected' }))
          return
        }
        writeRemoteAddress(profileDir, known)
        const changed = known !== address
        address = known
        // The page said the choice changed, so the streams have to change too:
        // leaving them on the old device would make the confirmation a lie.
        if (changed) connectRemote()
        send({ available: await backend.list(), chosen: known })
        return
      }
      send({ available: await backend.list(), chosen: address })
    },
  }), 'g9n9n-remote: device list')

  // The profile is only useful on macOS, but the route is registered everywhere:
  // a page that offers a download link must not 404 on the platform where it is
  // not needed, or the link looks broken rather than inapplicable.
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: PROFILE_ROUTE,
    auth: 'anonymous',
    handler: async (req, res) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return }
      const body = readProfile()
      if (body === null) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
        res.end('this build does not ship the configuration profile')
        return
      }
      // Downloaded, not rendered: a browser that displays it would invite the user
      // to save a copy that no longer matches the file the plugin checks for.
      res.writeHead(200, {
        'content-type': 'application/x-apple-aspen-config',
        'content-disposition': 'attachment; filename="g9n9n-remote-bluetooth-logging.mobileconfig"',
        'cache-control': 'no-store',
      })
      res.end(body)
    },
  }), 'g9n9n-remote: logging profile')

  // One long-lived stream rather than polling: a key press acted on a second
  // late is worse than one that never arrives.
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: EVENTS_ROUTE,
    auth: 'anonymous',
    handler: (req, res) => {
      if (req.method !== 'GET') { res.writeHead(405).end(); return }
      res.writeHead(200, {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-store',
        connection: 'keep-alive',
      })
      // A comment line opens the stream immediately; without it a proxy may
      // hold the response until the first real event, which breaks the
      // reconnect timing the page relies on.
      res.write(': open\n\n')
      const unsubscribe = hub.subscribe((event) => {
        if (res.writableEnded) return
        res.write(sseMessage(event))
      })
      const close = () => {
        unsubscribe()
        if (!res.writableEnded) res.end()
      }
      req.on('close', close)
      res.on('close', close)
    },
  }), 'g9n9n-remote: event stream')
}
