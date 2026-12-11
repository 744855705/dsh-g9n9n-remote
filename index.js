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
import {
  ensureConfigFile,
  profileDirOf,
  readConfigPayload,
  readMicMode,
  readRemoteAddress,
  writeMicMode,
  writeRemoteAddress,
} from './host/config.mjs'
import { EventHub, sseMessage } from './dist/host/events.js'
import { watchKeys } from './dist/host/core/keys/key-session.js'
import { TextBucket } from './dist/host/text-bucket.js'
import { Transcriber } from './dist/host/core/transcriber.js'
import { VoiceSession } from './dist/host/core/voice-session.js'
import { profileForFirmware, resolveFirmwareProfile } from './dist/host/core/voice-firmware.js'
import { normalizeAddress } from './dist/host/device.js'
import { accessFor, loadBackend } from './dist/host/platform/index.js'
import { readAddressBody } from './dist/host/devices-body.js'
import { readProfile } from './dist/host/platform/darwin/profile.js'

export const name = 'g9n9n-remote'

/** The route needs the host web server; the plugin parks until it exists. */
export const inject = ['webServer', 'profileContext']

/** Public route; the body is the plugin's allowlist, never a secret. */
const ROUTE = '/g9n9n-remote/config.json'

/** Hands the page the words one press produced, exactly once. */
const TEXT_ROUTE = '/g9n9n-remote/text'

/** Records which page is in front, so one press's words go to one window. */
const FOCUS_ROUTE = '/g9n9n-remote/focus'

/**
 * Shortest press worth recognizing, in seconds of audio.
 *
 * Measured on the reference remote: a click carries 30–150 ms of audio, while
 * the shortest spoken word ("OK", "你好") carried 540 ms. Anything under this
 * line is not a word, and handing it to the recognizer only buys a round trip
 * that can come back empty — which, when the key is clicked a few times, keeps
 * the local model's worker busy enough that the toolbar microphone asks to be
 * woken again.
 */
const MIN_UTTERANCE_SECONDS = 0.3

/** Server-sent stream of what the remote did. */
const EVENTS_ROUTE = '/g9n9n-remote/events'

/**
 * How often an idle event stream is told it is still alive.
 *
 * A page cannot see a comment line, and a half-open socket never raises an
 * error, so liveness has to travel as an event the page can timestamp.
 */
const HEARTBEAT_MS = 15_000

/** Reports whether the key device is readable, for the settings page. */
const ACCESS_ROUTE = '/g9n9n-remote/access'

/** Lists the remotes that are connected, and lets the page choose one. */
const DEVICES_ROUTE = '/g9n9n-remote/devices'

/**
 * The system media-key switch, on the one device and system profile it was
 * measured on. Everywhere else the route answers 404, which is what keeps the
 * settings page from offering a command whose effect there was never checked.
 */
const MEDIA_KEYS_ROUTE = '/g9n9n-remote/media-keys'

/**
 * Which microphone the remote's voice key drives.
 *
 * The remote's own microphone is the default. Switching it off turns the key
 * into a toggle for the system microphone — the same thing the page's shortcut
 * does — and the firmware's audio is discarded. The value is a profile fact,
 * shared by every platform, so it lives in the configuration file.
 */
const MIC_ROUTE = '/g9n9n-remote/mic'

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
 * The query of a request, as Node reports its target.
 * @param url - the request's target.
 * @returns the parameters; empty when the target carries no query.
 */
function paramsOf(url) {
  if (typeof url !== 'string') return new URLSearchParams()
  const at = url.indexOf('?')
  return new URLSearchParams(at < 0 ? '' : url.slice(at + 1))
}

/** A page id the routes and the stream both accept. */
const PAGE_ID = /^[A-Za-z0-9_-]{1,64}$/u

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
function episodeOf(url) {
  const number = Number(paramsOf(url).get('episode'))
  return Number.isInteger(number) && number > 0 ? number : 0
}

/**
 * The page a request names, when it names a well-formed one.
 * @param url - the request's target, as Node reports it.
 * @returns the page id, or null when there is no usable one.
 */
