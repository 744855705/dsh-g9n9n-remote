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
| 交互 | 按住说话 | 单击即触发；除麦克风键外的所有按键长按超过 500ms 后每 80ms 连续触发 |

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
│   ├── transcriber.ts     串行转写队列（音频不出进程）
│   ├── delivery.ts        页面归属与投递（谁拥有这次按压）
│   └── key-source.ts      报文快照转按键边沿
├── routes/    九条宿主路由，一文件一条（config/text/focus/access/…）
├── platform/  平台专属传输
│   ├── index.mjs          按 process.platform 选择后端
│   └── linux/             BlueZ + hidraw
├── events.ts  SSE 事件通道（广播 + 定向投递）
└── text-bucket.ts 还没被页面取走的文字（按编号，取走即删）
```

转写在宿主进程里完成（`core/transcriber.ts` 读 `ctx.get('speechToText')`），音频只活在宿主，
用完即弃。页面只做两件事：`POST /g9n9n-remote/focus?page=…&focused=1|0` 报告哪个窗口在前台，
`POST /g9n9n-remote/text?episode=N` 按编号取走一段文字。取不到的文字存进 `text-bucket`（最多
16 条、5 分钟），页面连上或报焦点时补发。

新增平台只需新建 `host/platform/<platform>/` 并导出 `create()`，`devices/` 与 `core/` 无需改动。
macOS 已有骨架（契约齐备、传输层抛「未实现」）；Windows 仍无目录，`loadBackend` 返回 null。
插件在这些平台不启动遥控器链路，浮动麦克风照常工作。

宿主运行时读的是 `tsc` 编出的 `dist/`，不是 `host/` 里的 `.ts`：插件总是装在 `node_modules`
下（从 GitHub 装是真实目录，从本地目录装是软链），而 Node 拒绝对该路径下的文件剥离类型。
改了 `host/` 或 `shared/` 要跑 `npm run build:host`；`npm run check-build` 会比对 `dist/`。

## 已实测

- 语音：长按 3.44 秒 → 110124 字节 WAV，单声道 16 kHz 16 位，能量正常。
- 语音：静默 300 ms 即结束，不等固件晚到约 1 秒的停止帧。
- 语音：快按（<1.5 秒且零音频）触发 `onEmpty`，不产生空录音。
- 语音：能力协商回包 `0b0100020300f70100`（ATVV v1.0 / 16 kHz ADPCM / frame 247）。
- 按键：12 颗键经 `loadBackend → openKeys → KeySource` 产出完整 down/up 边沿。
- 权限：语音通道走 BlueZ D-Bus，无需任何特权；按键通道读 `/dev/hidraw*`，需要一条 udev 规则授予当前会话访问权（设置页会给出准确命令）。
## 未实测

- `volume_up` / `volume_down` 两颗键（其余 12 颗已实测 down/up）。
- **macOS 按键**：IOHID 打开了设备、权限已授予、设备在 `hidutil list` 里可见，
  但 manager 级与 device 级的报告回调、以及 IOHIDEventSystemClient 都收不到任何报告。
  多种监听累计数分钟稳定为 0，是系统对该描述符的处理结果，不是代码缺陷。
- Windows 后端（无目录，`loadBackend` 返回 null）。

## macOS 实测（2026-12-03）

- 语音：`CoreBluetooth` 经 Swift 辅助进程连上遥控器，GET_CAPS 回包
  `0b0100020300f70100`，与 Linux 逐字节一致；音频帧 120 字节 ADPCM，
  一次 6 秒会话收到 14 帧。
- 语音会话：`VoiceSession` 走通，`onLink true` + `ready true`（能力协商完成）。
- 设备发现：`retrieveConnectedPeripherals` 拿到遥控器；设置页显示「已连接（唯一）」。
- 权限：`IOHIDCheckAccess(kIOHIDRequestTypeListenEvent)` = granted，探测如实上报。
- 按键：见「未实测」第一条。

## macOS 侧结构

`host/platform/darwin/helper/main.swift` 编译成 `build/darwin/g9n9n-helper`
（`npm run build:helper`），四种模式：`voice` / `keys` / `identity` / `access`。
Node 侧 `helper-process.ts` 只负责行协议，`voice.ts` 与 `keys.ts` 各自适配成
`VoiceTransport` / `KeyTransport`。ATVV 帧、ADPCM、consumer usage 仍在
`host/devices/`，两个平台逐字节共用。

多遥控器隔离：`identity` 模式从 IOHID 设备的 `DeviceAddress` 与 `PhysicalDeviceUniqueID`
解析选中地址对应的 CoreBluetooth UUID；语音只绑定该 UUID，原生按键按 `DeviceAddress` 过滤，
日志按键按该 UUID 过滤，宿主再逐帧/逐报告核对来源。解析失败 fail closed，选中地址离线不回退到
另一只遥控器；同型号两只可分别供本插件与遥控器语音识别输入法使用。
## 结构重构（2026-12-12）

动作与验收：只动结构、不改行为。`prettier` + `format:check` 进了 `verify`，
格式化前后用 `scripts/same-syntax.mjs` 比较语法树（忽略注释与位置）；新增
`host/core/delivery.ts` 与 `host/routes/`，`index.js` 869 → 430 行；`key-actions.ts`
拆出 `caret-ops.ts`（357 → 167 行）；`EditableKind`/`Caret` 移到 `input/editable-types.ts`，
import 环归零；客户端新增 `components/pill.ts`、`input/synthetic.ts`、`settings/capture.ts`。
截至本轮：62 个测试文件 / 473 断言，`npm run verify` 全绿。

## 安装状态

插件安装在 profile `web`，版本 `0.4.0-alpha.1.0.1`；安装形态是**指向本仓库的软链**
（`~/.dsh/profiles/web/node_modules/dsh-g9n9n-remote -> ~/dsh-plugin/dsh-g9n9n-remote`），
所以 `npm run build` 之后刷新页面即生效，只有改宿主侧代码才需要重启 DSH 进程。
