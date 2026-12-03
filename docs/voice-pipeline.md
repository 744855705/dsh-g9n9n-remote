# 遥控器语音链路：定版设计

> 这份文档是**冻结的契约**。下面七条不变量、四层依赖方向、固件画像的字段，是这块逻辑的边界；
> 后续整体重构也不许动它们。要改，先改这份文档并说明理由。
>
> 行为依据来自真机抓帧，规程与基线见 [`voice-firmware-test.md`](./voice-firmware-test.md)；
> 本轮原始数据在 `.dsh/handover/evidence/voice-session-20261204-0200.md`。

## 一、目标与非目标

**目标**：一次按键 = 一段完整音频 = 一次转写 = 一次插入。两平台共用同一套语义，固件差异只以数据表达。

**非目标**：

- 不做录音时长上限（固件自带的约 60 秒上限接受，丢了尾部不额外提示）。
- 不用任何「多久没数据」的推断来结束一段。
- 不做续流、不做分片、不做重连之外的补救。
- 不在这一层做转写或插入的决策。

## 二、真机模型（参考固件，2026-12-04 实测）

```
按下
  ├─ audio-start（4 字节，sessionId 递增）        ← 立刻
  ├─ 首帧音频                                     ← +331~347ms
  ├─ 持续推流 61.5~62.8 fps（16ms/帧）             ← 说话、停顿、沉默都不影响
  │    · 最长 59984ms（约 60.0 秒），到点自己停，不发任何帧
  └─ 松手
       ├─ 音频在松手时停止
       └─ audio-stop（2 字节 00 02，无 sessionId）  ← 松手后 777~1018ms

松手后 ~1 秒内再按：固件等上一段 stop 发完，再发下一段 start（实测间隔 15ms / 1ms）。
空闲：不发任何帧。
```

## 三、七条不变量

| # | 不变量 | 代码位置 | 测试 |
|---|---|---|---|
| I1 | 一段只由 `audio-start` 开启；音频先到才兜底开段 | `voice-episodes.ts` `press` / `audio` | episodes #8 |
| I2 | 一段只由 `audio-stop`、链路结束、下一次按压关闭；**没有时间假设** | `release` / `linkEnded` / `press` | episodes #1 #2 #5；session #11 |
| I3 | 每段有编号，capture 带编号交付，页面按编号领取 | `voice-episodes.ts` `nextId`；`index.js`；`latest-capture.ts` | episodes #1；latest-capture #1~#3 |
| I4 | stop 不带编号 → 按次数记账；带编号 → 按编号精确关联（唯一的固件分支） | `press` / `release` | episodes #3 #4 #9 |
| I5 | 欠账 120 秒清理（只清账，不是录音上限） | `OWED_CLEANUP_MS` + `onDebtDeadline` | episodes #4；session #11 |
| I6 | 页面串行转写，但每次按压都进队列，一个不丢 | `serial-queue.ts`；`dictation.ts` | serial-queue #1~#4 |
| I7 | 没有 stop 的段，在下一次按压或链路结束时**一定**交付 | `press` / `linkEnded` | episodes #3 #5 |

## 四、分层与依赖方向

依赖只能向下，任何一层都不许反向 import。

```
页面  src/remote/{dictation,serial-queue,remote-capture,remote-trigger}.ts
   ↓  HTTP /capture?episode=N（按编号领取）
宿主  index.js                        段号 → 交付；固件画像的入口
   ↓
链路  host/core/voice-session.ts      连接 / 重试 / 看门狗 / 能力帧 / 欠账定时器
   ↓
语义  host/core/voice-episodes.ts     纯状态机：无 I/O、无定时器、时钟注入
   ↓  读取
策略  host/core/voice-firmware.ts     FirmwareProfile：唯一的固件差异点（数据）
   ↓  读取
协议  host/devices/atvv.ts            字节 → 类型化事件；帧布局由 layout 参数给
   ↓
平台  host/platform/{darwin,linux}    只搬字节（openVoice 的 transport）
```

| 层 | 知道什么 | 不知道什么 |
|---|---|---|
| voice-session | 传输、重连、能力帧、定时器 | 段的含义、固件布局 |
| voice-episodes | 事件与段的规则 | 谁在传字节、谁在计时 |
| voice-firmware | 某版固件的实测值 | 任何流程 |
| atvv | 字节格式 | 谁在用它 |
| platform | OS API | 段、固件、页面 |

## 五、状态机（`VoiceEpisodes`）

| 输入 | 当前状态 | 动作 |
|---|---|---|
| `audio-start(N)` | 无段 | 开新段（id+1，session=N），`onStart(id)` |
| `audio-start(N)` | 有段，session=null | 认领 N，**不切段** |
| `audio-start(N)` | 有段，session=N | 忽略（重复通知） |
| `audio-start(N)` | 有段，session≠N | 交付旧段 `superseded`；仅当 stop 无编号时记一笔欠账；开新段 |
| `audio-stop(null)` | 有段，owed>0 | owed−1，忽略（这是上一段的迟到帧） |
| `audio-stop(null)` | 有段，owed=0 | 交付 `remote` |
| `audio-stop(N)` | 有段，session=N | 交付 `remote` |
| `audio-stop(N)` | 有段，session≠N | 忽略（它属于别的段） |
| `audio` | 无段 | 兜底开段（session=null），再解码 |
| `audio` | 有段 | 解码累加（帧长为空则丢弃） |
| 链路结束 | 有段 | 交付 `ended`，清欠账 |
| 欠账到期 | owed>0 | owed=0 |
| `reset` | 任意 | 清空、不报告（卸载时用） |

`reason` 只有三个值：`remote`（固件说松手了）、`superseded`（下一次按压先到，音频完整）、
`ended`（链路先断，尾部可能缺失）。页面只在 `ended` 时提示。

