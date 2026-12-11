/**
 * Whether this build targets the DSH the page is running.
 *
 * The version scheme encodes the DSH release: `0.2.3-alpha.3.0.1` is plugin
 * revision 1 for DSH `0.2.3-alpha.3`. Comparing the prefix makes the pairing
 * readable without a lookup, and the build's commit says which build of that
 * release it was compiled against.
 *
 * Nothing here refuses to run: a release that moved is reported, not blocked.
 * The official-copy guard in `guard.ts` covers what the official UI actually
 * changed, which a version number cannot know.
 */

/** What this build recorded about the DSH it was compiled against. */
export interface BuildBasis {
  /** DSH release this build targets. */
  readonly version: string
  /** Short commit of that release, when it is a source checkout. */
  readonly commit: string | null
}

/** How the build basis relates to the running host. */
export type VersionState = 'match' | 'differs' | 'unknown'

/** The verdict the settings page renders. */
export interface VersionVerdict {
  readonly state: VersionState
  /** Plugin package version, e.g. `0.2.3-alpha.3.0.1`. */
  readonly plugin: string
  /** DSH release this build targets. */
  readonly built: string
  /** Short commit this build targets, or null outside a checkout. */
  readonly builtCommit: string | null
  /** DSH release the page reports, or null when it publishes none. */
  readonly running: string | null
  /** Why the state is `unknown`; null otherwise. */
  readonly reason: string | null
}

/**
 * Compare this build's basis with the running host.
 * @param basis - the DSH release and commit recorded at build time.
 * @param plugin - this package's version.
 * @param running - the release the page reports, or null when it reports none.
 * @returns the verdict.
 */
export function evaluateVersion(
  basis: BuildBasis,
  plugin: string,
  running: string | null,
): VersionVerdict {
  const base = { plugin, built: basis.version, builtCommit: basis.commit, running }
  // The host publishes no release (older builds, or a page without a boot
  // graph): say so rather than assume a match.
  if (running === null || running === '')
    return { ...base, state: 'unknown', reason: 'host publishes no release' }
  return running === basis.version
    ? { ...base, state: 'match', reason: null }
    : { ...base, state: 'differs', reason: `host ${running} != built ${basis.version}` }
}
