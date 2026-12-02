/**
 * The armed microphone, as the browser sees it.
 *
 * A capture starts when the host is told to arm, and ends when the remote
 * stops sending. There is deliberately no keep-alive and no segmentation: this
 * firmware ends a stream silently at about a minute, and the honest answer is
 * to return what arrived and say why it stopped, rather than to splice two
 * streams together and hide a gap.
 */
import { startCapture, type Capture, type CaptureHandlers, type RemoteTransport } from './remote.ts'

/** How long an armed capture waits for the voice key before giving up. */
const ARM_TIMEOUT_MS = 30_000

/** Open a transport; a platform backend supplies this. */
export type TransportFactory = (handlers: CaptureHandlers) => Promise<RemoteTransport>

/** What a finished capture reports to the browser. */
export interface CaptureResult {
  readonly ok: true
  /** Canonical WAV, base64. */
  readonly audioBase64: string
  readonly seconds: number
  readonly reason: Capture['reason']
}

/** Why an arming attempt produced nothing. */
export interface CaptureFailure {
  readonly ok: false
  readonly reason: 'busy' | 'unavailable' | 'timeout'
  readonly detail?: string
}

/**
 * Own the single armed capture.
 *
 * One at a time on purpose: the remote has one microphone, and two callers
 * racing for it would each get half a stream with no way to tell which words
 * belong to whom.
 */
export class CaptureService {
  private running: Promise<CaptureResult | CaptureFailure> | null = null
  private readonly open: TransportFactory

  /**
   * @param open - opens a transport for one capture.
   */
  constructor(open: TransportFactory) {
    this.open = open
  }

  /**
   * Arm the microphone and wait for one utterance.
   * @returns the captured audio, or why there is none.
   */
  async capture(): Promise<CaptureResult | CaptureFailure> {
    if (this.running !== null) return { ok: false, reason: 'busy' }
    this.running = this.run()
    try {
      return await this.running
    } finally {
      this.running = null
    }
  }

  /** @returns whether a capture is in progress. */
  get armed(): boolean {
    return this.running !== null
  }

  /**
   * Run one session to completion.
   * @returns the result the browser receives.
   */
  private async run(): Promise<CaptureResult | CaptureFailure> {
    const session = startCapture(this.open)
    // The remote only streams once its voice key is pressed, so an idle arm is
    // a user who changed their mind, not a broken device.
    const guard = setTimeout(() => session.stop(), ARM_TIMEOUT_MS)
    try {
      const capture = await session.done
      if (capture.reason === 'timeout' && capture.seconds === 0) {
        return { ok: false, reason: 'unavailable', detail: 'the remote did not answer' }
      }
      if (capture.seconds === 0) return { ok: false, reason: 'timeout' }
      return {
        ok: true,
        audioBase64: Buffer.from(capture.wav).toString('base64'),
        seconds: capture.seconds,
        reason: capture.reason,
      }
    } finally {
      clearTimeout(guard)
    }
  }
}