function pageOf(url) {
  const page = (paramsOf(url).get('page') ?? '').trim()
  return PAGE_ID.test(page) ? page : null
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
    console.warn(
      `[g9n9n-remote] cannot prepare ${profileDir}: ${error instanceof Error ? error.message : String(error)}`,
    )
    return
  }
  // The route is anonymous on purpose: the body is the user's selector list,
  // never a secret, and requiring a session would silently disable every plain
  // field whenever the browser's fetch is not admitted.
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: ROUTE,
        auth: 'anonymous',
        resource: async () =>
          new Response(readConfigPayload(profileDir).payload, {
            headers: {
              'content-type': 'application/json; charset=utf-8',
              'cache-control': 'no-store',
            },
          }),
      }),
    'g9n9n-remote: config route',
  )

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
  // What the host holds for a page that has not asked yet, and which page each
  // press belongs to. Both are session state: episode numbers restart at 1 on a
  // new link, so text left by the old one must never be claimable by the new.
  const bucket = new TextBucket()
  const owners = new Map()
  let focusedPage = null
  let lastPage = null
  const OWNER_LIMIT = 64
  // What this firmware is assumed to do. The measured profile is the default;
  // the override exists for a batch whose frames are laid out differently, so a
  // new firmware is data rather than a change to the state machine. A broken
  // override falls back to the measured profile instead of silencing the mic.
  const firmware = resolveFirmwareProfile(process.env.G9N9N_VOICE_PROFILE)
  // An explicit override outranks what the remote reports: it is the escape
  // hatch for a batch this build has not measured yet.
  const profileOverride = (process.env.G9N9N_VOICE_PROFILE ?? '').trim() !== ''
  if (firmware.problems.length > 0) {
    console.warn(`[g9n9n-remote] voice profile: ${firmware.problems.join('; ')}`)
  }
  // Which microphone the voice key drives. Read once per mount and kept in sync
  // by the route below; the page only decides what to show.
  let micMode = readMicMode(profileDir)

  /**
   * Remember which page one press belongs to.
   * @param episode - the press.
   * @param page - the page that took it.
   */
  const remember = (episode, page) => {
    owners.set(episode, page)
    // Press numbers only grow within one session, so the oldest entry is the
    // least likely to be asked for again; the cap is what keeps a long session
    // from turning this bookkeeping map into a leak.
    while (owners.size > OWNER_LIMIT) owners.delete(owners.keys().next().value)
  }

  /**
   * Forget one press's page.
   * @param episode - the press whose words are done with.
   */
  const forget = episode => {
    owners.delete(episode)
  }

  /**
   * Determine which page a press belongs to.
   *
   * Decided when the press starts and not re-decided afterwards: a caret that
   * moves mid-recording must not send the words to the window the user has just
   * switched to. The id is remembered so a later page cannot take them over.
   * @param episode - the press.
   * @returns the page, or null when there is no page to give it to.
   */
  const ownerOf = episode => {
    const known = owners.get(episode)
    if (known !== undefined) return known
    const chosen = focusedPage ?? lastPage
    if (chosen !== null) remember(episode, chosen)
    return chosen
  }

  /**
   * Send one press's event to one page.
   *
   * The owner first, then the page in front, then the page that connected last.
   * `publishTo` answers false for a page whose stream has ended, so a dead
   * connection is skipped instead of swallowing the event.
   * @param episode - the press.
   * @param event - what the page is told.
   */
  const sendEpisode = (episode, event) => {
    const owner = ownerOf(episode)
    if (owner !== null && hub.publishTo(owner, event)) return
    for (const page of [focusedPage, lastPage]) {
      if (page === null || page === owner) continue
      if (hub.publishTo(page, event)) {
        remember(episode, page)
        return
      }
    }
  }

  /**
   * Send one event to the page in front.
   *
   * A microphone toggle must reach exactly one page: two pages starting their
   * own capture is not twice as useful. The owner is the focused page, then the
   * page that connected last; with neither, the event is broadcast, so a single
   * tab still works.
   * @param event - what the page is told.
   */
  const deliverToFront = event => {
    const front = focusedPage ?? lastPage
    if (front !== null && hub.publishTo(front, event)) return
    hub.publish(event)
  }

  /**
   * Tell one page about every transcript still waiting.
   *
   * A page that arrives late — a reload, a reconnect, a window opened after the
   * press — learns what it missed here rather than by asking the host.
   * @param page - the page to tell.
   */
  const flushText = page => {
    if (page === null) return
    for (const item of bucket.peek()) {
      hub.publishTo(page, { kind: 'textReady', episode: item.episode, seconds: item.seconds })
    }
  }

  /** Drop everything that belongs to the current remote session. */
  const resetDelivery = () => {
    bucket.clear()
    transcriber.clear()
    owners.clear()
    focusedPage = null
    lastPage = null
  }

  /**
   * Whether the recognizer can take a recording right now.
   *
   * A local model is loaded in a worker process and is not ready for the first
   * press after a restart. The page says so instead of pretending the request
   * failed; this file just reports what the service's own snapshot says.
   * @returns `waking` while a recognizer is still loading, otherwise `recognizing`.
   */
  const recognitionPhase = () => {
    let service
    try {
      service = ctx.get('speechToText')
    } catch {
      return 'recognizing'
    }
    if (service === null || service === undefined || typeof service.snapshot !== 'function')
      return 'recognizing'
    try {
      const view = service.snapshot()
      const id = view?.selection?.providerId
      const provider = view?.providers?.find?.(item => item.info?.id === id)
      const phase = provider?.preparation?.phase
      // No preparation step at all means the recognizer is usable as it stands.
      return phase === undefined || phase === 'ready' || phase === 'standby'
        ? 'recognizing'
        : 'waking'
    } catch {
      return 'recognizing'
    }
  }

  // Transcription runs beside the audio instead of in the page. The service is
  // read by name on every press — never declared in `inject` — because a profile
  // without a speech plugin has none, and that must cost the recognizer only,
  // not the keys and not the whole mount.
  const transcriber = new Transcriber(() => ctx.get('speechToText'), {
    text: (capture, text) => {
      bucket.put({ episode: capture.id, text, seconds: capture.seconds, reason: capture.reason })
      sendEpisode(capture.id, { kind: 'textReady', episode: capture.id, seconds: capture.seconds })
    },
    failed: (capture, reason) => {
      sendEpisode(capture.id, { kind: 'textFailed', episode: capture.id, reason })
      forget(capture.id)
    },
    // The model finished loading: the press moves from "waking" to
    // "recognizing", which is the only phase change the page cannot see.
    phase: (capture, phase) => {
      sendEpisode(capture.id, { kind: 'transcribing', episode: capture.id, phase })
    },
  })

  // The remote opens its own microphone when its voice key is pressed, so the
  // host has to be listening before the press, not after.
  // G9N9N_NO_LISTENER keeps a test that only inspects the wiring from opening
  // a Bluetooth subprocess and a device stream it would then have to kill.
  // Both links follow one address, so the connection to a remote is a value the
  // host can replace rather than a fact fixed at start-up. Choosing a different
  // remote in the settings page restarts this; without that the page would say
  // it had switched while the streams stayed on the old device.
  let stopRemote = () => {}
  /** The live voice link, so a mode change reaches it without a restart. */
  let voiceSession = null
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
    if (discoveryRetry !== null) {
      clearTimeout(discoveryRetry)
      discoveryRetry = null
    }
    stopRemote = () => {
      cancelled = true
      if (discoveryRetry !== null) {
        clearTimeout(discoveryRetry)
        discoveryRetry = null
      }
      session?.stop()
      voiceSession = null
      void keys?.stop()
      resetDelivery()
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
        //
        // `list` may answer at once or after asking the system, and the contract
        // allows both: Linux walks sysfs, macOS asks. Awaiting covers either, but
        // `.catch` only exists on the promise half — calling it on an array threw
        // here, which aborted the whole mount before the retry below was armed.
        let seen = []
        try {
          seen = await backend.list()
        } catch {
          seen = []
        }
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
      // Which firmware this remote runs decides how its frames are read, so the
      // profile is chosen per connection rather than once at mount. A platform
      // that cannot report the firmware leaves the reference profile in place.
      const reportedFirmware =
        typeof backend.firmware === 'function'
          ? await backend.firmware(address).catch(() => null)
          : null
      const activeProfile = profileOverride
        ? firmware.profile
        : profileForFirmware(reportedFirmware)
      console.log(
        `[g9n9n-remote] voice profile ${activeProfile.id} (firmware ${reportedFirmware ?? 'unknown'})`,
      )
      session = new VoiceSession(
        handlers => backend.openVoice(address, handlers),
        {
          onStart: episode => {
            sendEpisode(episode, { kind: 'voice', episode })
          },
          onCapture: capture => {
            // A click is not a word: it is ended here rather than sent on, so a
            // run of clicks costs the recognizer nothing and the page still
            // gets the one event that clears its badge.
            if (capture.seconds < MIN_UTTERANCE_SECONDS) {
              sendEpisode(capture.id, { kind: 'voiceEmpty', episode: capture.id })
              forget(capture.id)
              console.log(
                `[g9n9n-remote] skipped a ${Math.round(capture.seconds * 1000)}ms press (episode ${capture.id})`,
              )
              return
            }
            // The page is told which of the two things is happening: waiting
            // for a model, or recognizing. The host keeps the audio either way.
            const phase = recognitionPhase()
            sendEpisode(capture.id, { kind: 'transcribing', episode: capture.id, phase })
            transcriber.enqueue(capture, phase === 'waking')
          },
          onEmpty: episode => {
            // A tap ends that press and nothing else: the page is told which
            // one, so a newer recording keeps its badge.
            sendEpisode(episode, { kind: 'voiceEmpty', episode })
            forget(episode)
          },
          onLink: connected => {
            hub.publish({ kind: 'status', connected })
          },
          // In system-microphone mode the key is the page's shortcut, not a
          // recording: the page toggles exactly as it does for its own key.
          onVoiceKey: () => {
            deliverToFront({ kind: 'voiceKey' })
          },
        },
        activeProfile,
        micMode,
      )
      voiceSession = session
      session.start()
      // The key loop belongs to this remote, so it is stopped by the same call that
      // stops the voice session. Leaving it to the process-wide flag would keep the
      // old remote's edges flowing into the stream after another one was chosen.
      keys = watchKeys(backend, address, {
        publish: event => {
          hub.publish(event)
        },
        onPath: path => {
          keyPath = path
        },
        isStopped: () => cancelled || disposed,
      })
      await keys.done
    })().catch(error => {
      console.warn(
        `[g9n9n-remote] cannot start the remote: ${error instanceof Error ? error.message : String(error)}`,
      )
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
    // A helper child owns a pipe, and a pipe keeps Node's event loop alive: the
    // process can be asked to stop and still sit there because of this plugin.
    // Killing our own child is all this handler does — the host still owns the
    // decision, and its own signal handlers keep running.
    const stopOnSignal = () => {
      try {
        stopRemote()
      } catch {
        /* already down */
      }
    }
    process.on('SIGINT', stopOnSignal)
    process.on('SIGTERM', stopOnSignal)
    return () => {
      process.off('SIGINT', stopOnSignal)
      process.off('SIGTERM', stopOnSignal)
      disposed = true
      stopRemote()
      resetDelivery()
    }
  }, 'g9n9n-remote: remote')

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
        path: TEXT_ROUTE,
        auth: 'anonymous',
        handler: async (req, res) => {
          if (req.method !== 'POST') {
            res.writeHead(405).end()
            return
          }
          const episode = episodeOf(req.url)
          const claimed = bucket.take(episode === 0 ? undefined : episode)
          res.writeHead(200, {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          })
          if (claimed === null) {
            // Nothing for that press: already taken, or older than the age limit.
            res.end(JSON.stringify({ ok: false, reason: 'not-ready' }))
            return
          }
          forget(claimed.episode)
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

  // Which page is in front is a fact only the page can report, and it decides
  // where the next sentence lands. Anonymous for the same reason as the others:
  // the answer is this machine's own state, and a session check would make the
  // remote stop working whenever the page happened not to be admitted.
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: FOCUS_ROUTE,
        auth: 'anonymous',
        handler: (req, res) => {
          if (req.method !== 'POST') {
            res.writeHead(405).end()
            return
          }
          const page = pageOf(req.url)
          if (page === null) {
            res.writeHead(400).end()
            return
          }
          if (paramsOf(req.url).get('focused') === '1') {
            focusedPage = page
            // Whatever is waiting belongs to whoever is in front now: the page that
            // owned it may be gone, and this one can still put it where the caret is.
            flushText(page)
          } else if (focusedPage === page) {
            focusedPage = null
          }
          res.writeHead(204, { 'cache-control': 'no-store' }).end()
        },
      }),
    'g9n9n-remote: focus route',
  )

  // The settings page asks this before showing its permission hint, so the
  // rule never has to be described from memory: the answer comes from the
  // device itself.
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: ACCESS_ROUTE,
        auth: 'anonymous',
        resource: async req => {
          // The platform declares what it needs; this route only forwards it, so the
          // page never carries an instruction that belongs to another OS.
          //
          // The answer is cached by the platform, and the page's own "Check again"
          // button is the one caller that must not be: it exists for a user who just
          // changed something and expects to see the change now.
          const fresh = String(req?.url ?? '').includes('fresh=1')
          const backend = await loadBackend().catch(() => null)
          const access =
            backend === null
              ? accessFor(process.platform)
              : await backend
                  .access(address, { fresh })
                  .catch(() => ({ state: 'unknown', detail: 'the permission probe failed' }))
          // Which path the keys are actually arriving by, when the platform has more
          // than one. The field is omitted, not sent as null: a platform with a single
          // path has nothing to say here, and a null reached the settings page as the
          // macOS wording on Linux.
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

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: MEDIA_KEYS_ROUTE,
        auth: 'anonymous',
        handler: async (req, res) => {
          if (req.method !== 'GET') {
            res.writeHead(405).end()
            return
          }
          const backend = await loadBackend().catch(() => null)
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

  // Discovery and choice for the page. Reading lists, writing selects: a remote
  // is chosen once and remembered, so the settings page can offer the list and
  // the host can keep using the answer after the page closes.
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: DEVICES_ROUTE,
        auth: 'anonymous',
        handler: async (req, res) => {
          const backend = await loadBackend().catch(() => null)
          const send = body => {
            res.writeHead(200, {
              'content-type': 'application/json; charset=utf-8',
              'cache-control': 'no-store',
            })
            res.end(JSON.stringify(body))
          }
          if (backend === null) {
            send({ available: [], chosen: null })
            return
          }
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
      }),
    'g9n9n-remote: device list',
  )

  // The profile is only useful on macOS, but the route is registered everywhere:
  // a page that offers a download link must not 404 on the platform where it is
  // not needed, or the link looks broken rather than inapplicable.
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: PROFILE_ROUTE,
        auth: 'anonymous',
        handler: async (req, res) => {
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            res.writeHead(405).end()
            return
          }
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
            'content-disposition':
              'attachment; filename="g9n9n-remote-bluetooth-logging.mobileconfig"',
            'cache-control': 'no-store',
          })
          res.end(body)
        },
      }),
    'g9n9n-remote: logging profile',
  )

  // One long-lived stream rather than polling: a key press acted on a second
  // late is worse than one that never arrives.
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: EVENTS_ROUTE,
        auth: 'anonymous',
        handler: (req, res) => {
          if (req.method !== 'GET') {
            res.writeHead(405).end()
            return
          }
          res.writeHead(200, {
            'content-type': 'text/event-stream; charset=utf-8',
            'cache-control': 'no-store',
            connection: 'keep-alive',
          })
          // A comment line opens the stream immediately; without it a proxy may
          // hold the response until the first real event, which breaks the
          // reconnect timing the page relies on.
          res.write(': open\n\n')
          const page = pageOf(req.url)
          // One path decides whether this connection is still there: the page's
          // watchdog treats a long silence as death, so a stream that stops
          // heartbeat is a stream the page will replace.
          const heartbeat = setInterval(() => {
            try {
              if (!res.writableEnded) res.write(sseMessage({ kind: 'ping' }))
            } catch {
              // The close handler below owns the cleanup.
            }
          }, HEARTBEAT_MS)
          heartbeat.unref?.()
          const unsubscribe = hub.subscribe(event => {
            // Throwing rather than returning is deliberate: the hub drops a
            // subscriber that throws, and `publishTo` can then answer false for a
            // page it could not reach. A silent return would count as a delivery and
            // leave the words in the bucket forever.
            if (res.writableEnded) throw new Error('the page stream has ended')
            res.write(sseMessage(event))
          }, page)
          // The page may have reported its focus before this stream existed: it
          // starts reporting as soon as the plugin mounts, and it reopens the stream
          // after the host has forgotten. Handing it what is waiting here is the one
          // chance those words have to arrive.
          if (page !== null) {
            lastPage = page
            if (focusedPage === null || focusedPage === page) flushText(page)
          }
          const close = () => {
            clearInterval(heartbeat)
            unsubscribe()
            // Both records describe a connection that is now gone; a page that
            // reconnects reports its focus again.
            if (lastPage === page) lastPage = null
            if (focusedPage === page) focusedPage = null
            if (!res.writableEnded) res.end()
          }
          req.on('close', close)
          res.on('close', close)
        },
      }),
    'g9n9n-remote: event stream',
  )

  // The remote's microphone is a choice this profile keeps, so the page can
  // switch it off without switching anything else off. Read with GET, changed
  // with POST ?mode=…: the body would only ever carry one word, and the focus
  // report next door already speaks this way.
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: MIC_ROUTE,
        auth: 'anonymous',
        handler: (req, res) => {
          const send = body => {
            res.writeHead(200, {
              'content-type': 'application/json; charset=utf-8',
              'cache-control': 'no-store',
            })
            res.end(JSON.stringify(body))
          }
          if (req.method === 'GET') {
            send({ mode: micMode })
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
            writeMicMode(profileDir, wanted)
          } catch (error) {
            console.warn(
              `[g9n9n-remote] cannot store the microphone mode: ${error instanceof Error ? error.message : String(error)}`,
            )
            res.writeHead(500, { 'content-type': 'application/json; charset=utf-8' })
            res.end(JSON.stringify({ error: 'the configuration file could not be written' }))
            return
          }
          micMode = wanted
          // The link is already open in most cases; a mode change must not need a
          // restart, and must not wait for the next reconnect.
          voiceSession?.setMicMode(micMode)
          send({ ok: true, mode: micMode })
        },
      }),
    'g9n9n-remote: microphone mode',
  )
}
