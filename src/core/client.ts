/**
 * Composition root.
 *
 * The plugin owns three things and nothing else: the readiness mirror of the
 * official speech service, the floating instance of the official microphone,
 * and the triggers that press whichever microphone the focus points at. It
 * declares no runtime dependency on any official package: the button and the
 * capture pipeline are compiled into this artifact by `build.mjs`.
 */
import { createElement as h } from 'react'
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import build from 'g9n9n-remote:build'
import { planActivation } from '../dsh/activate.ts'
import { isCapturing } from './capture-state.ts'
import { currentConfig, loadConfig } from './config.ts'
import { installDiagnostics, note, report } from './diagnostics.ts'
import { evaluateOfficial } from './guard.ts'
import { readBaseline, readBootSignals, writeBaseline } from './official-baseline.ts'
import { setVerdict } from './stale.ts'
import { createFace } from '../dsh/face.ts'
import { FloatingMic } from '../floating/view.ts'
import { captureSpan, liveTarget } from '../input/insertion.ts'
import { watchRemoteKeys } from '../remote/remote-keys.ts'
import { createPage } from '../remote/remote-page.ts'
import { recordRemoteEvent } from '../remote/remote-status.ts'
import { clearNotice, clearRecording, showNotice } from '../remote/remote-indicator.ts'
import { createDictation } from '../remote/dictation.ts'
import { runFixedKey, runKeyDefault } from '../remote/key-actions.ts'
import { pressAndHold, release, releaseAll } from '../remote/key-repeat.ts'
import {
  defaultOf,
  isIgnored,
  loadIgnoredKeys,
  loadKeyBindings,
  runBinding,
} from '../remote/key-bindings.ts'
import voiceCss from '../vendor/voice-input/VoiceInput.module.css'
import { DICTS, NAMESPACE } from './locales.ts'
import { createRecorder } from '../dsh/recording.ts'
import { SettingsSection } from '../settings/section.ts'
import { createSpeech } from '../dsh/speech.ts'
import { registerShortcut } from '../dsh/shortcut.ts'
import { isPageClosed, loadSubmitText, loadTriggerText } from './storage.ts'
import { parseTriggers } from '../trigger/expression.ts'
import { startTriggers } from '../trigger/engine.ts'
import { planSubmit } from '../input/submit.ts'

/** Build-generated stylesheet of the reused official component. */
declare const G9N9N_REMOTE_CSS: string

/**
 * Rules that must beat the platform's control styles regardless of load order.
 *
 * The official component sizes its icon buttons to 28/32px with `padding: 0`,
 * but the platform's `.sm` rule also sets `padding: 0 10px` at the same
 * specificity. Whichever stylesheet lands last wins, and when the platform wins
 * the icons are squeezed into a few pixels. A descendant selector raises the
 * specificity above `.sm`, so the outcome no longer depends on ordering.
 */
const PORTAL_CSS =
  [
    `[data-g9n9n-remote-root] .${voiceCss.trigger}`,
    `[data-g9n9n-remote-root] .${voiceCss.roundButton}`,
  ].join(', ') + ' { padding: 0; }\n'

/** Rules this plugin adds on top of the reused stylesheet. */
const EXTRA_CSS = `
/* While a plain field is being recorded, the row replaces its text. */
[data-g9n9n-remote-capturing] { color: transparent !important; caret-color: transparent !important; }
[data-g9n9n-remote-capturing]::placeholder { color: transparent !important; }
`

/** Services the plugin cannot work without; Cordis parks it until they exist. */
export const inject = ['slots', 'locale', 'shortcuts']

/**
 * Report one failure through the shared diagnostics surface.
 * @param kind - failing step.
 * @param error - thrown value.
 */
function fail(kind: string, error: unknown): void {
  report(kind, error)
}

/**
 * Run one press of a remote key: its fixed action, its recorded binding, or
 * its default.
 *
 * One function for all three paths is what lets a held key repeat whatever a
 * press did; the voice key never reaches here because it is not a HID key.
 * @param key - the key that went down.
 * @param source - a real press or the repeat timer.
 * @returns whether the key did anything.
 */
function runRemoteKey(key: string, source: 'down' | 'repeat'): boolean {
  if (runFixedKey(key, source)) return true
  // Read per press so a binding edited in settings applies without a reload.
  if (runBinding(key, loadKeyBindings())) return true
  // A bindable key with a default falls back to it once its recorded
  // combination is gone: deleting a binding restores the key's own meaning.
  const fallback = defaultOf(key)
  return fallback !== undefined && runKeyDefault(fallback)
}

