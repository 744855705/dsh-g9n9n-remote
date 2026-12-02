/**
 * Which microphone an utterance came from.
 *
 * The choice is made once, when the recording starts, and never revised: a
 * transcript must belong to the audio it was produced from. Re-deciding at
 * the end would let a stop arriving from somewhere else move a finished
 * recording to the wrong device.
 */

/** A microphone this plugin can record from. */
export type VoiceSource = 'remote' | 'system'

/** What decided the source, for the settings page and for field reports. */
export type SourceTrigger = 'remote-key' | 'shortcut' | 'button' | 'official'

/**
 * Pick the microphone for one utterance.
 *
 * The rule is whose key it was: only the remote's own buttons mean the remote's
 * own microphone. Keyboard shortcuts, the floating button and the official
 * microphone all mean the machine's audio input, because the person using them
 * is at the computer, not holding the remote.
 * @param trigger - what started this utterance.
 * @param remoteReady - whether a remote renderer is actually available.
 * @returns the microphone to record from.
 */
export function sourceFor(trigger: SourceTrigger, remoteReady: boolean): VoiceSource {
  if (trigger !== 'remote-key') return 'system'
  // A remote key with no working transport falls back rather than failing: the
  // user pressed a key and expects words, not an error dialog.
  return remoteReady ? 'remote' : 'system'
}
