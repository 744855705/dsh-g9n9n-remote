/**
 * Every string this plugin adds to the locale service.
 *
 * The official voice component ships its own dictionaries; these overlay the
 * command label and the settings page's copy. Keys are flat: the locale service
 * indexes dictionaries literally, so `'settings.label'` is the key, not a path.
 */
import { de, en, es, fr, ja, pt, ru, zh } from './vendor/voice-input/locales.ts'

/** The plugin's locale namespace. */
export const NAMESPACE = 'g9n9n-remote'

const COMMAND_LABEL: Record<'zh' | 'en' | 'ja' | 'es' | 'fr' | 'de' | 'ru' | 'pt', string> = {
  zh: '任意输入框语音输入',
  en: 'Voice input in any text field',
  ja: '任意の入力欄で音声入力',
  es: 'Dictado en cualquier campo de texto',
  fr: 'Dictée dans n’importe quel champ',
  de: 'Spracheingabe in jedem Textfeld',
  ru: 'Голосовой ввод в любом поле',
  pt: 'Ditado em qualquer campo de texto',
}

/** The settings page's own copy; English carries every language written by hand here. */
const SETTINGS_TEXT: Record<'zh' | 'en', Record<string, string>> = {
  zh: {
    'settings.label': '语音输入',
    'settings.hint': '为不使用键盘的场景录制触发键：键盘组合、鼠标键、遥控器发出的键都可以。',
    'settings.voice': '语音输入',
    'settings.voiceHint': '按下它开始录音，再按一次停止并转写。',
    'settings.submit': '提交',
    'settings.submitHint': '按下它等同按回车：把当前输入框的内容提交出去。',
    'settings.empty': '还没有自定义触发键。',
    'settings.capture': '录制按键',
    'settings.capturing': '请按下按键或鼠标键…',
    'settings.captured': '已添加：',
    'settings.rejected': '这个组合无法用作触发键：',
    'settings.remove': '删除',
    'settings.close': '隐藏此设置页',
    'settings.stale': '官方语音组件已更新（基线 {baseline} → 当前 {current}），当前仍在使用旧副本，建议更新插件。',
    'settings.staleUnknown': '无法确认官方语音组件是否同步（{reason}），当前按原样运行。',
    'settings.staleBroken': '官方组件与当前副本不兼容，浮动麦克风已停用，请更新插件。',
    'settings.remote': '遥控器',
    'settings.remoteHint': '语音键使用遥控器自己的麦克风；键盘快捷键和浮动按钮使用系统麦克风。',
    'settings.remoteMode': '语音键',
    'settings.remoteHold': '按住说话',
    'settings.remoteToggle': '点按切换',
    'settings.remoteRecent': '最近活动',
    'settings.remoteNone': '还没有触发记录。',
    'remote_mic_busy': '遥控器麦克风正被占用，请稍后再试。',
    'remote_mic_unavailable': '无法连接遥控器麦克风，请确认设备已连接。',
    'remote_mic_timeout': '没有收到声音。',
    'remote_mic_empty': '没有识别到语音。',
    'remote_stopped_silently': '遥控器在约 60 秒处停止发送音频（该批次固件限制），请补上后面的内容。',
    'remote_insert_failed': '已经识别，但没有可写入的输入框。',
    'remote_dictation_failed': '遥控器语音输入失败。',
    'speech_not_ready': '语音识别服务尚未就绪。',
    'speech_failed': '语音识别失败。',
    'settings.version': '插件版本',
    'settings.versionBuilt': '构建基准',
    'settings.versionRunning': '当前 DSH',
    'settings.versionMatch': '一致',
    'settings.versionDiffers': '不一致，插件通常仍可用',
    'settings.versionUnknown': '无法读取当前 DSH 版本',
    'badge.changed': '官方语音组件已更新，建议更新插件',
    'badge.unknown': '无法核对官方语音组件版本',
    'badge.broken': '官方组件与当前副本不兼容，浮动麦克风已停用',
  },
  en: {
    'settings.label': 'Voice input',
    'settings.hint': 'Record triggers for keyboard-free use: a key combination, a mouse button, or a key sent by a remote.',
    'settings.voice': 'Voice input',
    'settings.voiceHint': 'Press it to start recording, press it again to stop and transcribe.',
    'settings.submit': 'Submit',
    'settings.submitHint': 'Press it to send what a plain Enter would send from the current field.',
    'settings.empty': 'No custom trigger yet.',
    'settings.capture': 'Record a trigger',
    'settings.capturing': 'Press a key or a mouse button…',
    'settings.captured': 'Added:',
    'settings.rejected': 'That combination cannot be a trigger:',
    'settings.remove': 'Remove',
    'settings.close': 'Hide this page',
    'settings.stale': 'The official voice UI changed ({baseline} -> {current}). This copy still runs; update the plugin when you can.',
    'settings.staleUnknown': 'Could not confirm the official voice UI is in sync ({reason}); running this copy as-is.',
    'settings.staleBroken': 'The official UI and this copy disagree; the floating microphone is disabled. Please update the plugin.',
    'settings.remote': 'Remote',
    'settings.remoteHint': 'The voice key records from the remote microphone; shortcuts and the floating button use the system microphone.',
    'settings.remoteMode': 'Voice key',
    'settings.remoteHold': 'Hold to talk',
    'settings.remoteToggle': 'Tap to toggle',
    'settings.remoteRecent': 'Recent activity',
    'settings.remoteNone': 'Nothing triggered yet.',
    'remote_mic_busy': 'The remote microphone is busy; try again shortly.',
    'remote_mic_unavailable': 'Cannot reach the remote microphone; check that the device is connected.',
    'remote_mic_timeout': 'No audio arrived.',
    'remote_mic_empty': 'No speech was recognised.',
    'remote_stopped_silently': 'The remote stopped sending audio after about a minute (a firmware limit of this batch); add the rest of your message.',
    'remote_insert_failed': 'Recognised, but there was no field to write into.',
    'remote_dictation_failed': 'Remote dictation failed.',
    'speech_not_ready': 'Speech recognition is not ready yet.',
    'speech_failed': 'Speech recognition failed.',
    'settings.version': 'Plugin version',
    'settings.versionBuilt': 'Built against',
    'settings.versionRunning': 'Current DSH',
    'settings.versionMatch': 'matches',
    'settings.versionDiffers': 'differs; the plugin usually still works',
    'settings.versionUnknown': 'cannot read the current DSH release',
    'badge.changed': 'The official voice UI changed; consider updating the plugin',
    'badge.unknown': 'Could not verify the official voice UI',
    'badge.broken': 'Incompatible with the official UI; the floating microphone is disabled',
  },
} as const

/**
 * Substitute `{name}` placeholders in one message.
 * @param template - localized text.
 * @param values - replacement values by placeholder name.
 * @returns the filled text.
 */
export function format(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/gu, (match, key: string) => values[key] ?? match)
}

/** Locale dictionaries installed for every shipped language. */
export const DICTS = {
  zh: { ...zh, command: COMMAND_LABEL.zh, ...SETTINGS_TEXT.zh },
  en: { ...en, command: COMMAND_LABEL.en, ...SETTINGS_TEXT.en },
  ja: { ...ja, command: COMMAND_LABEL.ja, ...SETTINGS_TEXT.en },
  es: { ...es, command: COMMAND_LABEL.es, ...SETTINGS_TEXT.en },
  fr: { ...fr, command: COMMAND_LABEL.fr, ...SETTINGS_TEXT.en },
  de: { ...de, command: COMMAND_LABEL.de, ...SETTINGS_TEXT.en },
  ru: { ...ru, command: COMMAND_LABEL.ru, ...SETTINGS_TEXT.en },
  pt: { ...pt, command: COMMAND_LABEL.pt, ...SETTINGS_TEXT.en },
}