## 六、固件兼容（开闭原则的落点）

`FirmwareProfile` 的字段：

| 字段 | 参考值 | 影响行为吗 |
|---|---|---|
| `control.startOpcode` / `stopOpcode` | `0x04` / `0x00` | 是（解析） |
| `control.startEpisodeOffset` | `3` | 是（解析） |
| `control.stopEpisodeOffset` | `null` | **是**：有值时按编号关联，不再记欠账 |
| `frameIntervalMs` | `16` | 否（文档与诊断） |
| `stopDelayMs` | `1000` | 否（文档与诊断） |
| `maxStreamMs` | `60000` | 否（文档与诊断） |
| `queuesPressBehindStop` | `true` | 否（文档与诊断） |

只有 `control.*` 会改变逻辑；其余是实测记录，供下一版对比与文档引用。

**新增一版固件**（不改代码）：

```bash
G9N9N_VOICE_PROFILE='{"id":"batch-b","control":{"stopEpisodeOffset":1}}' npm run ...
```

规则：

1. 只写与参考固件不同的字段，其余沿用参考值。
2. 校验失败 → 逐字段回落到参考值并打印告警，**绝不让麦克风起不来**。
3. 若新固件让某条不变量不再成立（例如松手不发 stop），那是设计变更：先改本文档、
   再改状态机与测试，不许在 profile 里塞逻辑。

## 七、端到端时序

```
按下 → 固件 audio-start → VoiceEpisodes 开段 → index.js 发布 {kind:'voice', episode:N}
     → 页面 dictation.start(N) → 入队（一次只转写一条）
     → POST /capture?episode=N（等待，最长 90s）
松手 → 固件 audio-stop（约 1s 后）→ 交付 {id:N, wav, seconds, reason}
     → 只交给等待 N 的请求；更早的录音被丢弃；同一 N 的第二个请求答 busy
     → 页面拿到音频 → 转写 → 插入 → 队列里的下一次按压继续
```

## 八、失败模式与兜底

| 失败 | 兜底 | 用户看到 |
|---|---|---|
| 固件不发 stop | 下一次按压 / 链路结束时交付（I7） | 文字晚到，但不是碎片 |
| stop 帧丢失 | 欠账计数，120s 后写掉（I5） | 无感；下一段照常 |
| 能力帧丢失 | 按下时补发；仍丢则这段空交付 | 「没有识别到语音」 |
| 按住超过 60 秒 | 前 60 秒在松手后交付，之后丢失 | 文字缺尾部（用户已接受，不加提示） |
| 链路断开 | 已收音频交付，2 秒后重连 | 「连接中断，末尾可能缺失」 |
| 页面转写慢 | 按压进队列，串行执行 | 照常出字，顺序不串 |
| 页面请求晚到 | 录音按编号存最多 4 条，编号不匹配就丢弃 | 不会把上一句插到这一句 |
| 空闲 | 什么都不做 | 无 |

## 九、平台边界

平台只提供一个东西：`TransportOpener`。

```ts
(handlers: { onFrame(data: Uint8Array): void }) => Promise<{
  write(data: Uint8Array): boolean
  readonly ended: Promise<void>   // 链路结束，包括遥控器睡着
  close(): void
}>
```

- 平台不解析帧、不认识段、不设定时器。
- `ended` 必须真实：链路断了不报，宿主就会一直以为连着（历史缺陷）。
- 两平台共用 `voice-session` / `voice-episodes` / `voice-firmware` / `atvv`。

## 十、代码与测试映射

| 文件 | 职责 | 测试 |
|---|---|---|
| `host/core/voice-firmware.ts` | 固件画像与校验 | `tests/voice-firmware.test.mjs` |
| `host/core/voice-episodes.ts` | 段状态机 | `tests/voice-episodes.test.mjs` |
| `host/core/voice-session.ts` | 链路生命周期 | `tests/voice-session.test.mjs` |
| `host/devices/atvv.ts` | 帧格式与布局 | `tests/atvv.test.mjs` |
| `src/remote/serial-queue.ts` | 页面串行队列 | `tests/serial-queue.test.mjs` |
| `src/remote/dictation.ts` | 领取与转写接线 | `tests/remote-trigger.test.mjs` |
| `host/latest-capture.ts` | 按编号交付 | `tests/latest-capture.test.mjs` |
| 整条链路 | 路由端到端 | `tests/capture-flow.test.mjs` |

## 十一、变更规则（冻结边界）

**可以改**：

- 固件画像的值（实测变了就更新，并在 `voice-firmware-test.md` 记新基线）。
- 链路层的重连节奏、看门狗阈值（不影响语义）。
- 页面侧的提示文案、队列实现。
- 平台 transport 的内部实现（只要 `ended` 真实）。

**不许改（改了就是重新设计，必须先改本文档）**：

- 七条不变量中的任何一条。
- 在段内引入「静音多久算结束」或「最长录多久」的逻辑。
- 让页面按「最新一条」而不是按编号领取录音。
- 让平台层解析帧、判断段、设定时器。
- 为了兼容某版固件，在 `voice-session` / `voice-episodes` 里写 if 分支——
  差异只能进 `FirmwareProfile`。

## 十二、新增一个平台要做什么

1. 新建 `host/platform/<平台>/index.ts`，导出 `create()` 返回后端。
2. 实现 `openVoice(address, handlers): Promise<VoiceTransport>`：订阅 ATVV，转发原始帧，
   链路断开时 resolve `ended`。
3. 实现 `openKeys` / `access` / `list` / `choose`。
4. 跑 `tests/voice-session.test.mjs`（状态机共用，不用改）。
5. 真机按 `voice-firmware-test.md` 跑一遍，把基线填进它第七节。
