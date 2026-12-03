/**
 * One isolated ATVV capture, for calibrating a remote firmware.
 *
 * Opens the remote's vendor service through the same transport the plugin uses,
 * writes every control frame and a sample of the audio stream to one log, and
 * exits when its stop file appears (or on SIGINT/SIGTERM). Nothing here decides
 * anything about a press: it only records what the firmware sent and when, so one
 * test cannot contaminate the next — every test is a fresh process and a fresh
 * link.
 *
 * See `docs/voice-firmware-test.md` for the full procedure.
 *
 * usage: node docs/voice-test/capture.mjs <address> <out.log> [label]
 * stop:  touch the file named by $CAPTURE_STOP_FILE (or Ctrl+C)
 */
import { appendFileSync, existsSync, writeFileSync } from 'node:fs'
import { openAtvv } from '../../host/platform/darwin/voice.ts'
import { discover } from '../../host/platform/darwin/devices.ts'

const [address, out, label = 'capture'] = process.argv.slice(2)
if (!address || !out) {
  console.error('usage: capture.mjs <address> <out.log> [label]')
  process.exit(2)
}

const started = Date.now()
const now = () => Date.now() - started
const write = line => appendFileSync(out, line + '\n')
writeFileSync(out, `# ${new Date().toISOString()} capture "${label}" ${address}\n# format: <ms since start> <kind> <len> <detail>\n`)
const note = (line) => { process.stdout.write(line + '\n'); write(line) }

let ctrl = 0
let audio = 0
let bytes = 0
let lastAt = null
let lastAudioAt = null
let burst = null

const hexOf = data => Buffer.from(data).toString('hex')
const headOf = data => Buffer.from(data.slice(0, 8)).toString('hex')

/** Write out what one press produced; called at its stop, its next start, or at exit. */
const closeBurst = (reason) => {
  if (burst === null) return
  const span = burst.firstAt === null || burst.lastAt === null ? 0 : burst.lastAt - burst.firstAt
  const fps = span > 0 ? (burst.frames - 1) / (span / 1000) : 0
  write(`# burst end (${reason}): frames=${burst.frames} bytes=${burst.bytes} span=${span}ms fps=${fps.toFixed(1)} maxGap=${burst.maxGap}ms`)
  burst = null
}

const timer = setInterval(() => {
  const age = lastAudioAt === null ? -1 : now() - lastAudioAt
  write(`${now()} --  audio so far: ${audio} frames / ${bytes}B; last audio ${age}ms ago; ctrl ${ctrl}`)
}, 2000)
timer.unref?.()

let transport = null
let closing = false
const stop = (why) => {
  if (closing) return
  closing = true
  clearInterval(timer)
  closeBurst(why)
  write(`# stopped (${why}) at ${now()}ms: ctrl=${ctrl} audio=${audio} bytes=${bytes}`)
  try { transport?.close() } catch { /* already gone */ }
  process.exit(0)
}
process.on('SIGTERM', () => stop('SIGTERM'))
process.on('SIGINT', () => stop('SIGINT'))

// The run ends when this file appears. A signal would have to travel through
// whatever process group the harness used, and leaving the helper alive would
// hold the link into the next test; a file the recording process polls itself
// is the one stop that cannot miss.
const stopFile = process.env.CAPTURE_STOP_FILE ?? ''
if (stopFile !== '') {
  const watch = setInterval(() => { if (existsSync(stopFile)) stop('sentinel') }, 200)
  watch.unref?.()
}

let found = null
try {
  const remotes = await discover()
  found = remotes.find(remote => remote.address.toUpperCase() === address.toUpperCase()) ?? null
} catch (error) {
  write(`# ERROR while discovering: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(3)
}
if (found === null) {
  write('# ERROR: the remote is not connected according to the system')
  process.exit(3)
}

try {
  transport = await openAtvv(address, found.name, {
    onFrame(data) {
      const at = now()
      const gapAll = lastAt === null ? -1 : at - lastAt
      lastAt = at
      if (data.length <= 14) {
        ctrl += 1
        const op = data[0]
        const name = op === 0x04 ? 'audio-start' : op === 0x00 ? 'audio-stop' : op === 0x0a ? 'sync' : `opcode-${op}`
        write(`${at} CTRL  ${data.length}B ${hexOf(data)}  ${name}  gapSincePrevFrame=${gapAll}ms`)
        if (op === 0x04) {
          closeBurst('next start')
          burst = { startAt: at, firstAt: null, lastAt: null, prev: null, frames: 0, bytes: 0, maxGap: 0 }
        } else if (op === 0x00) {
          if (burst !== null && burst.lastAt !== null) {
            write(`# stop delay: ${at - burst.lastAt}ms after the last audio frame`)
          } else {
            write('# stop with no audio in this press')
          }
          closeBurst('stop')
        }
        return
      }
      audio += 1
      bytes += data.length
      if (burst === null) burst = { startAt: null, firstAt: null, lastAt: null, prev: null, frames: 0, bytes: 0, maxGap: 0 }
      const gap = burst.prev === null ? -1 : at - burst.prev
      if (gap > burst.maxGap) burst.maxGap = gap
      burst.prev = at
      burst.lastAt = at
      burst.frames += 1
      burst.bytes += data.length
      lastAudioAt = at
      if (burst.firstAt === null) {
        burst.firstAt = at
        const after = burst.startAt === null ? '' : ` after ${at - burst.startAt}ms`
        write(`${at} AUDIO ${data.length}B first-of-burst${after}  ${headOf(data)}…`)
      } else if (burst.frames % 20 === 0) {
        write(`${at} AUDIO ${data.length}B gap=${gap}ms n=${burst.frames}  ${headOf(data)}…`)
      }
    },
    onEnd() { note(`# link ended by the remote at ${now()}ms`) },
  })
} catch (error) {
  write(`# ERROR while opening: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(4)
}
note(`# ready at ${now()}ms (${found.name}); the recorder is live`)
