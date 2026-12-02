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
import { BINDABLE_KEYS, loadKeyBindings, saveKeyBindings, withBinding } from '../remote/key-bindings.ts'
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

  // A binding recorded for one key must not leak into the next selection.
  useEffect(() => { setRecording(false); setMessage('') }, [selected])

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

  const clear = (): void => {
    const next = withBinding(bindings, selected, '')
    setBindings(next)
    saveKeyBindings(next)
  }

  return h('section', { style: STYLE.list },
    h('div', { style: STYLE.row },
      h('strong', null, name),
      h('code', { style: STYLE.hint },
        bindable ? t('settings.keysBindable') : t('settings.keysFixed'))),

    // A key with one meaning says what it is; a key the user owns shows its binding.
    fixedHint === undefined ? null : h('p', { style: STYLE.hint }, t(fixedHint)),

    bindable
      ? h('div', { style: STYLE.actions },
          bound === undefined
            ? h('span', { style: STYLE.hint }, t('settings.keysUnbound'))
            : h('code', null, bound),
          h(Button, {
            variant: recording ? 'primary' : 'outline',
            onClick: () => { setMessage(''); setRecording((current) => !current) },
          }, recording ? t('settings.capturing') : t('settings.keysBind')),
          bound === undefined ? null : h(Button, { variant: 'outline', onClick: clear }, t('settings.remove')))
      : null,

    message === '' ? null : h('p', { style: STYLE.hint }, message),
  )
}
