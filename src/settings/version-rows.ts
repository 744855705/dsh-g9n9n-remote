/**
 * The settings page's build-identity block.
 *
 * Three rows answer one question: is this build meant for the DSH I am
 * running? Rendering-free so the wording is testable apart from the page.
 */
import build from 'g9n9n-remote:build'
import { readBootSignals } from '../core/official-baseline.ts'
import { evaluateVersion } from '../core/version-status.ts'

/** One rendered line: a label and its value. */
export interface VersionRow {
  readonly label: string
  readonly value: string
}

/**
 * Build the three rows for the settings page.
 * @param t - translator bound to this plugin's namespace.
 * @returns the rows, in display order.
 */
export function versionRows(t: (key: string) => string): VersionRow[] {
  const running = readBootSignals().releaseVersion
  const basis = build.basis
  const commit = basis?.commit === undefined || basis?.commit === null ? '' : ` (${basis.commit})`
  const built = basis === null ? t('settings.versionUnknown') : `${basis.version}${commit}`
  const verdict = evaluateVersion(
    { version: basis?.version ?? '', commit: basis?.commit ?? null },
    build.plugin,
    running,
  )
  const described =
    verdict.state === 'match'
      ? t('settings.versionMatch')
      : verdict.state === 'differs'
        ? t('settings.versionDiffers')
        : t('settings.versionUnknown')
  return [
    { label: t('settings.version'), value: build.plugin },
    { label: t('settings.versionBuilt'), value: built },
    { label: t('settings.versionRunning'), value: `${running ?? '?'} — ${described}` },
  ]
}
