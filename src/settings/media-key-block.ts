/**
 * The system switch that decides whether a media key launches a player.
 *
 * The command is the whole control: a terminal, an SSH session and a script all
 * understand one, and a command that needs a password asks for it in the user's
 * own shell instead of through this process. Only the direction that applies is
 * shown — the command that disables while the system still hands media keys to a
 * player, and the command that restores once it does not.
 *
 * The block renders nothing when the host has no route for it. That is the
 * isolation: the switch affects every media key of the session, not just this
 * remote, so a machine whose device and system profile was never measured is
 * never offered it.
 */
import { createElement as h, useEffect, useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { STYLE } from './styles.ts'

/** Where the host reports the switch, when this machine has one. */
const MEDIA_KEYS_URL = '/g9n9n-remote/media-keys'

/** What the host answers. */
interface MediaKeysReply {
  readonly state: 'on' | 'off'
  readonly command: string
}

/**
 * Read the switch.
 * @returns the reply, or null when this machine has none.
 */
async function readMediaKeys(): Promise<MediaKeysReply | null> {
  try {
    const response = await fetch(MEDIA_KEYS_URL, { cache: 'no-store' })
    if (!response.ok) return null
    return (await response.json()) as MediaKeysReply
  } catch {
    return null
  }
}

/**
 * Render the media-key switch.
 * @param props - translator.
 * @returns the block, or null when this machine has no switch.
 */
export function MediaKeyBlock(props: { t: (key: string) => string }) {
  const { t } = props
  const [state, setState] = useState<MediaKeysReply | null>(null)
  const [copied, setCopied] = useState(false)

  const refresh = (): void => {
    void readMediaKeys().then(setState)
  }
  useEffect(() => {
    refresh()
  }, [])

  if (state === null) return null

  const disabled = state.state === 'off'

  return h(
    'section',
    { style: STYLE.list },
    h(
      'div',
      { style: STYLE.row },
      h('strong', null, t('settings.mediaKeys')),
      h(
        'span',
        { style: { ...STYLE.hint, color: disabled ? '#3fb950' : '#d29922' } },
        disabled ? t('settings.mediaKeysOff') : t('settings.mediaKeysOn'),
      ),
    ),

    // The scope is the thing a person will get wrong: this is the session's
    // media keys, not this remote's. It sits above the command so it is read
    // before the command is copied.
    h('p', { style: STYLE.hint }, t('settings.mediaKeysHint')),

    h(
      'p',
      { style: STYLE.hint },
      disabled ? t('settings.mediaKeysRestore') : t('settings.mediaKeysDisable'),
    ),

    h(
      'pre',
      {
        style: {
          margin: 0,
          padding: '8px 10px',
          borderRadius: '6px',
          background: 'rgba(128,128,128,0.12)',
          overflowX: 'auto',
          font: '12px/1.5 ui-monospace,monospace',
          whiteSpace: 'pre',
        },
      },
      state.command,
    ),

    h(
      'div',
      { style: STYLE.actions },
      h(
        Button,
        {
          variant: 'primary',
          onClick: () => {
            void navigator.clipboard?.writeText(state.command).then(() => {
              setCopied(true)
              setTimeout(() => {
                setCopied(false)
              }, 2000)
            })
          },
        },
        copied ? t('settings.accessCopied') : t('settings.accessCopy'),
      ),

      // The command runs outside the page, so the page has to be told to look
      // again — the state it shows is a reading, not a subscription.
      h(
        Button,
        {
          variant: 'outline',
          onClick: () => {
            refresh()
          },
        },
        t('settings.mediaKeysCheck'),
      ),
    ),
  )
}