/**
 * Mount the floating microphone, its triggers and its settings page.
 * @param ctx - client plugin context.
 */
export function apply(ctx: any): void {
  installDiagnostics({ build })

  // The boot graph carries the host's artifact revision for the official client
  // entry. Its baseline is per browser session because packaged DSH derives
  // that revision from filesystem metadata, which a relaunch may change.
  const signals = readBootSignals()
  const official = evaluateOfficial({
    rev: signals.rev,
    releaseVersion: signals.releaseVersion,
    builtVersion: build.official,
    baseline: readBaseline(),
  })
  setVerdict(official)
  if (official.adopt && signals.rev !== null)
    writeBaseline({ built: build.official, rev: signals.rev })
  if (official.state === 'changed') {
    console.warn(
      `[g9n9n-remote] 官方语音组件已更新（基线 ${official.baselineRev?.slice(0, 8)} → 当前 ${official.rev?.slice(0, 8)}），建议更新插件。`,
    )
  }
  note({ official })

  try {
    const t = ctx.locale.bind(NAMESPACE)
    ctx.effect(() => ctx.locale.register(NAMESPACE, DICTS))

    // The reused component ships module CSS; it is injected once and removed
    // with the plugin so a reload cannot accumulate stylesheets.
    ctx.effect(() => {
      const style = document.createElement('style')
      style.setAttribute('data-g9n9n-remote-style', '')
      style.textContent = `${G9N9N_REMOTE_CSS}${PORTAL_CSS}${EXTRA_CSS}`
      document.head.appendChild(style)
      return () => {
        style.remove()
      }
    })

    const speech = createSpeech(ctx)
    const recorder = createRecorder()
    ctx.effect(() => recorder.dispose)

    // The setup dialog offers a jump into the voice bundle's detail page only
    // while the Plugins navigation exists, exactly like the official button.
    const navigation = createSnapshotStore(false)
    ctx.inject(['pluginNavigation'], (scope: any) => {
      navigation.set(true)
      scope.effect(() => () => {
        navigation.set(false)
      })
    })

    // Same contract for the account UI: sign-in actions only appear while it exists.
    const signIn = createSnapshotStore(false)
    ctx.inject(['accountSignIn'], (scope: any) => {
      signIn.set(true)
      scope.effect(() => () => {
        signIn.set(false)
      })
    })

    const face = createFace({ ctx, speech, recorder, navigation, signIn })

    ctx.slots.inject('shell.overlay', () =>
      ctx.slots.register(
        {
          name: 'shell.overlay',
          id: 'g9n9n-remote.button',
          locale: NAMESPACE,
          inject: () => face,
        },
        FloatingMic,
      ),
    )

    ctx.effect(() => registerShortcut(ctx, t, fail))

    // Keep readiness live: a speech plugin that mounts later, or a transport
    // hiccup, must not leave the button showing its setup affordance forever.
    ctx.effect(() => {
      void speech.observe()
      return () => speech.dispose()
    })

    // Custom triggers run beside the official shortcut, never instead of it.
    // The list is parsed once per save instead of on every keystroke.
    let voiceTriggers = parseTriggers(loadTriggerText(currentConfig().triggers))
    let submitTriggers = parseTriggers(loadSubmitText(currentConfig().submit))
    const refreshTriggers = (): void => {
      voiceTriggers = parseTriggers(loadTriggerText(currentConfig().triggers))
      submitTriggers = parseTriggers(loadSubmitText(currentConfig().submit))
    }
    // `storage` only fires in other tabs; the settings page also announces its
    // own saves so a recorded trigger works without a reload.
    window.addEventListener('storage', refreshTriggers)
    window.addEventListener('g9n9n-remote:triggers', refreshTriggers)
    ctx.effect(() => {
      const stop = startTriggers([
        {
          triggers: () => (isCapturing() ? [] : voiceTriggers),
          fire: () => {
            planActivation()?.()
          },
        },
        {
          triggers: () => (isCapturing() ? [] : submitTriggers),
          fire: () => {
            planSubmit()?.()
          },
        },
      ])
      return () => {
        stop()
        window.removeEventListener('storage', refreshTriggers)
        window.removeEventListener('g9n9n-remote:triggers', refreshTriggers)
      }
    })
    // The remote's voice key never reaches the browser, so it cannot be a
    // keyboard trigger. The host owns the microphone and does the recognition;
    // this only decides which window the words belong to and where they land.
    ctx.effect(() => {
      // This page's own identity, and its report of whether it is in front. A
      // press's words go to one page, and only the page knows which one is being
      // looked at.
      const page = createPage()
      // The same resolution the shortcut uses, so the two microphones cannot
      // disagree about where a transcript belongs. It never returns null while
      // the composer is mounted, which is what lets the remote work when no field
      // has focus at all.
      const dictation = createDictation({
        t,
        span: () => {
          const target = liveTarget()
          return target === null ? null : captureSpan(target)
        },
        record: recordRemoteEvent,
        // Two audiences: the diagnostics object keeps the last notice for a
        // field report, and the page shows it, because a press that produced no
        // words used to change nothing at all.
        notify: (level, key) => {
          note({ remoteNotice: key })
          showNotice(t(key), level)
        },
      })

      // Reported before the stream exists on purpose: the host holds the words
      // until a page can take them, and the stream's own open reports again.
      page.start()

      // The host learns about the voice key from the firmware itself: when the
      // remote starts streaming, the stream says so, and the host relays it.
      const stopWatching = watchRemoteKeys(
        event => {
          if (event.kind === 'voice') {
            dictation.voice(event.episode)
            return
          }
          if (event.kind === 'transcribing') {
            dictation.transcribing(event.episode)
            return
          }
          // A tap carries no audio at all; saying so beats an insert of nothing.
          if (event.kind === 'voiceEmpty') {
            dictation.empty(event.episode)
            return
          }
          // The host already recognized it; claim the words it is holding.
          if (event.kind === 'textReady') {
            dictation.ready(event.episode)
            return
          }
          if (event.kind === 'textFailed') {
            dictation.failed(event.episode, event.reason)
            return
          }
          // The remote's microphone is switched off, so its key is the same
          // toggle the shortcut drives: once to start, once to stop.
          if (event.kind === 'voiceKey') {
            planActivation()?.()
            return
          }
          // A press, not a release: the remote is a pointer, and waiting for
          // the release would make every caret move feel a beat late.
          if (event.kind === 'key' && event.edge === 'down') {
            // A key the user handed to the system is not the plugin's to handle:
            // no fixed action, no binding, no default. The kernel already
            // delivered the report its own way, and what the system makes of it
            // is the system's business.
            if (isIgnored(event.key, loadIgnoredKeys())) return
            // One path for a fixed action, a recorded binding and a key's
            // default, so the repeat timer runs exactly what the press ran.
            // Every HID key repeats; the voice key never reaches this handler.
            if (runRemoteKey(event.key, 'down')) {
              pressAndHold(event.key, () => {
                runRemoteKey(event.key, 'repeat')
              })
              return
            }
            note({ keyUnbound: event.key })
            return
          }
          if (event.kind === 'key' && event.edge === 'up') {
            release(event.key)
            return
          }
          if (event.kind === 'status') {
            note({ remoteLink: event.connected, remoteKeys: event.keys })
          }
        },
        connected => {
          note({ remoteLink: connected })
          // A reconnection is also how a focus report the host never saw gets
          // recovered: the host may have been reloaded, or mounted after this
          // page, and until it is told it answers from the connection order.
          if (connected) page.start()
        },
        page.id,
      )
      return () => {
        page.stop()
        dictation.stop()
        stopWatching()
        // A message left behind by a dictation that was itself torn down would
        // describe something that no longer exists.
        clearNotice()
        // A hold that outlived the plugin would keep moving a caret that no
        // longer has a listener watching for its release.
        releaseAll()
        // A badge left behind by a recording that was itself torn down would make
        // every later attempt believe one was already showing.
        clearRecording()
      }
    })

    // The policy is deny-by-default; a failed load keeps every plain field off.
    // The section label needs `t`, hence this effect lives inside the block.
    ctx.effect(() => {
      let section: (() => void) | null = null
      let cancelled = false
      void loadConfig()
        .then(config => {
          // The file decides whether the page exists; closing it from inside only
          // silences this exact revision.
          if (cancelled || !config.settingsPage || isPageClosed(config.revision, config.profile))
            return
          // `settings.section` is declared by the settings plugin, so injection is
          // the contract: it waits for the slot and re-registers if it is rebuilt.
          section = ctx.slots.inject('settings.section', () =>
            ctx.slots.register(
              {
                name: 'settings.section',
                id: 'g9n9n-remote',
                order: 70,
                locale: NAMESPACE,
                label: () => t('settings.label'),
              },
              () =>
                h(SettingsSection, {
                  t,
                  profile: config.profile,
                  onClose: () => {
                    section?.()
                    section = null
                  },
                }),
            ),
          )
          note({ section: 'registered' })
        })
        .catch(error => fail('config', error))
      return () => {
        cancelled = true
        section?.()
      }
    })
  } catch (error) {
    // A failure here must never take the official microphone down with it.
    fail('activate', error)
  }
}
