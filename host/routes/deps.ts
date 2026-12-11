/**
 * What the routes need from the host entry.
 *
 * The entry owns the mutable state — the chosen address, the key path, the
 * microphone mode, the live voice session — and the session machine itself. A
 * route only asks, which is why the state arrives as getters and setters: the
 * machine changes it while the routes are already registered.
 */
import type { BodyRead } from '../devices-body.ts'
import type { TextBucket } from '../text-bucket.ts'
import type { Delivery } from '../core/delivery.ts'
import type { MicMode } from '../core/voice-session.ts'
import type { EventHub } from '../events.ts'
import type { AccessState, Backend, KeyPath } from '../platform/backend.ts'

/** A voice session, as far as the microphone route needs it. */
export interface VoiceSessionFace {
  /** Apply a new microphone choice to the live link. */
  setMicMode(mode: MicMode): void
}

/** The configuration payload the page fetches. */
export interface ConfigPayload {
  /** The JSON body, with its revision and profile added. */
  readonly payload: string
}

/** The slice of the host plugin context the routes use. */
export interface RouteContext {
  /** Register one route and return its removal function. */
  readonly webServer: { register(route: unknown): () => void }
  /** Run one effect under the plugin's lifetime. */
  effect(run: () => unknown, label: string): unknown
}

/** What the routes need from the host entry. */
export interface RouteDeps {
  /** The profile this host serves. */
  readonly profileDir: string
  /** The pages listening right now. */
  readonly hub: EventHub
  /** The transcripts a page can still claim. */
  readonly bucket: TextBucket
  /** Where a press's events go. */
  readonly delivery: Delivery
  /** The configuration body, with its revision. */
  readonly readConfigPayload: (profileDir: string) => ConfigPayload
  /** The chosen remote, as the state machine currently has it. */
  readonly address: () => string | null
  /** Which path is carrying keys right now. */
  readonly keyPath: () => KeyPath | null
  /** Which microphone the voice key drives. */
  readonly micMode: () => MicMode
  /** Record a new microphone choice. */
  readonly setMicMode: (mode: MicMode) => void
  /** Record a new remote choice. */
  readonly setAddress: (address: string) => void
  /** Re-open the streams on the chosen remote. */
  readonly connectRemote: () => void
  /** The live voice link, when one is open. */
  readonly voiceSession: () => VoiceSessionFace | null
  /** Load the platform backend, or null where this build has none. */
  readonly loadBackend: () => Promise<Backend | null>
  /** The access state a platform with no backend reports. */
  readonly accessFor: (platform: string) => AccessState
  /** The mobileconfig profile this build ships, or null. */
  readonly readProfile: () => string | null
  /** Read one address out of a POST body, with its ceiling. */
  readonly readAddressBody: (req: any, res: any) => Promise<BodyRead>
  /** Persist the chosen remote. */
  readonly writeRemoteAddress: (profileDir: string, address: string) => void
  /** Persist the microphone mode. */
  readonly writeMicMode: (profileDir: string, mode: MicMode) => void
}
