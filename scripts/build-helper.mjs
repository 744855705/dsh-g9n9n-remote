/**
 * Compile the macOS helper.
 *
 * The Host is Node and neither CoreBluetooth nor IOHID is callable from it, so
 * the plugin ships a small Swift binary that owns both links. Compiling it is a
 * build step rather than a manual one, because a stale or missing helper is
 * indistinguishable from a broken remote at runtime.
 *
 * On a machine without the Swift toolchain the source is left alone and the
 * helper is reported missing by the platform code, which is the honest answer:
 * the plugin says what to install instead of failing as "remote not connected".
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const source = join(root, 'host', 'platform', 'darwin', 'helper', 'main.swift')
const outputDirectory = join(root, 'build', 'darwin')
const output = join(outputDirectory, 'g9n9n-helper')

if (process.platform !== 'darwin') {
  console.log('build-helper: not macOS; the helper is only built there')
  process.exit(0)
}

if (!existsSync(source)) {
  console.error(`build-helper: ${source} is missing`)
  process.exit(1)
}

mkdirSync(outputDirectory, { recursive: true })

try {
  // -O keeps the helper small and quick; it does per-packet work only through
  // CoreBluetooth callbacks, so no stronger optimisation is warranted.
  execFileSync('xcrun', ['swiftc', '-O', '-o', output, source], { stdio: 'inherit' })
} catch {
  // A missing toolchain must not take the rest of the build down with it: the
  // browser bundle and the host sources build without Swift, and the platform
  // code reports the helper as missing with the command that fixes it. Failing
  // the whole build here would leave a machine that cannot produce anything.
  console.error(
    'build-helper: swiftc failed; install the Xcode command line tools (xcode-select --install)',
  )
  console.error(
    'build-helper: continuing without a helper; the macOS key and voice paths will report it as missing',
  )
  process.exit(0)
}

console.log(`build-helper: ok (${statSync(output).size} bytes -> build/darwin/g9n9n-helper)`)
