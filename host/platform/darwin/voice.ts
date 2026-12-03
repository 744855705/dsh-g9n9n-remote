/**
 * The remote's microphone over CoreBluetooth.
 *
 * macOS has no BlueZ and no hidraw; the vendor service is reachable only through
 * CoreBluetooth, which is not callable from Node. The Swift helper owns that
 * conversation and this file turns its lines into the transport the session
 * drives — the same division of labour as the Linux transport, with a different
 * language underneath.
 *
 * Everything protocol-shaped stays in `host/devices/atvv.ts`: the helper forwards
 * bytes and knows nothing about frame sizes, codecs or opcodes.
 */
import type { VoiceTransport } from '../backend.ts'
import { startHelper } from './helper-process.ts'

/**
 * Open the remote's ATVV endpoints.
 * @param address - the Bluetooth address the profile chose.
 * @param name - the name the system reports, which is how CoreBluetooth finds it.
 * @param handlers - receives every notification, audio and control alike, and a
 *   note when the link ends on its own.
 * @returns the open session.
 * @throws when the helper is missing, the remote is not connected, or it refuses.
 */
export async function openAtvv(
  address: string,
  name: string,
  handlers: {
    onFrame: (data: Uint8Array) => void
    /** The remote dropped the link, so the session must reconnect. */
    onEnd?: () => void
  },
): Promise<VoiceTransport> {
  let live = true
  const helper = await startHelper('voice', [address, name], (message) => {
    if (message.event === 'frame' && typeof message.data === 'string') {
      handlers.onFrame(new Uint8Array(Buffer.from(message.data, 'hex')))
    }
  }, () => {
    // The helper is gone: a sleeping remote closed the link, or the process
    // died. Both mean the caller has to reconnect, and neither is silent.
    live = false
    handlers.onEnd?.()
  })

  return {
    write(data: Uint8Array): boolean {
      // A transport that the remote hung up on cannot accept a command, and
      // saying it did would hide the reconnect the session is about to make.
      if (!live) return false
      helper.send(`write ${Buffer.from(data).toString('hex')}`)
      return true
    },
    close(): void {
      live = false
      helper.stop()
    },
  }
}
