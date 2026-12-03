/**
 * The platform's permission state, as the settings page reports it.
 *
 * The page names the platform first and then says whether it is ready, because
 * "not ready" means something different on each one and a user reading a Linux
 * instruction on a Mac would have no way to notice the mismatch. Only when the
 * platform wants a shell command does a copyable block appear, and it appears
 * directly under the line that announced the problem.
 */
import { createElement as h, useEffect, useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { STYLE } from './styles.ts'

/** Where the host reports what the platform needs. */
const ACCESS_URL = '/g9n9n-remote/access'

/** One thing the user must do. */
interface AccessStep {
  readonly label: string
  readonly command?: string
  /** A file the user installs through the system UI, when that is the fix. */
  readonly file?: {
    readonly href: string
    readonly name: string
    readonly hint: string
  }
}

/** What the host answers. */
interface AccessReply {
  readonly platform: string
  readonly state: string
  readonly detail?: string
  readonly steps?: readonly AccessStep[]
}

/** Display names, so the page never shows a Node identifier. */
const PLATFORM_NAME: Record<string, string> = {
  linux: 'Linux',
  darwin: 'macOS',
  win32: 'Windows',
}

/**
 * Read the current access state.
 * @returns the reply, or null when the host route is not mounted.
 */
async function readAccess(): Promise<AccessReply | null> {
  try {
    const response = await fetch(ACCESS_URL, { cache: 'no-store' })
    if (!response.ok) return null
    return await response.json() as AccessReply
  } catch {
    return null
  }
}

/**
 * Render the access block.
 * @param props - translator.
 * @returns the block, or null before the host answers.
 */
export function AccessBlock(props: { t: (key: string) => string }) {
  const { t } = props
  const [state, setState] = useState<AccessReply | null>(null)
  const [copied, setCopied] = useState(-1)

  const refresh = (): void => { void readAccess().then(setState) }
  useEffect(() => { refresh() }, [])

  if (state === null) return null

  const platform = PLATFORM_NAME[state.platform] ?? state.platform
  const ready = state.state === 'ready'

  // The verdict: which machine, and whether this machine may read the keys.
  const verdict = ready
    ? t('settings.accessGranted')
    : state.state === 'unsupported'
      ? t('settings.accessUnsupported')
      : t('settings.accessMissing')
  const tone = ready ? '#3fb950' : state.state === 'unsupported' ? '#8b949e' : '#d29922'

  return h('section', { style: STYLE.list },
    h('div', { style: STYLE.row },
      h('strong', null, t('settings.access')),
      h('span', { style: { ...STYLE.hint, color: tone } }, `${platform} · ${verdict}`)),

    state.detail === undefined ? null : h('p', { style: STYLE.hint }, state.detail),

    // Only a platform that needs something renders steps, and they sit under
    // the line that announced them rather than in a separate panel.
    ...(state.steps ?? []).map((step, index) => h('div', { key: step.label + String(index), style: STYLE.list },
      h('p', { style: STYLE.hint }, step.label),

      // A step is fixed either by running a command or by installing a file,
      // and the two are rendered differently on purpose: a file that has to be
      // accepted in System Settings cannot be reduced to a copyable line, and a
      // command offered where none will be accepted sends the user to a failure.
      step.file === undefined ? null : h('div', { style: STYLE.actions },
        h('a', {
          href: step.file.href,
          download: step.file.name,
          style: { ...STYLE.hint, textDecoration: 'underline' },
        }, t('settings.accessProfileDownload'))),

      step.file === undefined ? null : h('p', { style: STYLE.hint }, step.file.hint),

      step.command === undefined ? null : h('pre', {
        style: {
          margin: 0, padding: '8px 10px', borderRadius: '6px',
          background: 'rgba(128,128,128,0.12)', overflowX: 'auto',
          font: '12px/1.5 ui-monospace,monospace', whiteSpace: 'pre',
        },
      }, step.command),
      step.command === undefined ? null : h(Button, {
        variant: 'primary',
        onClick: () => {
          void navigator.clipboard?.writeText(step.command ?? '').then(() => {
            setCopied(index)
            setTimeout(() => { setCopied(-1) }, 2000)
          })
        },
      }, copied === index ? t('settings.accessCopied') : t('settings.accessCopy')))),

    ready || (state.steps ?? []).length === 0
      ? null
      : h('div', { style: STYLE.actions },
          h(Button, { variant: 'outline', onClick: refresh }, t('settings.accessRecheck'))),
  )
}
