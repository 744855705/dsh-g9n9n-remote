/**
 * One microphone session on the remote.
 *
 * Everything that outlives a single frame lives here: the negotiated
 * capabilities, the decoder state, and the samples collected so far. The
 * transport only moves bytes; this decides what they mean.
 *
 * This firmware stops sending after roughly a minute without an AUDIO_STOP and
 * ignores MIC_EXTEND, so a session ends on silence as well as on request, and
 * no keep-alive is attempted: a stream that stops without saying so has to
 * surface as a stop, never as a hang.
 */

import { AdpcmDecoder, FrameAccumulator } from './adpcm.ts'
import { classifyFrame } from './frame-classifier.ts'
import {
  getCapabilitiesFrame,
  microphoneCloseFrame,
  microphoneOpenFrame,
  parseCapabilities,
  parseControl,
  type Capabilities,
} from './atvv.ts'
import { encodeWav } from './wav.ts'

/** How long the capability exchange may go unanswered before the session fails. */
const OPEN_TIMEOUT_MS = 4_000

/** Silence after which a session that never reported a stop is treated as ended. */
const SILENCE_MS = 1_500

/** Why a session ended. */
export type StopReason = 'requested' | 'remote' | 'silence' | 'timeout'

/** What a finished session produced. */
export interface Capture {
  /** Canonical 16 kHz mono WAV. */
  readonly wav: Uint8Array
  /** Seconds of audio actually collected. */
  readonly seconds: number
  /** Why collection stopped. */
  readonly reason: StopReason
}

/** The transport calls this session needs; a platform supplies them. */
export interface RemoteTransport {
  write(data: Uint8Array): boolean
  close(): void
}

/** Frame callbacks the transport delivers into the session. */
export interface CaptureHandlers {
  /** Every notification, still unclassified: sizes decide what it is. */
  readonly onFrame: (data: Uint8Array) => void
}

/** A session in progress. */
export interface CaptureSession {
  /** Resolves once, with everything the session collected. */
  readonly done: Promise<Capture>
  /** @returns the negotiated capabilities, or null before the reply. */
  readonly capabilities: () => Capabilities | null
  /** Send MIC_OPEN; the reply may already have arrived. */
  begin(): void
  /** Send MIC_CLOSE and resolve with what was collected. */
  stop(): void
}

/**
 * Collect one recording from the remote.
 *
 * Resolves with the audio it did get, whatever stopped it: a stream that
 * quietly ends still holds usable words, and refusing the partial result would
 * throw away the only copy.
 * @param open - opens the transport, delivering frames into the session.
 * @returns the session handle.
 */
export function startCapture(open: (handlers: CaptureHandlers) => Promise<RemoteTransport>): CaptureSession {
  let transport: RemoteTransport | null = null
  let capabilities: Capabilities | null = null
  let sessionId = 0
  let stopped = false
  let silenceTimer: ReturnType<typeof setTimeout> | null = null
  let openTimer: ReturnType<typeof setTimeout> | null = null
  const decoder = new AdpcmDecoder()
  const frames = new FrameAccumulator()
  const chunks: Int16Array[] = []
  let samples = 0

  let settle: (capture: Capture) => void = () => {}
  const done = new Promise<Capture>((resolve) => { settle = resolve })

  const finish = (reason: StopReason): void => {
    if (stopped) return
    stopped = true
    if (silenceTimer !== null) clearTimeout(silenceTimer)
    if (openTimer !== null) clearTimeout(openTimer)
    try { transport?.close() } catch { /* the session is over either way */ }
    const rate = capabilities?.sampleRate ?? 16_000
    const merged = new Int16Array(samples)
    let at = 0
    for (const chunk of chunks) { merged.set(chunk, at); at += chunk.length }
    settle({ wav: encodeWav(merged, rate), seconds: samples / rate, reason })
  }

  /**
   * Silence ends a session only after audio has started: before that the remote
   * is simply waiting for its voice key, which may take as long as the user does.
   */
  const armSilence = (): void => {
    if (silenceTimer !== null) clearTimeout(silenceTimer)
    silenceTimer = setTimeout(() => { if (samples > 0) finish('silence') }, SILENCE_MS)
  }

  const sendOpen = (): void => {
    if (stopped || capabilities === null || transport === null) return
    if (openTimer !== null) clearTimeout(openTimer)
    transport.write(microphoneOpenFrame(capabilities.version))
  }

  const onControl = (data: Uint8Array): void => {
    if (stopped) return
    if (capabilities === null) {
      const parsed = parseCapabilities(data)
      if (parsed !== null) {
        capabilities = parsed
        sendOpen()
        return
      }
    }
    const event = parseControl(data)
    if (event.kind === 'audio-start') { sessionId = event.sessionId; armSilence(); return }
    if (event.kind === 'audio-stop') { finish('remote'); return }
    if (event.kind === 'sync') decoder.reset(event.predictor, event.stepIndex)
  }

  const onAudio = (data: Uint8Array): void => {
    if (stopped || capabilities === null) return
    armSilence()
    for (const frame of frames.append(data, capabilities.frameSize)) {
      const pcm = decoder.decode(frame)
      chunks.push(pcm)
      samples += pcm.length
    }
  }

  /**
   * One notification, sorted by size before it is interpreted.
   * The remote mixes both streams on one object, so nothing may assume which
   * arrived: a long frame is audio even when it starts with a control opcode.
   */
  const onFrame = (data: Uint8Array): void => {
    if (classifyFrame(data, capabilities?.frameSize ?? null) === 'audio') onAudio(data)
    else onControl(data)
  }

  void open({ onFrame }).then((session) => {
    transport = session
    session.write(getCapabilitiesFrame())
    // A remote that never answers is a failure, not an endless wait.
    openTimer = setTimeout(() => { if (capabilities === null) finish('timeout') }, OPEN_TIMEOUT_MS)
  }).catch(() => finish('timeout'))

  return {
    done,
    capabilities: () => capabilities,
    begin: sendOpen,
    stop(): void {
      if (!stopped && transport !== null && capabilities !== null) {
        try { transport.write(microphoneCloseFrame(capabilities.version, sessionId)) } catch { /* closing anyway */ }
      }
      finish('requested')
    },
  }
}
