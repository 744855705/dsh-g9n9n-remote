/**
 * Where the official client's identity comes from, and where the baseline lives.
 *
 * The page already carries a revision for every client entry: the boot graph's
 * `rev`. DSH derives it from the packaged artifact's filesystem metadata, so it
 * is stable while one host process is alive but changes when a packaged app is
 * relaunched. The baseline therefore lives in `sessionStorage`: a fresh DSH
 * launch (or fresh tab) adopts the revision it finds instead of reporting a
 * false "official component changed" warning; a live rebuild within the same
 * tab still differs from the baseline and is reported.
 */

/** Storage key for the recorded official revision. */
const BASELINE_KEY = 'dsh.g9n9n-remote.official-rev'

/** A recorded pair of build identity and official revision. */
export interface OfficialBaseline {
  /** Version of the official package this plugin was built against. */
  readonly built: string
  /** Official client entry revision seen on the run that recorded it. */
  readonly rev: string
}

/** What the running page says about the official client. */
export interface BootSignals {
  /** Content revision of the official voice client entry, when it is loaded. */
  readonly rev: string | null
  /** Release version of this DSH host. */
  readonly releaseVersion: string | null
}

/**
 * Read the official entry's revision and the host release from the boot graph.
 * @returns both values, each null when the page does not expose it.
 */
export function readBootSignals(): BootSignals {
  const boot = (
    window as unknown as {
      __DSH_BOOT__?: { entries?: { id?: string; rev?: string }[]; release?: { version?: string } }
    }
  ).__DSH_BOOT__
  const entries = boot?.entries ?? []
  // The official client row is the voice-input package; `dsh-g9n9n-remote` is
  // this plugin and must not match.
  const entry = entries.find(item => typeof item.id === 'string' && item.id.includes('voice-input'))
  return {
    rev: typeof entry?.rev === 'string' ? entry.rev : null,
    releaseVersion: typeof boot?.release?.version === 'string' ? boot.release.version : null,
  }
}

/**
 * Read the recorded baseline.
 * @returns the baseline, or null when this tab has none or it is unreadable.
 */
export function readBaseline(): OfficialBaseline | null {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(BASELINE_KEY) ?? 'null')
    if (parsed === null || typeof parsed !== 'object') return null
    const built = (parsed as { built?: unknown }).built
    const rev = (parsed as { rev?: unknown }).rev
    return typeof built === 'string' && typeof rev === 'string' ? { built, rev } : null
  } catch {
    return null
  }
}

/**
 * Record a baseline, ignoring storage that refuses to keep it.
 * @param baseline - the pair to remember.
 */
export function writeBaseline(baseline: OfficialBaseline): void {
  try {
    sessionStorage.setItem(BASELINE_KEY, JSON.stringify(baseline))
  } catch {
    // Storage refused: the guard still works without remembering the baseline.
  }
}
