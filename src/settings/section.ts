/**
 * The plugin's own settings page.
 *
 * The page is the remote: a drawing whose keys are the controls, an inspector
 * that explains whichever key is selected, the one permission the platform may
 * need, and the two trigger lists. Nothing here decides behaviour — the drawing
 * selects, the inspector edits, and the host owns the rest.
 */
import { createElement as h, useEffect, useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { setCapturing as setGlobalCapturing } from '../core/capture-state.ts'
import { currentConfig } from '../core/config.ts'
import {
  loadSubmitText,
  loadTriggerText,
  saveSubmitText,
  saveTriggerText,
} from '../core/storage.ts'
import { expressionOf } from '../trigger/expression.ts'
import { Notice } from '../components/notice.ts'
import { AccessBlock } from './access-block.ts'
import { DeviceBlock } from './device-block.ts'
import { MediaKeyBlock } from './media-key-block.ts'
import { MicModeBlock } from './mic-mode-block.ts'
import { KeyInspector } from './key-inspector.ts'
import { RemoteMap } from './remote-map.ts'
import { versionRows } from './version-rows.ts'
import { staleNotice } from './stale-notice.ts'
import { STYLE } from './styles.ts'

/** The two independent trigger lists the page edits. */
type Column = 'voice' | 'submit'

/** Same-tab signal: `storage` only reaches other tabs, so the engine needs this. */
const TRIGGERS_CHANGED = 'g9n9n-remote:triggers'

/** Locale key naming each key the drawing can select. */
const KEY_NAME: Record<string, string> = {
  up: 'settings.keyUp',
  down: 'settings.keyDown',
  left: 'settings.keyLeft',
  right: 'settings.keyRight',
  ok: 'settings.keyOk',
  back: 'settings.keyBack',
  voice: 'settings.keyVoice',
  ring: 'settings.keyRing',
  home: 'settings.key.home',
  mute: 'settings.key.mute',
  youtube: 'settings.key.youtube',
  netflix: 'settings.key.netflix',
  power: 'settings.key.power',
  input: 'settings.key.input',
  volume_up: 'settings.keyVolumeUp',
  volume_down: 'settings.keyVolumeDown',
}

/**
 * Tell the running engine that a list changed.
 */
function announceChange(): void {
  try {
    window.dispatchEvent(new Event(TRIGGERS_CHANGED))
  } catch {
    // A page without a window (tests) simply has no engine to notify.
  }
}

/**
 * Render one editable trigger list.
 * @param props - translator, copy, values and callbacks.
 * @returns the column.
 */
function TriggerColumn(props: any) {
  const { t, title, hint, values, capturing, onToggle, onRemove } = props
  return h(
    'section',
    { style: STYLE.list },
    h(
      'div',
      { style: STYLE.row },
      h('strong', null, title),
      h(
        Button,
        { variant: capturing ? 'primary' : 'outline', onClick: onToggle },
        capturing ? t('settings.capturing') : t('settings.capture'),
      ),
    ),
    h('p', { style: STYLE.hint }, hint),
    values.length === 0
      ? h('p', { style: STYLE.hint }, t('settings.empty'))
      : h(
          'div',
          { style: STYLE.list },
          values.map((value: string) =>
            h(
              'div',
              { key: value, style: STYLE.row },
              h('code', null, value),
              h(
                Button,
                { variant: 'outline', onClick: () => onRemove(value) },
                t('settings.remove'),
              ),
            ),
          ),
        ),
  )
}

/**
 * Render the settings page.
 * @param props - translator, profile name.
 * @returns the section body.
 */
export function SettingsSection(props: any) {
  const { t } = props
  const [voice, setVoice] = useState<string[]>(() => loadTriggerText(currentConfig().triggers))
  const [submit, setSubmit] = useState<string[]>(() => loadSubmitText(currentConfig().submit))
  const [capturing, setCapturing] = useState<Column | null>(null)
  const [message, setMessage] = useState('')
  const [selected, setSelected] = useState('ok')

  useEffect(() => {
    if (capturing === null) return undefined
    // The engine goes quiet while recording, or the combination being added
    // would fire the action it is meant to configure.
    setGlobalCapturing(true)
    const capture = (event: KeyboardEvent | MouseEvent): void => {
      const expression = expressionOf(event)
      if (expression === null) {
        if ('button' in event || !event.code) return
        setMessage(`${t('settings.rejected')} ${event.code}`)
        return
      }
      event.preventDefault()
      event.stopPropagation()
      if (capturing === 'voice') {
        const next = [...voice.filter(entry => entry !== expression), expression]
        setVoice(next)
        saveTriggerText(next)
        announceChange()
      } else {
        const next = [...submit.filter(entry => entry !== expression), expression]
        setSubmit(next)
        saveSubmitText(next)
        announceChange()
      }
      setMessage(`${t('settings.captured')} ${expression}`)
      setCapturing(null)
    }
    window.addEventListener('keydown', capture, true)
    window.addEventListener('mousedown', capture, true)
    return () => {
      window.removeEventListener('keydown', capture, true)
      window.removeEventListener('mousedown', capture, true)
      setGlobalCapturing(false)
    }
  }, [capturing, voice, submit, t])

  const remove = (column: Column, value: string): void => {
    if (column === 'voice') {
      const next = voice.filter(entry => entry !== value)
      setVoice(next)
      saveTriggerText(next)
      announceChange()
    } else {
      const next = submit.filter(entry => entry !== value)
      setSubmit(next)
      saveSubmitText(next)
      announceChange()
    }
  }
  const toggle = (column: Column): void => {
    setMessage('')
    setCapturing(current => (current === column ? null : column))
  }

  const notice = staleNotice(t)
  const nameKey = KEY_NAME[selected]

  return h(
    'div',
    { style: STYLE.page },
    notice === null ? null : h(Notice, notice),

    // The remote itself is the first thing on the page and the only control.
    h(RemoteMap, { selected, onSelect: setSelected, t }),
    h(KeyInspector, { t, selected, name: nameKey === undefined ? selected : t(nameKey) }),

    h(DeviceBlock, { t }),
    h(AccessBlock, { t }),
    h(MediaKeyBlock, { t }),
    h(MicModeBlock, { t }),

    h(TriggerColumn, {
      t,
      title: t('settings.voice'),
      hint: t('settings.voiceHint'),
      values: voice,
      capturing: capturing === 'voice',
      onToggle: () => toggle('voice'),
      onRemove: (value: string) => remove('voice', value),
    }),
    h(TriggerColumn, {
      t,
      title: t('settings.submit'),
      hint: t('settings.submitHint'),
      values: submit,
      capturing: capturing === 'submit',
      onToggle: () => toggle('submit'),
      onRemove: (value: string) => remove('submit', value),
    }),

    // Version rows stay at the bottom: they answer "which build is this?"
    // during a field report, which is when the top of the page is unusable.
    h(
      'div',
      { style: STYLE.list },
      versionRows(t).map(row =>
        h(
          'div',
          { key: row.label, style: STYLE.row },
          h('span', { style: STYLE.hint }, row.label),
          h('code', null, row.value),
        ),
      ),
    ),

    message === '' ? null : h('p', { style: STYLE.hint }, message),
  )
}
