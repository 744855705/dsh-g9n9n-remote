/**
 * What one selected key does, and — when it is bindable — how to change it.
 *
 * Selecting a key on the drawing lands here, so the page has one inspector
 * instead of a drawing plus a parallel list of identical rows. Fixed keys explain
 * themselves and offer nothing to edit; bindable keys record a combination exactly
 * the way a trigger does.
 */
import { createElement as h, useEffect, useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { expressionOf } from '../trigger/expression.ts'
import {
  BINDABLE_KEYS,
  HID_KEYS,
  defaultOf,
  loadIgnoredKeys,
  loadKeyBindings,
  saveIgnoredKeys,
  saveKeyBindings,
  withBinding,
  withIgnored,
} from '../remote/key-bindings.ts'
import { STYLE } from './styles.ts'

/** The fixed keys and the sentence that explains each. */
const FIXED_DESCRIPTION: Record<string, string> = {
  up: 'settings.keyUpHint',
  down: 'settings.keyDownHint',
  left: 'settings.keyLeftHint',
  right: 'settings.keyRightHint',
  ok: 'settings.keyOkHint',
  back: 'settings.keyBackHint',
  volume_up: 'settings.keyVolumeUpHint',
  volume_down: 'settings.keyVolumeDownHint',
  voice: 'settings.keyVoiceHint',
  ring: 'settings.keyRingHint',
}

/**
 * Render the inspector for one key.
 * @param props - translator, the selected key, and the key's display name.
 * @returns the panel.
 */
export function KeyInspector(props: {
  t: (key: string) => string
  selected: string
  name: string
}) {
  const { t, selected, name } = props
  const [bindings, setBindings] = useState(() => loadKeyBindings())
  const [recording, setRecording] = useState(false)
  const [message, setMessage] = useState('')
  const [ignored, setIgnored] = useState<string[]>(() => [...loadIgnoredKeys()])

  // A binding recorded for one key must not leak into the next selection.
  useEffect(() => {
    setRecording(false)
    setMessage('')
  }, [selected])

  useEffect(() => {
    if (!recording) return undefined
    const capture = (event: KeyboardEvent | MouseEvent): void => {
      const expression = expressionOf(event)
      if (expression === null) return
      event.preventDefault()
      event.stopPropagation()
      const next = withBinding(bindings, selected, expression)
      setBindings(next)
      saveKeyBindings(next)
      setMessage(`${t('settings.captured')} ${expression}`)
      setRecording(false)
    }
    window.addEventListener('keydown', capture, true)
    window.addEventListener('mousedown', capture, true)
    return () => {
      window.removeEventListener('keydown', capture, true)
      window.removeEventListener('mousedown', capture, true)
    }
  }, [recording, bindings, selected, t])

  const bindable = (BINDABLE_KEYS as readonly string[]).includes(selected)
  const fixedHint = FIXED_DESCRIPTION[selected]
  const bound = bindings[selected]
  // Every HID key can be handed to the system; the voice key is governed by the
  // microphone switch and the ring is not a key, so neither offers this.
  const controllable = (HID_KEYS as readonly string[]).includes(selected)
  const ignoring = ignored.includes(selected)
  // What the key does while it has no recorded combination. Showing it is
  // what makes "remove" read as "back to the default" rather than "now dead".
  const fallback = bindable ? defaultOf(selected) : undefined
  const fallbackText =
    fallback === undefined
      ? null
      : fallback.kind === 'action'
        ? t('settings.keyDefaultBackspace')
        : fallback.expression

  const clear = (): void => {
    const next = withBinding(bindings, selected, '')
    setBindings(next)
    saveKeyBindings(next)
  }

  /**
   * Hand one key to the system, or take it back.
   *
   * The binding is kept rather than deleted: passing the key through is a
   * pause, and taking it back should restore what was there.
   * @param next - whether the plugin should stop handling the key.
   */
  const setIgnoring = (next: boolean): void => {
    const list = withIgnored(ignored, selected, next)
    setIgnored([...list])
    saveIgnoredKeys(list)
    // A recording started under the old state would capture the click itself.
    setRecording(false)
    setMessage('')
  }

  return h(
    'section',
    { style: STYLE.list },
    h(
      'div',
      { style: STYLE.row },
      h('strong', null, name),
      h(
        'code',
        { style: STYLE.hint },
        bindable ? t('settings.keysBindable') : t('settings.keysFixed'),
      ),
    ),

    // A key with one meaning says what it is; a key the user owns shows its binding.
    fixedHint === undefined ? null : h('p', { style: STYLE.hint }, t(fixedHint)),

    // The state and the action are separate rows on purpose: a button labelled
    // with the state it would produce reads as if it were the state itself.
    controllable
      ? h(
          'div',
          { style: STYLE.row },
          h('span', { style: STYLE.hint }, t('settings.keysState')),
          h('strong', null, ignoring ? t('settings.keysHandedOver') : t('settings.keysHandled')),
        )
      : null,

    controllable
      ? h(
          'div',
          { style: STYLE.actions },
          h(
            Button,
            {
              variant: 'outline',
              onClick: () => {
                setIgnoring(!ignoring)
              },
            },
            ignoring ? t('settings.keysTakeBack') : t('settings.keysTakeOver'),
          ),
        )
      : null,

    ignoring ? h('p', { style: STYLE.hint }, t('settings.keysIgnoredHint')) : null,

    bindable && !ignoring
      ? h(
          'div',
          { style: STYLE.actions },
          bound !== undefined
            ? h('code', null, bound)
            : fallbackText === null
              ? h('span', { style: STYLE.hint }, t('settings.keysUnbound'))
              : h('span', { style: STYLE.hint }, `${t('settings.keysDefault')}: ${fallbackText}`),
          h(
            Button,
            {
              variant: recording ? 'primary' : 'outline',
              onClick: () => {
                setMessage('')
                setRecording(current => !current)
              },
            },
            recording ? t('settings.capturing') : t('settings.keysBind'),
          ),
          bound === undefined
            ? null
            : h(
                Button,
                { variant: 'outline', onClick: clear },
                fallbackText === null ? t('settings.remove') : t('settings.keysRestoreDefault'),
              ),
        )
      : null,

    message === '' ? null : h('p', { style: STYLE.hint }, message),
  )
}
