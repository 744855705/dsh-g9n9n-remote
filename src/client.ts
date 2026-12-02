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
import { planActivation } from './activate.ts'
import { isCapturing } from './capture-state.ts'
import { currentConfig, loadConfig } from './config.ts'
import { installDiagnostics, note, report } from './diagnostics.ts'
import { evaluateOfficial } from './guard.ts'
import { readBaseline, readBootSignals, writeBaseline } from './official-baseline.ts'
import { setVerdict } from './stale.ts'
import { createFace } from './face.ts'
import { FloatingMic } from './floating/view.ts'
import type { InsertionSpan } from './insertion.ts'
import { recordRemoteEvent } from './remote-status.ts'
import { runRemoteDictation } from './remote-trigger.ts'
import { classify } from './targets.ts'
import { findSurface } from './surfaces.ts'
import voiceCss from './vendor/voice-input/VoiceInput.module.css'
import { DICTS, NAMESPACE } from './locales.ts'
import { createRecorder } from './recording.ts'
import { SettingsSection } from './settings/section.ts'
import { createSpeech } from './speech.ts'
import { registerShortcut } from './shortcut.ts'
import { isPageClosed, loadSubmitText, loadTriggerText } from './storage.ts'
import { parseTriggers } from './trigger/expression.ts'
import { startTriggers } from './trigger/engine.ts'
import { planSubmit } from './submit.ts'

/** Build-generated stylesheet of the reused official component. */
declare const VOICE_ANYWHERE_CSS: string

/**
 * Rules that must beat the platform's control styles regardless of load order.
 *
 * The official component sizes its icon buttons to 28/32px with `padding: 0`,
 * but the platform's `.sm` rule also sets `padding: 0 10px` at the same
 * specificity. Whichever stylesheet lands last wins, and when the platform wins
 * the icons are squeezed into a few pixels. A descendant selector raises the
 * specificity above `.sm`, so the outcome no longer depends on ordering.
 */
const PORTAL_CSS = [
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
 * Mount the floating microphone, its triggers and its settings page.
 * @param ctx - client plugin context.
 */
export function apply(ctx: any): void {
  installDiagnostics({ build })

  // The boot graph carries a content hash of the official client entry, so the
  // comparison needs no filesystem and behaves the same on every platform.
  const signals = readBootSignals()
  const official = evaluateOfficial({
    rev: signals.rev,
    releaseVersion: signals.releaseVersion,
    builtVersion: build.official,
    baseline: readBaseline(),
  })
  setVerdict(official)
  if (official.adopt && signals.rev !== null) writeBaseline({ built: build.official, rev: signals.rev })
  if (official.state === 'changed') {
    console.warn(`[g9n9n-remote] 官方语音组件已更新（基线 ${official.baselineRev?.slice(0, 8)} → 当前 ${official.rev?.slice(0, 8)}），建议更新插件。`)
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
      style.textContent = `${VOICE_ANYWHERE_CSS}${PORTAL_CSS}${EXTRA_CSS}`
      document.head.appendChild(style)
      return () => { style.remove() }
    })

    const speech = createSpeech(ctx)
    const recorder = createRecorder()
    ctx.effect(() => recorder.dispose)

    // The setup dialog offers a jump into the voice bundle's detail page only
    // while the Plugins navigation exists, exactly like the official button.
    const navigation = createSnapshotStore(false)
    ctx.inject(['pluginNavigation'], (scope: any) => {
      navigation.set(true)
      scope.effect(() => () => { navigation.set(false) })
    })

    // Same contract for the account UI: sign-in actions only appear while it exists.
    const signIn = createSnapshotStore(false)
    ctx.inject(['accountSignIn'], (scope: any) => {
      signIn.set(true)
      scope.effect(() => () => { signIn.set(false) })
    })

    const face = createFace({ ctx, speech, recorder, navigation, signIn })

    ctx.slots.inject('shell.overlay', () => ctx.slots.register({
      name: 'shell.overlay',
      id: 'g9n9n-remote.button',
      locale: NAMESPACE,
      inject: () => face,
    }, FloatingMic))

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
        { triggers: () => (isCapturing() ? [] : voiceTriggers), fire: () => { planActivation()?.() } },
        { triggers: () => (isCapturing() ? [] : submitTriggers), fire: () => { planSubmit()?.() } },
      ])
      return () => {
        stop()
        window.removeEventListener('storage', refreshTriggers)
        window.removeEventListener('g9n9n-remote:triggers', refreshTriggers)
      }
    })
    // The remote's voice key never reaches the browser, so it cannot be a
    // keyboard trigger. The host owns the microphone; this only decides when to
    // ask, and where the words go.
    ctx.effect(() => {
      const controller = new AbortController()
      let running = false
      let cancel: (() => void) | null = null

      const start = (): void => {
        if (running) return
        running = true
        const own = new AbortController()
        cancel = () => { own.abort() }
        const spanNow = (): InsertionSpan | null => {
          const surface = findSurface()
          if (surface !== null) return { element: surface.field, kind: surface.fieldKind }
          const focused = classify(document.activeElement)
          return focused === null ? null : { element: focused.element, kind: focused.kind }
        }
        void runRemoteDictation({
          speech: () => ({
            transcribe: async (request: { audioBase64: string }, signal: AbortSignal) => {
              const result = await speech.transcribe(request, signal)
              // The Remote answers with an envelope; the caller wants the value.
              if (result !== null && typeof result === 'object' && 'ok' in result) {
                if ((result as { ok: boolean }).ok !== true) throw new Error('speech refused')
                return (result as { value: { text: string } }).value
              }
              return result as { text: string }
            },
          }),
          span: spanNow,
          notify: (level, key) => {
            recordRemoteEvent(level, key)
            note({ remoteNotice: key })
          },
          say: key => t(key),
        }, own.signal).finally(() => { running = false; cancel = null })
      }

      const onKey = (event: Event): void => {
        const detail = (event as CustomEvent<{ key?: string }>).detail
        if (detail?.key !== 'voice') return
        start()
      }
      // The host forwards a key press here; nothing else in the page can see it.
      window.addEventListener('g9n9n-remote:key', onKey)
      return () => {
        cancel?.()
        controller.abort()
        window.removeEventListener('g9n9n-remote:key', onKey)
      }
    })

    // The policy is deny-by-default; a failed load keeps every plain field off.
    // The section label needs `t`, hence this effect lives inside the block.
    ctx.effect(() => {
      let section: (() => void) | null = null
      let cancelled = false
      void loadConfig().then(config => {

        // The file decides whether the page exists; closing it from inside only
        // silences this exact revision.
        if (cancelled || !config.settingsPage || isPageClosed(config.revision, config.profile)) return
        // `settings.section` is declared by the settings plugin, so injection is
        // the contract: it waits for the slot and re-registers if it is rebuilt.
        section = ctx.slots.inject('settings.section', () => ctx.slots.register(
          { name: 'settings.section', id: 'g9n9n-remote', order: 70, locale: NAMESPACE, label: () => t('settings.label') },
          () => h(SettingsSection, { t, profile: config.profile, onClose: () => { section?.(); section = null } }),
        ))
        note({ section: 'registered' })
      }).catch(error => fail('config', error))
      return () => { cancelled = true; section?.() }
    })
  } catch (error) {
    // A failure here must never take the official microphone down with it.
    fail('activate', error)
  }
}
