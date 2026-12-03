# 平台层结构：什么共享，什么私有

> 一条判定规则：**依赖某个 OS API、某个系统命令、某个文件或服务的存在 → 平台私有；否则 → 共享 core。**
> 判不准时再问一句：换一台机器，这段代码要改吗？需要 → 私有。

## 一、共享与私有

| 能力 | 归属 | 现在在哪 |
|---|---|---|
| 地址规范化 | 共享 | `host/core/address.ts` |
| 去重保序、选设备 | 共享 | `host/core/discovery.ts` |
| 行协议分帧（JSON lines、超长行上限） | 共享 | `host/core/link/line-protocol.ts` |
| 结束信号 `ended` | 共享 | `host/core/link/end-signal.ts` |
| 语音段状态机、固件画像 | 共享 | `host/core/voice-{episodes,firmware}.ts` |
| 语音链路生命周期（重连/看门狗/能力帧） | 共享 | `host/core/voice-session.ts` |
| 按键会话（重连、放弃、路径上报） | 共享 | `host/core/keys/key-session.ts` |
| 按键快照折叠成边沿 | 共享 | `host/core/key-source.ts` |
| ATVV 帧格式 / ADPCM / WAV | 共享 | `host/devices/` |
| 页面领取、串行队列 | 共享 | `host/latest-capture.ts`、`src/remote/serial-queue.ts` |
| CoreBluetooth / IOHID 访问 | darwin 私有 | `host/platform/darwin/helper/main.swift` |
| 蓝牙日志恢复、mobileconfig、TCC 判据 | darwin 私有 | `host/platform/darwin/{log-*,profile,access}.ts` |
| `system_profiler` 解析 | darwin 私有 | `host/platform/darwin/devices.ts` |
| BlueZ D-Bus 驱动 | linux 私有 | `host/platform/linux/bluez-driver.ts` |
| hidraw 节点、udev 规则 | linux 私有 | `host/platform/linux/{hidraw,devices,access}.ts` |
| 20ms 去重 | 平台私有（暂） | helper 内；上移要先给帧事件加通道号 |

## 二、平台只实现四个策略

`host/platform/backend.ts` 把契约拆成四个能力接口，平台返回的组合必须同时具备：

```ts
interface VoiceLinkFactory { openVoice(address, handlers): Promise<VoiceTransport> }
interface KeyLinkFactory   { openKeys(address, handlers): Promise<KeyTransport> }
interface Discovery        { list(): Promise<Remote[]>; choose(chosen): Promise<string|null> }
interface AccessProbe      { access(address?, options?): Promise<AccessState> }

interface Backend extends VoiceLinkFactory, KeyLinkFactory, Discovery, AccessProbe {
  readonly platform: string
}
```

平台**不许**：解析帧、判断段、设定时器、决定重连节奏、拼权限文案。
平台**必须**：真实上报 `ended`（链路断开包括遥控器睡着）。

## 三、依赖方向

```
平台（OS API） → devices（协议） → core（流程） → index.js（路由） → 页面
```

只能向右 import，不能反向。`core/` 里不出现 `platform/darwin`、`platform/linux`；
`platform/` 里不出现 `index.js` 的东西。

## 四、新增一个平台

1. 新建 `host/platform/<平台>/index.ts`，导出 `create()`。
2. 实现四个策略；语音只搬字节，必须上报 `ended`。
3. 跑 `npm run verify`（共享层的测试全部覆盖到）。
4. 真机按 `voice-firmware-test.md` 跑一遍，把基线填进它第七节。

## 五、新增一版固件

只加数据，不改代码：`G9N9N_VOICE_PROFILE='{"id":"batch-b","control":{"stopEpisodeOffset":1}}'`。
校验失败逐字段回落并告警。细节见 `voice-pipeline.md` 第六节。

## 六、这次做了什么、没做什么

**做了**：

- 语音定版四层（固件画像 / 段状态机 / 链路层 / 页面队列），`docs/voice-pipeline.md`。
- `core/address.ts`、`core/discovery.ts`、`core/link/{line-protocol,end-signal}.ts`，两平台都改用它。
- 契约拆成四个能力接口（`VoiceLinkFactory` / `KeyLinkFactory` / `Discovery` / `AccessProbe`）。
- 按键循环从 `index.js` 下沉到 `host/core/keys/key-session.ts`，有自己的测试。
- Linux 的 BlueZ 驱动独立成 `linux/bluez-driver.ts`，Linux 的分帧改用共享 `parseChunk`。

**没做（下一批）**：

| 项 | 为什么没做 | 做的时候要注意 |
|---|---|---|
| `core/link/child-transport.ts`（共享 spawn + ready 握手） | 它同时改两平台的子进程生命周期与 ready 语义；macOS 有替身进程测试，Linux 那段 Python 无法单测 | 以 macOS 的语义为准（ready 前的 error = 启动失败，ready 后 = 链路结束），迁移后 Linux 首次获得退出守卫，需要真机观察会不会出现重连风暴 |
| `core/access-flow.ts`（未连接/多台/未选中的三段式） | 纯文案与流程去重，收益小于风险 | 文案逐字保留，平台只提供「权限探测」结果 |
| `core/frame-dedupe.ts`（20ms 去重上移） | helper 的帧事件不带通道号，上移必须先改 Swift/Python 的协议 | 改协议后再动，否则会把「按通道去重」退化成「全局去重」 |
| Linux 真机验收 | 本机是 macOS | 按 README 的 Linux 验收清单跑一遍 |

## 七、测试映射

| 模块 | 测试 |
|---|---|
| `core/voice-firmware` | `tests/voice-firmware.test.mjs` |
| `core/voice-episodes` | `tests/voice-episodes.test.mjs` |
| `core/voice-session` | `tests/voice-session.test.mjs` |
| `core/keys/key-session` | `tests/key-session.test.mjs` |
| `core/address` / `core/discovery` | `tests/darwin.test.mjs`、`tests/access.test.mjs` |
| `core/link/line-protocol` | `tests/darwin.test.mjs`、`tests/log-keys.test.mjs` |
| `src/remote/serial-queue` | `tests/serial-queue.test.mjs` |
