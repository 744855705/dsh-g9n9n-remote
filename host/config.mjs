/**
 * The profile-scoped configuration file.
 *
 * A profile is the installation target (`$DSH_HOME/profiles/<name>`), so the
 * plugin's own working directory lives inside it. The host creates the file on
 * first load; the route below reads it per request, so an edit applies after a
 * page refresh without rebuilding or restarting.
 */
import { createHash } from 'node:crypto'
import { basename } from 'node:path'
import { closeSync, mkdirSync, openSync, readFileSync, writeFileSync, writeSync } from 'node:fs'
import { join } from 'node:path'

/** Directory created inside the profile. */
export const WORK_DIR = 'g9n9n-remote'

/** File read by GET /g9n9n-remote/config.json. */
export const CONFIG_FILE = 'config.json'

/**
 * Written when the file does not exist yet: nothing opted in, and the remote's
 * own microphone — the behaviour every existing profile already has.
 */
export const DEFAULT_BODY = `${JSON.stringify({ allow: [], disable: [], triggers: [], submit: [], micMode: 'remote' }, null, 2)}\n`

/**
 * Locate the profile this process serves. The launcher provides it as a
 * service (`profileContext.dir`); the DSH_* variables exist only in shell tool
 * subprocesses, so reading them here would fail on a normal launch.
 * @param ctx - host plugin context.
 * @returns the profile directory, or null when the context carries none.
 */
export function profileDirOf(ctx) {
  const dir = ctx?.profileContext?.dir
  return typeof dir === 'string' && dir.trim() !== '' ? dir : null
}

/**
 * Path of the plugin's working directory.
 * @param profileDir - the profile directory.
 * @returns the directory path.
 */
export function workDir(profileDir) {
  return join(profileDir, WORK_DIR)
}

/**
 * Path of the configuration file.
 * @param profileDir - the profile directory.
 * @returns the file path.
 */
export function configPath(profileDir) {
  return join(workDir(profileDir), CONFIG_FILE)
}

/**
 * Create the working directory and an empty configuration if absent.
 * @param profileDir - the profile directory.
 * @returns the configuration file path.
 */
export function ensureConfigFile(profileDir) {
  mkdirSync(workDir(profileDir), { recursive: true })
  const file = configPath(profileDir)
  try {
    // 'wx' fails when the file exists, so a concurrent first load cannot
    // truncate a configuration the user has already written.
    const handle = openSync(file, 'wx')
    try {
      writeSync(handle, DEFAULT_BODY)
    } finally {
      closeSync(handle)
    }
  } catch (error) {
    if (error?.code !== 'EEXIST') throw error
  }
  return file
}

/**
 * Read the remote this profile uses.
 *
 * The address is kept beside the page allowlist because it is the same kind of
 * fact: a choice this profile made and expects to keep.
 * @param profileDir - the profile directory.
 * @returns the stored address, or null when none was chosen.
 */
export function readRemoteAddress(profileDir) {
  try {
    const body = JSON.parse(readFileSync(configPath(profileDir), 'utf8'))
    const value = body?.remote
    return typeof value === 'string' && value.trim() !== '' ? value.trim().toUpperCase() : null
  } catch {
    return null
  }
}

/**
 * Read the configuration, let the caller change it, and write it back.
 *
 * Both one-word choices the settings page stores live beside the page allowlist,
 * so they share one read-modify-write: one format, and one fallback for a file
 * that cannot be parsed.
 * @param profileDir - the profile directory.
 * @param apply - receives the parsed body and changes it in place.
 */
function patchConfig(profileDir, apply) {
  const file = ensureConfigFile(profileDir)
  let body = {}
  try {
    body = JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    // A file that cannot be parsed is replaced by a minimal one below.
  }
  apply(body)
  writeFileSync(file, `${JSON.stringify(body, null, 2)}\n`)
}

/**
 * Remember which remote this profile uses.
 *
 * Written back into the same file rather than a second one: one place decides
 * what this profile has chosen, and a reader never has to look in two.
 * @param profileDir - the profile directory.
 * @param address - the Bluetooth address, or null to clear the choice.
 */
export function writeRemoteAddress(profileDir, address) {
  patchConfig(profileDir, body => {
    if (address === null || address === '') delete body.remote
    else body.remote = address.toUpperCase()
  })
}

/**
 * Which microphone the remote's voice key drives.
 *
 * Shared by every platform: the value describes the profile, not the operating
 * system, so it is read here rather than in a platform backend.
 * @param profileDir - the profile directory.
 * @returns `system` when the remote's microphone is switched off, else `remote`.
 */
export function readMicMode(profileDir) {
  try {
    const body = JSON.parse(readFileSync(configPath(profileDir), 'utf8'))
    return body?.micMode === 'system' ? 'system' : 'remote'
  } catch {
    return 'remote'
  }
}

/**
 * Remember which microphone the remote's voice key drives.
 * @param profileDir - the profile directory.
 * @param mode - `remote` or `system`; anything else is stored as `remote`.
 */
export function writeMicMode(profileDir, mode) {
  patchConfig(profileDir, body => {
    body.micMode = mode === 'system' ? 'system' : 'remote'
  })
}

/**
 * Read the configuration body, falling back to the default when it is missing
 * or not valid JSON (a broken file must never break dictation elsewhere).
 * @param profileDir - the profile directory.
 * @returns the JSON body to serve.
 */
export function readConfigBody(profileDir) {
  try {
    const body = readFileSync(configPath(profileDir), 'utf8')
    JSON.parse(body)
    return body
  } catch {
    return DEFAULT_BODY
  }
}

/**
 * Read the configuration plus the revision that identifies this version of the
 * file. The revision lets the client tell "the user edited the file" apart from
 * "nothing changed", which is what re-opens a page closed from inside itself.
 * @param profileDir - the profile directory.
 * @returns the JSON body to serve and the file's modification time.
 */
export function readConfigPayload(profileDir) {
  const body = readConfigBody(profileDir)
  // A hash, not an mtime: two edits inside one timestamp tick must still count
  // as two versions, and a copy that restores old content must not re-open a
  // page the user closed.
  const revision = createHash('sha256').update(body).digest('hex').slice(0, 16)
  const parsed = JSON.parse(body)
  return {
    payload: JSON.stringify({ ...parsed, revision, profile: basename(profileDir) }),
    revision,
  }
}
