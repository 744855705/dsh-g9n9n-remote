/**
 * Which remote this profile uses.
 *
 * One remote is the normal case, and the host adopts it without asking — a
 * question with one possible answer is not worth a control. Two remotes of the
 * same model are indistinguishable by anything but their address, so a list is
 * the only honest way to pick one, and it appears only when there is a choice.
 */
import { createElement as h, useEffect, useState } from 'react'
import { STYLE } from './styles.ts'

/** Where the host lists and accepts the choice. */
const DEVICES_URL = '/g9n9n-remote/devices'

/** One connected remote. */
interface Found {
  readonly address: string
  readonly name: string
}

/** What the host answers. */
interface DevicesReply {
  readonly available: readonly Found[]
  readonly chosen: string | null
}

/**
 * Read the connected remotes and the current choice.
 * @returns the reply, or null when the host route is not mounted.
 */
async function readDevices(): Promise<DevicesReply | null> {
  try {
    const response = await fetch(DEVICES_URL, { cache: 'no-store' })
    if (!response.ok) return null
    return (await response.json()) as DevicesReply
  } catch {
    return null
  }
}

/**
 * Render the remote selector.
 * @param props - translator.
 * @returns the block, or null when the host has no answer.
 */
export function DeviceBlock(props: { t: (key: string) => string }) {
  const { t } = props
  const [state, setState] = useState<DevicesReply | null>(null)
  const [busy, setBusy] = useState(false)

  const refresh = (): void => {
    void readDevices().then(setState)
  }
  useEffect(() => {
    refresh()
    // The host adopts a remote as soon as it connects, so a page that was already
    // open has to ask again when the user comes back to it: the device list has no
    // live feed of its own. Listening to focus is free; polling would not be.
    if (typeof window === 'undefined') return
    const again = (): void => {
      refresh()
    }
    window.addEventListener('focus', again)
    document.addEventListener('visibilitychange', again)
    return () => {
      window.removeEventListener('focus', again)
      document.removeEventListener('visibilitychange', again)
    }
  }, [])

  if (state === null) return null

  const choose = (address: string): void => {
    setBusy(true)
    void fetch(DEVICES_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ address }),
    })
      .then(async response => {
        if (response.ok) setState((await response.json()) as DevicesReply)
      })
      .finally(() => {
        setBusy(false)
      })
  }

  const none = state.available.length === 0
  const single = state.available.length === 1
  // Whether the remote in use is among the connected ones. A remembered address
  // that is not here — a unit replaced, a paired-then-removed remote, and on
  // macOS a peripheral whose per-host identifier changed — is a selection that
  // has to be makeable, however few remotes are connected right now.
  const chosenHere =
    state.chosen !== null && state.available.some(found => found.address === state.chosen)
  const needsChoice = !none && !chosenHere

  return h(
    'section',
    { style: STYLE.list },
    h(
      'div',
      { style: STYLE.row },
      h('strong', null, t('settings.device')),
      h(
        'span',
        { style: STYLE.hint },
        none
          ? t('settings.deviceNone')
          : needsChoice
            ? single
              ? t('settings.deviceStale')
              : t('settings.deviceMany')
            : single
              ? t('settings.deviceOnly')
              : t('settings.deviceMany'),
      ),
    ),

    // One connected remote that is also the one in use is not a choice. One
    // connected remote that is *not* the one in use is: the selector has to be
    // there, or the only remote on the machine cannot be picked at all.
    !needsChoice
      ? null
      : h(
          'select',
          {
            value: state.chosen ?? '',
            disabled: busy,
            onChange: (event: { target: { value: string } }) => {
              choose(event.target.value)
            },
            style: {
              padding: '6px 8px',
              borderRadius: '6px',
              font: 'inherit',
              background: 'transparent',
              color: 'inherit',
              border: '1px solid rgba(128,128,128,0.4)',
            },
          },
          // The remembered remote is offered as a selectable-but-disabled entry so the
          // list does not silently claim the first connected one is what is in use.
          state.chosen === null || chosenHere
            ? null
            : h(
                'option',
                { key: state.chosen, value: state.chosen, disabled: true },
                `${state.chosen} · ${t('settings.deviceGone')}`,
              ),
          ...state.available.map(found =>
            h(
              'option',
              { key: found.address, value: found.address },
              `${found.name} · ${found.address}`,
            ),
          ),
        ),

    single && !needsChoice
      ? h('p', { style: STYLE.hint }, `${state.available[0].name} · ${state.available[0].address}`)
      : null,
  )
}
