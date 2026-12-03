/**
 * Summarise one capture log from `capture.mjs`.
 *
 * Prints JSON: one entry per press (start, first-audio latency, frames, fps,
 * largest gap, stop delay, how it ended), the gaps between presses, any control
 * frame that fell outside a press, and warnings for the shapes that mean a round
 * was invalid.
 *
 * See `docs/voice-firmware-test.md` for what each field means and what the
 * reference firmware produced.
 *
 * usage: node docs/voice-test/analyze.mjs <log>
 */
import { readFileSync } from 'node:fs'

const file = process.argv[2]
if (!file) { console.error('usage: analyze.mjs <log>'); process.exit(2) }
const lines = readFileSync(file, 'utf8').split('\n')

const presses = []
/** Presses whose burst summary has not been seen yet, in creation order. */
const closing = []
let current = null
let lastStopped = null
const extras = []
let stopped = null
let startedAt = null

for (const line of lines) {
  const ctrl = /^(\d+) CTRL  (\d+)B ([0-9a-f]+)  (audio-start|audio-stop|sync|opcode-\d+)  gapSincePrevFrame=(-?\d+)ms$/u.exec(line)
  if (ctrl !== null) {
    const [, at, len, hex, name, gap] = ctrl
    if (name === 'audio-start') {
      if (current !== null) current.superseded = true
      current = { startAt: Number(at), hex, gap: Number(gap), firstAt: null, firstAfter: null, frames: null, fps: null, maxGap: null, span: null, bytes: null, stopAt: null, stopDelay: null, superseded: false }
      presses.push(current)
      closing.push(current)
    } else if (name === 'audio-stop') {
      if (current !== null) {
        current.stopAt = Number(at)
        lastStopped = current
        current = null
      } else {
        extras.push(`stop without a press at ${at}ms`)
      }
    } else {
      extras.push(`${name} at ${at}ms (${len}B, hex ${hex})`)
    }
    continue
  }
  const first = /^(\d+) AUDIO (\d+)B first-of-burst(?: after (\d+)ms)?/u.exec(line)
  if (first !== null) {
    if (current === null) {
      current = { startAt: null, hex: null, gap: null, firstAt: null, firstAfter: null, frames: null, fps: null, maxGap: null, span: null, bytes: null, stopAt: null, stopDelay: null, superseded: false }
      presses.push(current)
      closing.push(current)
    }
    current.firstAt = Number(first[1])
    current.firstAfter = first[3] === undefined ? null : Number(first[3])
    continue
  }
  const delay = /^# stop delay: (\d+)ms/u.exec(line)
  if (delay !== null && lastStopped !== null && lastStopped.stopDelay === null) { lastStopped.stopDelay = Number(delay[1]); continue }
  const end = /^# burst end \(([^)]+)\): frames=(\d+) bytes=(\d+) span=(\d+)ms fps=([\d.]+) maxGap=(\d+)ms$/u.exec(line)
  if (end !== null && closing.length > 0) {
    const target = closing.shift()
    target.frames = Number(end[2]); target.bytes = Number(end[3]); target.span = Number(end[4]); target.fps = Number(end[5]); target.maxGap = Number(end[6])
    continue
  }
  const stopLine = /^# stopped \((\w+)\) at (\d+)ms: ctrl=(\d+) audio=(\d+) bytes=(\d+)/u.exec(line)
  if (stopLine !== null) { stopped = { why: stopLine[1], at: Number(stopLine[2]), ctrl: Number(stopLine[3]), audio: Number(stopLine[4]) }; continue }
  const ready = /^# ready at (\d+)ms/u.exec(line)
  if (ready !== null) { startedAt = Number(ready[1]); continue }
}

const out = { file, readyAtMs: startedAt, stoppedAtMs: stopped?.at ?? null, presses: [], between: [], extras, warnings: [] }

for (let i = 0; i < presses.length; i += 1) {
  const p = presses[i]
  const next = presses[i + 1]
  out.presses.push({
    n: i + 1,
    startAt: p.startAt,
    firstAudioAfterMs: p.firstAfter,
    firstAudioAt: p.firstAt,
    frames: p.frames,
    bytes: p.bytes,
    spanMs: p.span,
    fps: p.fps,
    maxGapMs: p.maxGap,
    stopAt: p.stopAt,
    stopDelayMs: p.stopDelay,
    endedBy: p.stopAt === null ? 'no stop frame (open at exit)' : p.superseded ? 'next start arrived before its stop' : 'stop frame',
  })
  if (next !== undefined) {
    out.between.push({ fromStopAt: p.stopAt, toStartAt: next.startAt, gapMs: p.stopAt === null || next.startAt === null ? null : next.startAt - p.stopAt })
  }
}

if (presses.some(p => p.stopAt === null)) out.warnings.push('a press ended without a stop frame')
if (extras.length > 0) out.warnings.push(`${extras.length} control frame(s) outside a press`)
if (out.presses.some(p => p.frames === 0)) out.warnings.push('a press carried no audio')
if (out.presses.some(p => p.maxGapMs !== null && p.maxGapMs > 40)) out.warnings.push('a gap longer than 40ms inside a press')

console.log(JSON.stringify(out, null, 2))
