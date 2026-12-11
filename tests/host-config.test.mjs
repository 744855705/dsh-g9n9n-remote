/**
 * Host configuration file: profile resolution, first-run creation, and the
 * broken-file fallback that keeps the client on its safe default.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const {
  DEFAULT_BODY,
  configPath,
  ensureConfigFile,
  readConfigBody,
  readMicMode,
  profileDirOf,
  workDir,
  writeMicMode,
  writeRemoteAddress,
} = await import('../host/config.mjs')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

assert.equal(profileDirOf({ profileContext: { dir: '/p/web' } }), '/p/web')
assert.equal(profileDirOf({ profileContext: { dir: '   ' } }), null)
assert.equal(profileDirOf({}), null)
assert.equal(profileDirOf(undefined), null)
ok('the profile comes from profileContext.dir, the launcher-only service')

const root = mkdtempSync(join(process.cwd(), '.tmp-host-'))
try {
  const file = ensureConfigFile(root)
  assert.equal(file, configPath(root))
  assert.equal(file, join(workDir(root), 'config.json'))
  assert.equal(readFileSync(file, 'utf8'), DEFAULT_BODY)
  ok('the first run creates the working directory and an empty configuration')

  assert.deepEqual(JSON.parse(readConfigBody(root)), {
    allow: [],
    disable: [],
    triggers: [],
    submit: [],
    micMode: 'remote',
  })
  ok('the route body parses as the expected shape, with the remote microphone on')

  writeFileSync(file, '{"allow":["#x"],"disable":["dialog"]}')
  assert.deepEqual(JSON.parse(readConfigBody(root)), { allow: ['#x'], disable: ['dialog'] })
  ok('an edited file is served as written')

  // The microphone choice is a profile fact beside the allowlist: one file, and
  // only the two modes the host knows are ever stored.
  assert.equal(readMicMode(root), 'remote', 'an absent field means the remote microphone')
  writeMicMode(root, 'system')
  assert.equal(readMicMode(root), 'system')
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).micMode, 'system')
  writeMicMode(root, 'loud')
  assert.equal(readMicMode(root), 'remote', 'an unknown mode is stored as the default')
  ok('the microphone mode round-trips and an unknown value cannot silence the remote')

  writeFileSync(file, '{ not json')
  assert.equal(readConfigBody(root), DEFAULT_BODY)
  ok('a broken file falls back to the default instead of failing')

  // The remote choice is stored beside the allowlist and must not disturb the
  // fields around it; the same write path stores it upper-case.
  writeFileSync(file, '{"allow":["#x"],"micMode":"system"}')
  writeRemoteAddress(root, 'aa:bb:cc:dd:ee:ff')
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).remote, 'AA:BB:CC:DD:EE:FF')
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')).allow, ['#x'])
  writeMicMode(root, 'remote')
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).remote, 'AA:BB:CC:DD:EE:FF')
  ok('the remote address round-trips upper-case and does not disturb its neighbours')

  // A file that cannot be parsed is replaced by a minimal one: the one field
  // the write carried survives, and nothing else is invented.
  writeFileSync(file, '{ not json')
  writeMicMode(root, 'system')
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), { micMode: 'system' })
  ok('a write over a broken file keeps only the field it carried')
} finally {
  rmSync(root, { recursive: true, force: true })
}

console.log(`\n${passed} assertions passed`)
