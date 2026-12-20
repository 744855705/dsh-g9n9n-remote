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
import { EventHub } from './dist/host/events.js'
import { registerConfigRouteBeforeMount, registerRoutes } from './dist/host/routes/index.js'
import { watchKeys } from './dist/host/core/keys/key-session.js'
import { TextBucket } from './dist/host/text-bucket.js'
import { Transcriber } from './dist/host/core/transcriber.js'
import { VoiceSession } from './dist/host/core/voice-session.js'
import { Delivery } from './dist/host/core/delivery.js'
import { profileForFirmware, resolveFirmwareProfile } from './dist/host/core/voice-firmware.js'
import { normalizeAddress } from './dist/host/device.js'
import { accessFor, loadBackend } from './dist/host/platform/index.js'
import { readAddressBody } from './dist/host/devices-body.js'
import { readProfile } from './dist/host/platform/darwin/profile.js'

export const name = 'g9n9n-remote'

/** The route needs the host web server; the plugin parks until it exists. */
export const inject = ['webServer', 'profileContext']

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
  // What the host holds for a page that has not asked yet, and where a press's
  // events go. Both are session state: episode numbers restart at 1 on a new
  // link, so text left by the old one must never be claimable by the new.
  const bucket = new TextBucket()
  const delivery = new Delivery(hub, () => bucket.peek())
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

  // The state the routes read: the values the session machine changes arrive
  // as getters, so a route always sees the current choice rather than the one
  // that existed when it was registered.
  const routes = {
    profileDir,
    hub,
    bucket,
    delivery,
    readConfigPayload,
    readAddressBody,
    readProfile,
    loadBackend,
    accessFor,
    writeRemoteAddress,
    writeMicMode,
    address: () => address,
    keyPath: () => keyPath,
    micMode: () => micMode,
    setMicMode: mode => {
      micMode = mode
    },
    setAddress: next => {
      address = next
    },
    connectRemote: () => connectRemote(),
    voiceSession: () => voiceSession,
  }
  // The page asks for its configuration before the remote exists, which is the
  // position this route has always had.
  registerConfigRouteBeforeMount(ctx, routes)

  /** Drop everything that belongs to the current remote session. */
  const resetDelivery = () => {
    bucket.clear()
    transcriber.clear()
    delivery.reset()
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
      delivery.send(capture.id, {
        kind: 'textReady',
        episode: capture.id,
        seconds: capture.seconds,
      })
    },
    failed: (capture, reason) => {
      delivery.send(capture.id, { kind: 'textFailed', episode: capture.id, reason })
      delivery.forget(capture.id)
    },
    // The model finished loading: the press moves from "waking" to
    // "recognizing", which is the only phase change the page cannot see.
    phase: (capture, phase) => {
      delivery.send(capture.id, { kind: 'transcribing', episode: capture.id, phase })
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
  /** Which connection attempt is current; older async work must not start links. */
  let connectGeneration = 0

  const connectRemote = () => {
    stopRemote()
    if (disposed) return
    const generation = ++connectGeneration
    const isDisposed = () => disposed
    let selectedAddress = address
    let session = null
    let cancelled = false
    let keys = null
    const stale = () => cancelled || disposed || generation !== connectGeneration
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
      if (stale()) return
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
      if (selectedAddress === null) {
        selectedAddress = normalizeAddress(await backend.choose(null))
        if (stale()) return
        if (selectedAddress !== null) address = selectedAddress
      }
      if (stale()) return
      if (selectedAddress === null) {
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
        if (stale()) return
        hub.publish({ kind: 'status', connected: false, reason: why?.detail })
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
        if (stale() || seen.length > 0) return
        discoveryRetry = setTimeout(() => {
          discoveryRetry = null
          if (!disposed && generation === connectGeneration) connectRemote()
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
      const access = await backend.access(selectedAddress).catch(() => null)
      if (stale()) return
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
          ? await backend.firmware(selectedAddress).catch(() => null)
          : null
      if (stale()) return
      const activeProfile = profileOverride
        ? firmware.profile
        : profileForFirmware(reportedFirmware)
      console.log(
        `[g9n9n-remote] voice profile ${activeProfile.id} (firmware ${reportedFirmware ?? 'unknown'})`,
      )
      if (stale()) return
      session = new VoiceSession(
        handlers => backend.openVoice(selectedAddress, handlers),
        {
          onStart: episode => {
            if (stale()) return
            delivery.send(episode, { kind: 'voice', episode })
          },
          onCapture: capture => {
            if (stale()) return
            // A click is not a word: it is ended here rather than sent on, so a
            // run of clicks costs the recognizer nothing and the page still
            // gets the one event that clears its badge.
            if (capture.seconds < MIN_UTTERANCE_SECONDS) {
              delivery.send(capture.id, { kind: 'voiceEmpty', episode: capture.id })
              delivery.forget(capture.id)
              console.log(
                `[g9n9n-remote] skipped a ${Math.round(capture.seconds * 1000)}ms press (episode ${capture.id})`,
              )
              return
            }
            // The page is told which of the two things is happening: waiting
            // for a model, or recognizing. The host keeps the audio either way.
            const phase = recognitionPhase()
            delivery.send(capture.id, { kind: 'transcribing', episode: capture.id, phase })
            transcriber.enqueue(capture, phase === 'waking')
          },
          onEmpty: episode => {
            if (stale()) return
            // A tap ends that press and nothing else: the page is told which
            // one, so a newer recording keeps its badge.
            delivery.send(episode, { kind: 'voiceEmpty', episode })
            delivery.forget(episode)
          },
          onLink: connected => {
            if (stale()) return
            hub.publish({ kind: 'status', connected })
          },
          // In system-microphone mode the key is the page's shortcut, not a
          // recording: the page toggles exactly as it does for its own key.
          onVoiceKey: () => {
            if (stale()) return
            delivery.front({ kind: 'voiceKey' })
          },
        },
        activeProfile,
        micMode,
        activeProfile.keepAliveMs,
        selectedAddress,
      )
      if (stale()) {
        session.stop()
        return
      }
      voiceSession = session
      session.start()
      // The key loop belongs to this remote, so it is stopped by the same call that
      // stops the voice session. Leaving it to the process-wide flag would keep the
      // old remote's edges flowing into the stream after another one was chosen.
      keys = watchKeys(backend, selectedAddress, {
        publish: event => {
          if (stale()) return
          hub.publish(event)
        },
        onPath: path => {
          if (stale()) return
          keyPath = path
        },
        isStopped: () => stale(),
      })
      if (stale()) {
        keys.stop()
        return
      }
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

  registerRoutes(ctx, routes)
}
