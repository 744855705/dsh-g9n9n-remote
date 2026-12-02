# dsh-g9n9n-remote 项目现状

记录日期：2026-12-03。本文件描述代码与配置的现状。

## 这是什么

一个 DeepSeek Harness 插件，让 Google Chromecast G9N9N 蓝牙遥控器成为 DSH 的输入设备：
用遥控器的麦克风做语音输入，并把 14 颗普通按键映射成操作。

## 两条链路

| | 语音 | 按键 |
| --- | --- | --- |
| 来源 | ATVV 厂商 GATT 服务 | 内核 HID 设备 |
| 传输 | BlueZ D-Bus（`host/platform/linux/atvv-bluez.mjs`） | hidraw（`host/platform/linux/hidraw.mjs`） |
| 权限 | 无需特权 | 需要一条 udev 规则（设置页引导） |
| 交互 | 按住说话 | 单击即触发，长按连续触发（上下左右与删除） |

系统麦克风那条路完全独立：快捷键、浮动按钮与官方麦克风仍走浏览器的 `getUserMedia`，
两条路只在「转写」和「插入文本」两处汇合，插入位置是光标处。

## 代码分层

```
host/
├── devices/   协议与编解码，跨平台
│   ├── atvv.ts            ATVV 帧构造与解析
│   ├── adpcm.ts           IMA-ADPCM 编解码
│   ├── wav.ts             WAV 封装
│   ├── frame-classifier.ts 按长度区分音频帧与控制帧
│   └── g9n9n.ts           14 键的 usage 映射
├── core/      平台无关的编排
│   ├── voice-session.ts   长按语音会话状态机
│   └── key-source.ts      报文快照转按键边沿
├── platform/  平台专属传输
│   ├── index.mjs          按 process.platform 选择后端
│   └── linux/             BlueZ + hidraw
└── events.ts  SSE 事件通道
```

新增平台只需实现 `loadBackend` 的新分支返回 `openVoice` 与 `openKeys`，
`devices/` 与 `core/` 无需改动。macOS 与 Windows 目前返回 null，
插件在该平台不启动遥控器链路，浮动麦克风照常工作。

## 已实测

- 语音：长按 3.44 秒 → 110124 字节 WAV，单声道 16 kHz 16 位，能量正常。
- 语音：静默 300 ms 即结束，不等固件晚到约 1 秒的停止帧。
- 语音：快按（<1.5 秒且零音频）触发 `onEmpty`，不产生空录音。
- 语音：能力协商回包 `0b0100020300f70100`（ATVV v1.0 / 16 kHz ADPCM / frame 247）。
- 按键：12 颗键经 `loadBackend → openKeys → KeySource` 产出完整 down/up 边沿。
- 权限：语音通道走 BlueZ D-Bus，无需任何特权；按键通道读 `/dev/hidraw*`，需要一条 udev 规则授予当前会话访问权（设置页会给出准确命令）。
## 未实测

- `volume_up` / `volume_down` 两颗键（其余 12 颗已实测 down/up）。
- macOS 与 Windows 后端（未实现，`loadBackend` 返回 null）。
## 安装状态

插件安装在 profile `web`，版本 `0.2.3-alpha.3.0.2`。