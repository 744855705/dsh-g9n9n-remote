/**
 * The remote's corner of the settings page.
 *
 * Two states, one page: with a remote the voice-key mode and the recent
 * activity matter, without one the keyboard triggers above are the whole
 * story. Both stay visible so the page never hides a control the user may
 * still need, but the hint says which one applies.
 */
import { createElement as h, useEffect, useState } from 'react'
import { onRemoteEvent, remoteEvents, type RemoteEvent } from '../remote-status.ts'
import { STYLE } from './styles.ts'

/** Copy the block needs from the page. */
export interface RemoteBlockProps {
  readonly t: (key: string) => string
  /** Whether a capture succeeded recently, i.e. a remote is actually reachable. */
  readonly connected: boolean
  readonly mode: 'hold' | 'toggle'
  readonly onMode: (next: 'hold' | 'toggle') => void
}

/**
 * Render the remote section.
 * @param props - translator, connection state and the mode switch.
 * @returns the block.
 */
export function RemoteBlock(props: RemoteBlockProps) {
  const { t, connected, mode, onMode } = props
  const [events, setEvents] = useState<RemoteEvent[]>(() => remoteEvents())
  useEffect(() => {
    const stop = onRemoteEvent(() => { setEvents(remoteEvents()) })
    return () => { stop() }
  }, [])

  const modeButton = (value: 'hold' | 'toggle', label: string) => h('button', {
    type: 'button',
    onClick: () => { onMode(value) },
    style: {
      padding: '4px 10px',
      borderRadius: '6px',
      cursor: 'pointer',
      border: '1px solid ' + (mode === value ? 'currentColor' : 'rgba(128,128,128,0.4)'),
      background: mode === value ? 'rgba(128,128,128,0.16)' : 'transparent',
      color: 'inherit',
      font: 'inherit',
      opacity: connected ? 1 : 0.5,
    },
  }, label)

  return h('section', { style: STYLE.list },
    h('div', { style: STYLE.row },
      h('strong', null, t('settings.remote')),
      h('span', { style: STYLE.hint }, connected ? '\u25cf' : '\u25cb')),
    h('p', { style: STYLE.hint }, t('settings.remoteHint')),
    h('div', { style: STYLE.row },
      h('span', { style: STYLE.hint }, t('settings.remoteMode')),
      h('div', { style: { display: 'flex', gap: '8px' } },
        modeButton('hold', t('settings.remoteHold')),
        modeButton('toggle', t('settings.remoteToggle')))),
    h('p', { style: STYLE.hint }, t('settings.remoteRecent')),
    events.length === 0
      ? h('p', { style: STYLE.hint }, t('settings.remoteNone'))
      : h('div', { style: STYLE.list }, events.map((event, index) => h('div', {
          key: String(event.at) + '-' + String(index),
          style: { ...STYLE.hint, color: event.level === 'error' ? '#e5484d' : 'inherit' },
        }, t(event.key)))),
  )
}
