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
    return version >= 0x0100
        ? new Uint8Array([OP.microphoneOpen, 0x00])
        : new Uint8Array([OP.microphoneOpen, 0x00, codec]);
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
 * Build MIC_EXTEND for one session.
 *
 * The 26.2/A0 batch closes a streaming press at 60.0 s unless the host
 * re-arms it; the reference implementation sends this every ten seconds.
 * Older peers predate the command and get null, so the caller never has to
 * know which batch it is talking to.
 * @param version - negotiated protocol version.
 * @param sessionId - session the open press was announced with.
 * @returns the command frame, or null when the peer predates 1.0.
 */
export function microphoneExtendFrame(version, sessionId) {
    return version >= 0x0100 ? new Uint8Array([OP.microphoneExtend, sessionId & 0xff]) : null;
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
/** The layout this firmware was measured to use (see docs/voice-firmware-test.md). */
export const REFERENCE_CONTROL_LAYOUT = Object.freeze({
    startOpcode: 0x04,
    stopOpcode: 0x00,
    startEpisodeOffset: 3,
    stopEpisodeOffset: null,
});
/**
 * Read a press number from the byte the layout names.
 * @param data - the frame body.
 * @param offset - where the number sits, or null when the frame has none.
 * @returns the number, or null when the frame does not carry one.
 */
function episodeAt(data, offset) {
    if (offset === null || offset >= data.length)
        return null;
    return data[offset] ?? null;
}
/**
 * Classify one control notification.
 * @param data - notification body.
 * @param layout - how this firmware spells its control frames.
 * @returns the event it carries.
 */
export function parseControl(data, layout = REFERENCE_CONTROL_LAYOUT) {
    const opcode = data[0];
    if (opcode === layout.startOpcode)
        return { kind: 'audio-start', sessionId: episodeAt(data, layout.startEpisodeOffset) };
    if (opcode === layout.stopOpcode)
        return { kind: 'audio-stop', sessionId: episodeAt(data, layout.stopEpisodeOffset) };
    if (opcode === 0x0a) {
        // Sync carries the predictor and step index the decoder must adopt.
        const predictor = data.length >= 7 ? (data[4] << 8) | data[5] : 0;
        const stepIndex = data.length >= 7 ? data[6] : 0;
        return { kind: 'sync', predictor: (predictor << 16) >> 16, stepIndex };
    }
    return { kind: 'unknown', opcode };
}
