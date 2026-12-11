/**
 * Fail when a built artifact was not rebuilt after the last source change.
 *
 * Two artifacts ship with the package, and both are judged against a rebuild of
 * what is in the working tree, so neither can be a guess:
 *
 * - `client.js` carries the hash of the sources it was built from.
 * - `dist/` is what the Host half actually imports. Recompiling it and comparing
 *   byte for byte catches a host source edited without a rebuild, and a `dist/`
 *   file that only exists in the checkout. Timestamps would not do: a checkout
 *   restores every file at the same instant.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sourceHash } from './source-hash.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const bundle = readFileSync(join(root, 'client.js'), 'utf8')
const stamped = /srcHash":\s*"([0-9a-f]+)"/u.exec(bundle)?.[1]
const current = sourceHash(root)

if (stamped === undefined) {
  console.error('check-build: the bundle carries no source hash; run `npm run build`')
  process.exit(1)
}
if (stamped !== current) {
  console.error(
    `check-build: client.js is stale (bundle ${stamped}, sources ${current}); run \`npm run build\``,
  )
  process.exit(1)
}

/**
 * Every file under a directory, as sorted relative paths.
 * @param directory - directory to walk.
 * @returns the paths, or an empty list when it does not exist.
 */
function filesUnder(directory) {
  if (!existsSync(directory)) return []
  const found = []
  const walk = path => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const child = join(path, entry.name)
      if (entry.isDirectory()) walk(child)
      else found.push(child)
    }
  }
  walk(directory)
  return found.map(file => relative(directory, file)).sort()
}

const shippedDir = join(root, 'dist')
const scratch = mkdtempSync(join(tmpdir(), 'g9n9n-check-build-'))
try {
  // The project's own TypeScript, not whatever `tsc` happens to be on PATH.
  execFileSync(
    process.execPath,
    [
      join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
      '-p',
      'tsconfig.build.json',
      '--outDir',
      scratch,
    ],
    { cwd: root, stdio: 'pipe' },
  )
} catch (error) {
  rmSync(scratch, { recursive: true, force: true })
  const detail = (error.stderr ?? Buffer.from('')).toString().trim() || error.message
  console.error(`check-build: dist/ cannot be rebuilt, so it cannot be checked: ${detail}`)
  process.exit(1)
}

const fresh = filesUnder(scratch)
const shipped = filesUnder(shippedDir)
const missing = fresh.filter(file => !shipped.includes(file))
const extra = shipped.filter(file => !fresh.includes(file))
const changed = fresh.filter(
  file =>
    shipped.includes(file) &&
    !readFileSync(join(shippedDir, file)).equals(readFileSync(join(scratch, file))),
)
rmSync(scratch, { recursive: true, force: true })

if (missing.length > 0 || extra.length > 0 || changed.length > 0) {
  const report = (label, files) => {
    if (files.length > 0) console.error(`  ${label}: ${files.join(', ')}`)
  }
  console.error('check-build: dist/ is stale; run `npm run build`')
  report('not built', missing)
  report('not in the sources', extra)
  report('out of date', changed)
  process.exit(1)
}

console.log(`check-build: ok (${current}, dist ${fresh.length} files)`)
