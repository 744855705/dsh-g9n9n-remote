/**
 * Compile the platform helpers.
 *
 * The Host is Node and neither CoreBluetooth, IOHID, WinRT GATT nor the BthPort
 * ETW stream is callable from it, so each platform ships a small binary that
 * owns its links. Compiling it is a build step rather than a manual one, because
 * a stale or missing helper is indistinguishable from a broken remote at runtime.
 *
 * A missing toolchain leaves the source alone and the platform code reports the
 * helper as missing, which is the honest answer: the settings page says what to
 * install instead of failing as "remote not connected".
 */
import { execFileSync, spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))

/**
 * Build the macOS Swift helper.
 */
function buildDarwin() {
  const source = join(root, 'host', 'platform', 'darwin', 'helper', 'main.swift')
  const outputDirectory = join(root, 'build', 'darwin')
  const output = join(outputDirectory, 'g9n9n-helper')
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
    // code reports the helper as missing with the command that fixes it.
    console.error(
      'build-helper: swiftc failed; install the Xcode command line tools (xcode-select --install)',
    )
    console.error(
      'build-helper: continuing without a helper; the macOS key and voice paths will report it as missing',
    )
    process.exit(0)
  }
  console.log(`build-helper: ok (${statSync(output).size} bytes -> build/darwin/g9n9n-helper)`)
}

/**
 * Find vcvars64.bat, which supplies the MSVC include paths and libraries.
 * @returns its path, or null when this machine has no C++ build tools.
 */
function findVcvars64() {
  const explicit = process.env.G9N9N_WIN32_VCVARS
  if (explicit !== undefined && existsSync(explicit)) return explicit
  const candidates = []
  const vswhere = join(
    process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)',
    'Microsoft Visual Studio',
    'Installer',
    'vswhere.exe',
  )
  if (existsSync(vswhere)) {
    try {
      const installation = execFileSync(
        vswhere,
        ['-latest', '-products', '*', '-property', 'installationPath'],
        {
          encoding: 'utf8',
        },
      ).trim()
      if (installation !== '') {
        candidates.push(join(installation, 'VC', 'Auxiliary', 'Build', 'vcvars64.bat'))
      }
    } catch {
      /* fall through to the default locations */
    }
  }
  for (const base of [process.env['ProgramFiles(x86)'], process.env.ProgramFiles]) {
    if (base === undefined) continue
    const root = join(base, 'Microsoft Visual Studio')
    if (!existsSync(root)) continue
    for (const year of readdirSync(root)) {
      for (const edition of ['BuildTools', 'Community', 'Professional', 'Enterprise']) {
        candidates.push(join(root, year, edition, 'VC', 'Auxiliary', 'Build', 'vcvars64.bat'))
      }
    }
  }
  return candidates.find(candidate => existsSync(candidate)) ?? null
}

/**
 * Build the Windows C++/WinRT helper with the MSVC compiler.
 */
function buildWin32() {
  const source = join(root, 'host', 'platform', 'win32', 'helper', 'main.cpp')
  const outputDirectory = join(root, 'build', 'win32')
  const output = join(outputDirectory, 'g9n9n-helper.exe')
  // DSH's workspace root carries a low mandatory label, and a new file created
  // directly under it inherits that label. A low-integrity helper cannot start a
  // BthPort ETW session (StartTraceW returns ERROR_ACCESS_DENIED). Compiling in
  // .dsh/.tmp (which is not labelled) and moving the finished executable into
  // build/ keeps its normal integrity, so the same binary works without the
  // build needing to change any permissions itself.
  const stagingDirectory = join(root, '.dsh', '.tmp', `win32-helper-build-${process.pid}`)
  const staged = join(stagingDirectory, 'g9n9n-helper.exe')
  const object = join(stagingDirectory, 'main.obj')
  const script = join(stagingDirectory, 'compile.cmd')
  if (!existsSync(source)) {
    console.error(`build-helper: ${source} is missing`)
    process.exit(1)
  }
  const vcvars = findVcvars64()
  if (vcvars === null) {
    console.error(
      'build-helper: no Windows C++ build tools found; install the Visual Studio Build Tools with the Desktop development with C++ workload',
    )
    console.error(
      'build-helper: continuing without a helper; the Windows backend will report it as missing',
    )
    process.exit(0)
  }
  mkdirSync(stagingDirectory, { recursive: true })
  writeFileSync(
    script,
    [
      '@echo off',
      `call "${vcvars}" >nul`,
      'if errorlevel 1 exit /b 1',
      `cd /d "${root}"`,
      `cl /nologo /utf-8 /std:c++20 /EHsc /O2 /Fe:"${staged}" /Fo:"${object}" "${source}" /link advapi32.lib setupapi.lib hid.lib tdh.lib windowsapp.lib ole32.lib`,
      '',
    ].join('\r\n'),
    'utf8',
  )
  const result = spawnSync('cmd.exe', ['/d', '/c', script], { stdio: 'inherit' })
  if (result.status !== 0) {
    console.error(
      'build-helper: the Windows helper did not compile; the Windows backend will report it as missing',
    )
    process.exit(0)
  }
  mkdirSync(outputDirectory, { recursive: true })
  // The helper is a running link whenever DSH has the plugin mounted, and
  // Windows refuses to overwrite a mapped image. Renaming the old image first
  // is the ordinary way to replace a running executable.
  let oldOutput = null
  try {
    if (existsSync(output)) {
      oldOutput = `${output}.old-${Date.now()}`
      renameSync(output, oldOutput)
    }
    renameSync(staged, output)
  } catch (error) {
    console.error(
      `build-helper: the new Windows helper could not replace the old one: ${
        error instanceof Error ? error.message : String(error)
      }`,
    )
    process.exit(0)
  }
  for (const leftover of oldOutput === null ? [] : [oldOutput]) {
    try {
      rmSync(leftover, { force: true })
    } catch {
      /* still mapped by a running helper; the next build will remove it */
    }
  }
  try {
    rmSync(stagingDirectory, { recursive: true, force: true })
  } catch {
    /* the staging folder is disposable */
  }
  console.log(`build-helper: ok (${statSync(output).size} bytes -> build/win32/g9n9n-helper.exe)`)
}

if (process.platform === 'darwin') buildDarwin()
else if (process.platform === 'win32') buildWin32()
else console.log('build-helper: not macOS or Windows; no helper is built on this platform')
