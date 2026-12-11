/**
 * Which microphone the remote's voice key drives.
 *
 * The choice belongs to the profile, not to the operating system: the same
 * setting is stored in the profile's configuration and applied by the
 * cross-platform host core, so the switch is offered wherever the plugin runs.
 * When this machine has no remote link at all, the block says so instead of
 * pretending the switch will do something here.
 */
import { createElement as h, useEffect, useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { currentConfig, type MicMode } from '../core/config.ts'
import { STYLE } from './styles.ts'

/** Where the host reports and accepts the microphone mode. */
const MIC_URL = '/g9n9n-remote/mic'

/** Where the host reports whether this platform can reach a remote at all. */
const ACCESS_URL = '/g9n9n-remote/access'

/**
 * Read the mode the host is using.
 * @returns the mode; the loaded configuration when the route cannot answer.
 */
async function readMode(): Promise<MicMode> {
  try {
    const response = await fetch(MIC_URL, { cache: 'no-store' })
    if (!response.ok) return currentConfig().micMode
    const body = (await response.json()) as { mode?: unknown }
    return body.mode === 'system' ? 'system' : 'remote'
  } catch {
    return currentConfig().micMode
  }
}

/**
 * Ask the host to switch microphones.
 * @param mode - the mode to use from now on.
 * @returns the mode in force, or null when the host refused.
 */
async function writeMode(mode: MicMode): Promise<MicMode | null> {
  try {
    const response = await fetch(`${MIC_URL}?mode=${mode}`, { method: 'POST' })
    if (!response.ok) return null
    const body = (await response.json()) as { mode?: unknown }
    return body.mode === 'system' ? 'system' : 'remote'
  } catch {
    return null
  }
}

/**
 * Whether this platform has a remote link for the sound key to arrive over.
 * @returns false only when the host says the platform is unsupported.
 */
async function hasRemoteLink(): Promise<boolean> {
  try {
    const response = await fetch(ACCESS_URL, { cache: 'no-store' })
    if (!response.ok) return true
    const body = (await response.json()) as { state?: unknown }
    return body.state !== 'unsupported'
  } catch {
    return true
  }
}

/**
 * Render the microphone switch.
 * @param props - translator.
 * @returns the block.
 */
export function MicModeBlock(props: { t: (key: string) => string }) {
  const { t } = props
  const [mode, setMode] = useState<MicMode>(currentConfig().micMode)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [supported, setSupported] = useState(true)

  useEffect(() => {
    let cancelled = false
    void readMode().then(next => {
      if (!cancelled) setMode(next)
    })
    void hasRemoteLink().then(ok => {
      if (!cancelled) setSupported(ok)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const choose = (next: MicMode): void => {
    if (next === mode || saving) return
    setSaving(true)
    setFailed(false)
    void writeMode(next).then(saved => {
      setSaving(false)
      if (saved === null) {
        setFailed(true)
        return
      }
      setMode(saved)
    })
  }

  return h(
    'section',
    { style: STYLE.list },
    h(
      'div',
      { style: STYLE.row },
      h('strong', null, t('settings.mic')),
      h(
        'span',
        { style: STYLE.hint },
        `${t('settings.keysState')}: ${mode === 'remote' ? t('settings.micOn') : t('settings.micOff')}`,
      ),
    ),
    h(
      'div',
      { style: STYLE.actions },
      h(
        Button,
        {
          variant: 'outline',
          onClick: () => {
            choose(mode === 'remote' ? 'system' : 'remote')
          },
        },
        mode === 'remote' ? t('settings.micDisable') : t('settings.micEnable'),
      ),
    ),
    h('p', { style: STYLE.hint }, t('settings.micHint')),
    supported ? null : h('p', { style: STYLE.hint }, t('settings.micUnsupported')),
    failed ? h('p', { style: STYLE.hint }, t('settings.micFailed')) : null,
  )
}
