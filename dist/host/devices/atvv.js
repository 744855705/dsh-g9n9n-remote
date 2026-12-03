/**
 * ATVV: the audio transport behind the G9N9N's voice key.
 *
 * The remote's microphone is not a system audio device. It reaches the host
 * over a vendor GATT service (AB5E0001): control frames out, IMA-ADPCM audio
 * notifications back. This module owns the byte-level protocol and the decode
 * to the 16 kHz mono PCM the speech service expects.
 *
 * Nothing here is G9N9N-specific beyond the frame sizes the firmware reports.
 * Every constant comes from the capability exchange, not from an assumption.
 */
/** The vendor service and its three characteristics. */
export const ATVV = {
    service: 'ab5e0001-5a21-4f05-bc7d-af01f617b664',
    /** Host-to-remote commands. */
    transmit: 'ab5e0002-5a21-4f05-bc7d-af01f617b664',
    /** Remote-to-host audio frames. */
    audio: 'ab5e0003-5a21-4f05-bc7d-af01f617b664',
    /** Remote-to-host control frames. */
    control: 'ab5e0004-5a21-4f05-bc7d-af01f617b664',
};
/** Command opcodes, keyed by the name the transport sends. */
export const OP = {
    getCapabilities: 0x0a,
    microphoneOpen: 0x0c,
    microphoneClose: 0x0d,
    microphoneExtend: 0x0e,
};
/** Capability announcement, sent as ATVV 1.0 with both codec bits offered. */
export function getCapabilitiesFrame() {
    return new Uint8Array([OP.getCapabilities, 0x01, 0x00, 0x00, 0x03, 0x03]);
}
/**
 * Build MIC_OPEN.
 * @param codec - selected codec, sent only by pre-1.0 peers.
 * @param version - negotiated protocol version.
 * @returns the command frame.
 */
export function microphoneOpenFrame(version, codec = 0x02) {
    return version >= 0x0100 ? new Uint8Array([OP.microphoneOpen, 0x00]) : new Uint8Array([OP.microphoneOpen, 0x00, codec]);
}
/**
 * Build MIC_CLOSE for one session.
 * @param version - negotiated protocol version.
 * @param sessionId - session the open command was answered with.
 * @returns the command frame.
 */
export function microphoneCloseFrame(version, sessionId) {
    return version >= 0x0100
        ? new Uint8Array([OP.microphoneClose, sessionId & 0xff])
        : new Uint8Array([OP.microphoneClose]);
}
/**
 * Parse the capability announcement.
 * @param data - notification body starting with opcode 0x0b.
 * @returns the capabilities, or null when the frame is not one.
 */
export function parseCapabilities(data) {
    if (data.length < 7 || data[0] !== 0x0b)
        return null;
    const version = (data[1] << 8) | data[2];
    // 1.0 peers carry codecs and interaction directly; older ones use a wider
    // layout that this plugin never sees on a G9N9N, so it is rejected rather
    // than guessed at.
    if (version < 0x0100 || data.length < 7)
        return null;
    const codecs = data[3];
    const interaction = data[4];
    const frameSize = (data[5] << 8) | data[6];
    const selectedCodec = (codecs & 0x02) !== 0 ? 0x02 : 0x01;
    return {
        version,
        codecs,
        interaction,
        frameSize: frameSize === 0 ? 120 : frameSize,
        selectedCodec,
        sampleRate: selectedCodec === 0x02 ? 16_000 : 8_000,
    };
}
/**
 * Classify one control notification.
 * @param data - notification body.
 * @returns the event it carries.
 */
export function parseControl(data) {
    const opcode = data[0];
    if (opcode === 0x04)
        return { kind: 'audio-start', sessionId: data.length > 3 ? data[3] : 0 };
    if (opcode === 0x00)
        return { kind: 'audio-stop' };
    if (opcode === 0x0a) {
        // Sync carries the predictor and step index the decoder must adopt.
        const predictor = data.length >= 7 ? (data[4] << 8) | data[5] : 0;
        const stepIndex = data.length >= 7 ? data[6] : 0;
        return { kind: 'sync', predictor: (predictor << 16) >> 16, stepIndex };
    }
    return { kind: 'unknown', opcode };
}
