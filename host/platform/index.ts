/**
 * Which backend this machine can offer.
 *
 * Everything above this directory is platform-neutral: the protocol work, the
 * session state machine and the key folding are the same on every OS. Only the
 * transports and the permission story differ, and both belong to the platform
 * module that owns them. This file only chooses.
 *
 * The choice is made by looking for a directory named after the platform. There
 * is no list of operating systems here to keep in step, so adding one is adding
 * a directory and nothing else — which is the whole point of the shape.
 */
import { unsupported, type Backend } from './backend.ts'

/** What a platform directory must export. */
interface PlatformModule {
  create(platform: string): Promise<Backend> | Backend
}

/**
 * Load the backend for this platform.
 * @param platform - defaults to the running one.
 * @returns the backend, or null when this build has none for the platform.
 */
export async function loadBackend(platform: string = process.platform): Promise<Backend | null> {
  const module: PlatformModule | null = await import(`./${platform}/index.ts`)
    .catch(() => null) as PlatformModule | null
  if (module === null || typeof module.create !== 'function') return null
  const backend = await module.create(platform)
  // The side effect that matters: a platform whose shape has drifted fails here,
  // at the one place that promises the host a backend, rather than at whatever
  // call site happens to run first.
  return assertBackend(backend, platform)
}

/**
 * Reject a backend that does not carry what the host will call.
 *
 * The type already says this, but a platform directory is loaded dynamically and
 * a contributor writing one may not be compiling it. Naming the missing member
 * turns a confusing crash later into a precise complaint now.
 * @param value - what the platform returned.
 * @param platform - its name, for the message.
 * @returns the same value, once it is known to be usable.
 */
function assertBackend(value: unknown, platform: string): Backend {
  const backend = value as Partial<Backend> | null
  const missing = (['openVoice', 'openKeys', 'access', 'list', 'choose'] as const)
    .filter(name => typeof backend?.[name] !== 'function')
  if (missing.length > 0) {
    throw new Error(`the ${platform} backend is missing ${missing.join(', ')}`)
  }
  return backend as Backend
}

/**
 * The access state for a platform with no backend.
 * @param platform - the running platform.
 * @returns what the settings page should say.
 */
export function accessFor(platform: string): ReturnType<typeof unsupported> {
  return unsupported(platform)
}
