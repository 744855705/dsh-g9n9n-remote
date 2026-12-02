# dsh-g9n9n-remote 项目现状

记录日期：2026-12-03。项目已停止，本文件只描述代码与配置的现状，不含任何测试结论。

## 这是什么

一个 DeepSeek Harness 插件，目标是让 Google Chromecast G9N9N 蓝牙遥控器成为 DSH 的输入设备：
用遥控器的麦克风做语音输入，并把遥控器的按键映射成操作。

## 已并入的既有能力

原 `dsh-voice-anywhere` 插件已整体搬入本仓库（包名、行 id、命名空间、存储键、配置路由均已改名）。
这部分**与本项目的新功能无关**，行为保持原样：任意文本框旁的浮动麦克风、键盘快捷键、回车提交。
旧插件已停用但未卸载，可随时重新启用。

## 与遥控器相关的代码

| 文件 | 职责 | 状态 |
| --- | --- | --- |
| `host/atvv.ts` | ATVV 协议帧的构造与解析 | 完成 |
| `host/adpcm.ts` | IMA-ADPCM 解码、分块 | 完成 |
| `host/wav.ts` | WAV 封装与读取 | 完成 |
| `host/frame-classifier.ts` | 按长度区分控制帧与音频帧 | 完成 |
| `host/keys.ts` | Report 2 报文解析、14 键定义 | 完成 |
| `host/key-router.ts` | 快照转边沿 | 完成 |
| `host/transport/bluez.mjs` | Linux 后端：BlueZ D-Bus | 完成 |
| `host/listener.ts` | 常驻监听、会话管理 | 未完成 |
| `host/latest-capture.ts` | 录音交接槽 | 完成 |
| `host/events.ts` | SSE 事件通道 | 完成 |
| `host/capture-service.ts` | 采集服务 | 已被 listener 取代 |
| `host/remote.ts` | 单次会话管理 | 已被 listener 取代 |
| `src/remote-capture.ts` | 向宿主请求录音 | 完成 |
| `src/remote-voice.ts` | 遥控器音频转写 | 完成 |
| `src/remote-trigger.ts` | 触发与插入 | 完成 |
| `src/remote-keys.ts` | 页面侧事件订阅 | 完成 |
| `src/voice-source.ts` | 麦克风来源路由 | 完成 |
| `src/settings/remote-block.ts` | 设置页遥控器区块 | 完成 |

## 未完成的部分

- `host/listener.ts` 处于中间状态，录音的起止逻辑尚未确定。
- 页面端从未完成过一次完整流程：按键触发、录音、转写、插入输入框。
- 14 颗普通按键未接入。Linux 上它们走内核 HID，需要 `input` 组权限。
- macOS、Windows 的后端未编写。当前只有 Linux 后端。
- 遥控器语音键的交互形态（按住、还是点按）没有定论。

## 跨平台的现状

除 `host/transport/bluez.mjs` 外，上述 `host/` 与 `src/` 中的遥控器相关代码均不含平台特定逻辑，
理论上可被其它平台后端复用。但这一点**只有 Linux 后端存在，未在其它平台验证过**。

## 安装状态

插件已安装在 profile `web`，版本 `0.2.3-alpha.3.0.2`，bundle 处于启用状态。
构建产物 `client.js` 与源码存在差异（工作树有未提交改动）。

## 仓库状态

- 最近提交：`bd812b0`
- 工作树有未提交的改动，涉及 `host/`、`src/`、`index.js`、`tests/` 及若干新增文件。
- 未提交部分未经验证。

## 回滚

恢复到仅含“搬入既有能力”的状态：

```
git checkout 6c049f1 -- .
npm run build
```

彻底移除：重新启用 `dsh-voice-anywhere`，然后移除本 bundle 并删除仓库目录。

## 已知的代码缺陷

以下两条有源码层面的依据，与硬件行为无关：

1. `host/transport/bluez.mjs` 曾同时订阅音频与控制两个特征，同一个值会被投递两次。
2. `host/adpcm.ts` 的分块曾按协商的帧长切分，而实际通知长度与之不符。

两者在工作树中已修改，未提交。
