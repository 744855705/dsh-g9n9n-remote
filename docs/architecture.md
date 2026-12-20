# 平台层结构：什么共享，什么私有

> 一条判定规则：**依赖某个 OS API、某个系统命令、某个文件或服务的存在 → 平台私有；否则 → 共享 core。**
> 判不准时再问一句：换一台机器，这段代码要改吗？需要 → 私有。

## 一、共享与私有

| 能力 | 归属 | 现在在哪 |
|---|---|---|
| 地址规范化 | 共享 | `host/core/address.ts` |
| 去重保序、选设备 | 共享 | `host/core/discovery.ts` |
| 选中地址隔离帧/报告 | 共享 | `host/core/device-assignment.ts` |
| 行协议分帧（JSON lines、超长行上限） | 共享 | `host/core/link/line-protocol.ts` |
| 结束信号 `ended` | 共享 | `host/core/link/end-signal.ts` |
| 语音段状态机、固件画像 | 共享 | `host/core/voice-{episodes,firmware}.ts` |
| 语音链路生命周期（重连/看门狗/能力帧） | 共享 | `host/core/voice-session.ts` |
| 按键会话（重连、放弃、路径上报） | 共享 | `host/core/keys/key-session.ts` |
| 按键快照折叠成边沿 | 共享 | `host/core/key-source.ts` |
| ATVV 帧格式 / ADPCM / WAV | 共享 | `host/devices/` |
| 按编号交付文字、串行转写 | 共享 | `host/text-bucket.ts`、`host/core/transcriber.ts` |
| 页面领取文字、焦点上报 | 共享 | `src/remote/remote-text.ts`、`src/remote/remote-page.ts` |
| CoreBluetooth / IOHID 访问 | darwin 私有 | `host/platform/darwin/helper/main.swift` |
| 地址↔CoreBluetooth UUID 解析与来源过滤 | darwin 私有 | `host/platform/darwin/{helper-process,voice,keys,log-keys}.ts` |
| 蓝牙日志恢复、mobileconfig、TCC 判据 | darwin 私有 | `host/platform/darwin/{log-*,profile,access}.ts` |
| `system_profiler` 解析 | darwin 私有 | `host/platform/darwin/devices.ts` |
| BlueZ D-Bus 驱动 | linux 私有 | `host/platform/linux/bluez-driver.ts` |
| hidraw 节点、udev 规则 | linux 私有 | `host/platform/linux/{hidraw,devices,access}.ts` |
| 20ms 去重 | 共享 | `host/core/link/frame-dedupe.ts`；helper 只转发 handle |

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
- `core/link/child-transport.ts`：spawn + ready 握手 + 超时 + stderr 末行 + 退出守卫，
  darwin 与 linux 都改用它；ready 前 / 后的 error 语义以 macOS 那份为准（前者是启动失败，
  后者是链路结束）。Linux 因此第一次获得退出守卫。
- `core/access-flow.ts`：未连接 / 多台 / 记住的那台不在，三种回答与文案共用，
  两个平台只保留各自的权限探测。
- `core/link/frame-dedupe.ts`：20ms 去重上移到 Node，按 handle 分槽；
  两个 helper 只随帧转发 handle（CBUUID / D-Bus path），不再自己丢弃通知。
- `main.swift` 的 `list` 模式已删除；`access` 保留，权限探测仍在调用它。

**没做（下一批）**：

| 项 | 为什么没做 | 做的时候要注意 |
|---|---|---|
| Linux 驱动内部结构调整 | 驱动逻辑已在真机跑通，本次只统一它外面的传输层 | 改 Python 前先按下面的清单跑一遍基线 |

## 七、Linux 真机验收清单

1. 启动 DSH，打开设置页：`/access` 应显示 ready，或明确给出 udev / 配对 的步骤。
2. 按住语音键说一句 → 松手 → 约 1 秒后出字，只插入一次。
3. 说完立刻再按 → 两段各自完整，不串。
4. 方向键 / OK / 返回 → 页面有反应。
5. 遥控器休眠再唤醒 → 不用重启，语音与按键都回来。
6. 退出 DSH 后 `pgrep -f 'python3 -c'` 不再新增进程（退出守卫生效）。
7. 若语音失败，先看 `journalctl -b | grep g9n9n` 与进程退出码，再对照 `docs/voice-firmware-test.md` 的判读表。

## 八、2026-12-12 结构重构

这一轮只动结构，不动行为（`npm run verify` 在每个提交后保持全绿）：

- **格式化与门禁**：`prettier` 3.10.2 进 devDependency，`format:check` 进 `verify`；
  `scripts/same-syntax.mjs` 比较格式化前后的语法树（忽略注释与位置），并带一个「改一个常量必须判红」的坏样本。
- **宿主侧**：`core/delivery.ts`（页面归属与投递）、`routes/`（九条路由一文件一条，`deps` 用 getter 读可变状态）；
  `index.js` 869 → 430 行，只剩会话机与接线。
- **客户端**：`components/pill.ts`、`input/synthetic.ts`、`settings/capture.ts`、`remote/caret-ops.ts`、`input/editable-types.ts`；
  `key-actions.ts` 357 → 167 行，import 环从 1 降到 0。
- **测试**：62 文件 / 473 断言；新增 `delivery`、`delivery-ownership`、`routes`、`capture-listener` 四个文件。

## 九、测试映射

| 模块 | 测试 |
|---|---|
| `core/voice-firmware` | `tests/voice-firmware.test.mjs` |
| `core/voice-episodes` | `tests/voice-episodes.test.mjs` |
| `core/voice-session` | `tests/voice-session.test.mjs` |
| `core/keys/key-session` | `tests/key-session.test.mjs` |
| `core/address` / `core/discovery` | `tests/darwin.test.mjs`、`tests/access.test.mjs` |
| `core/access-flow` | `tests/access-flow.test.mjs` |
| `core/link/line-protocol` | `tests/darwin.test.mjs`、`tests/log-keys.test.mjs` |
| `core/link/child-transport` | `tests/child-transport.test.mjs`、`tests/helper-process.test.mjs` |
| `core/link/frame-dedupe` | `tests/frame-dedupe.test.mjs` |
| `host/text-bucket` | `tests/text-bucket.test.mjs` |
| `host/core/transcriber` | `tests/transcriber.test.mjs` |
| `host/core/delivery` | `tests/delivery.test.mjs` |
| `host/routes`（设备列表/选择、领取文字、日志描述文件） | `tests/routes.test.mjs` |
| `index.js` 的投递接线（真实路由 + 假后端） | `tests/delivery-ownership.test.mjs` |
