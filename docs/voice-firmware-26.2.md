# Chromecast Remote 固件 26.2 / A0 —— 语音/录音通路特征

> 对象：`47:54:51:78:71:43`（`Chromecast Remote`），Linux + BlueZ 实测。
> 版本号读自标准设备信息服务（DIS）：`0x2A26 Firmware = "26.2"`、`0x2A28 Software = "26.2"`。
> 六轮抓帧（T0/T1/T3/T4/T5a/T5b）于 2026-12-11 完成；原始日志见第七节。
> 与 26.5 的差异见第五节，逐项对照 [`voice-firmware-26.5.md`](./voice-firmware-26.5.md)。

## 一、设备身份（DIS，2026-12-11 读取）

| 特征 | 值 |
|---|---|
| Device Name | `Chromecast Remote` |
| Address | `47:54:51:78:71:43` |
| Appearance | `0x03C1` |
| Model Number `0x2A24` | `A0` |
| Serial `0x2A25` | `21111HFAK5QNVQ` |
| **Firmware `0x2A26`** | **`26.2`** |
| Hardware `0x2A27` | `PVT/MP` |
| **Software `0x2A28`** | **`26.2`** |
| Manufacturer `0x2A29` | `Google Inc.` |
| PnP ID `0x2A50` | vendor `0x18D1` / product `0x9450` / version `0x0110` |
| BlueZ Modalias | `bluetooth:v18D1p9450d0110` |

参考页（[G9N9N 兼容性指南](https://remote.zfdang.com/g9n9n-compatibility.html)，2026-12-09）把
`18D1:9450 / HID 0x0110 / A0 / 26.2 / 26.2 / PVT/MP` 列为「已验证全功能样机」。
本机与该行逐字段吻合。

## 二、GATT 与能力协商

ATVV 服务与 26.5 相同：`ab5e0001-…`，写 `ab5e0002-…`，音频 `ab5e0003-…`，控制 `ab5e0004-…`。
DIS `0x180A`、电量 `0x180F`、HID `0x1812` 均在。

参考页记录该批次的 `GET_CAPS` 回包为 `0b 01 00 02 03 00 a0 00 00`：
ATVV 1.0 / 16 kHz IMA-ADPCM / **160 字节帧**。本轮抓帧没有发 `GET_CAPS`（遥控器按物理键自行开流），
实测每帧 160 字节、50 fps → **20 ms 一帧**，与回包一致。

## 三、控制帧

| 帧 | 字节 | 说明 |
|---|---|---|
| 开始一段 | `04 03 02 <session>` | `offset 3` 是会话号；本轮实测 `0x2e`、`0x2f` |
| START_SEARCH | `08` | 1 字节，紧跟 start（同一毫秒级） |
| 同步 | `0a 02 00 <seq16> 00 00 00` | 7 字节；`offset 4–5` 是 predictor、`offset 6` 是 step index（本轮样本均为 0）；约每 **320 ms** 一帧 |
| 松手 | `00 02` | 2 字节，不带会话号 |
| 60 秒上限 | `00 08` | 2 字节，不带会话号；**这一版固件在 60.0 秒处自己发** |

会话号是单字节；本轮 `0x2e` → `0x2f` 递增。

## 四、实测时序（2026-12-11，Linux）

### T1 正常一句

| 测量项 | 实测 |
|---|---|
| 按下 → 首帧音频 | 181 ms |
| 音频帧 | 254 帧 / 40640 字节 / 160 B 每帧 |
| 首帧到末帧 | 5055 ms |
| 帧率 | 50.0 fps（20 ms 一帧） |
| 段内最大帧间隔 | 46 ms |
| 松手 → `audio-stop` | 13 ms |
| 控制帧 | `08` 1 次 + `sync` 16 次 |

### T3 点按（不出声）

| 测量项 | 实测 |
|---|---|
| 音频帧 | 0 |
| start → stop | 149 ms |
| stop | `00 02` |

### T4 连按 ×3

| 段 | 时长 | 首帧 | stop 延迟 |
|---|---|---|---|
| 1 | 765 ms | 151 ms | 14 ms |
| 2 | 929 ms | 166 ms | 0 ms |
| 3 | 959 ms | 181 ms | 14 ms |

stop → 下一 start：1426 ms / 1785 ms；**三段都是 stop 先、start 后**，无 `superseded`。
（用户没能在 0.5 秒内再按，但这一版 stop 只有 0–14 ms，边缘场景实际不会撞上。）

### T5a 长按 76.5 秒，**不发** `MIC_EXTEND`

| 测量项 | 实测 |
|---|---|
| 音频 | 2992 帧 / 59808 ms；帧率 50.0 fps |
| 60 秒处 | **+60004 ms 收到 `00 08`，音频同时停止** |
| 松手（约 +76.5 秒） | 再收到一个 `00 02`；此时没有打开的段 |
| 结论 | **没有保活时，这一版在 60.0 秒主动关段并停流** |

### T5b 长按 190.96 秒，**每 10 秒发** `MIC_EXTEND`

| 测量项 | 实测 |
|---|---|
| `MIC_EXTEND` | `0e 2f`，19 次，间隔 10.0 秒（22.841s → 202.840s） |
| 音频 | 9539 帧 / 1526240 字节；首帧到末帧 190763 ms；50.0 fps |
| 60 秒处 | **没有 `00 08`，没有断流** |
| 松手 | `00 02`，末帧后 15 ms |
| 段内最大帧间隔 | 90 ms（单次；9539 帧 ≈ 190.763s / 20ms，未丢帧） |
| 结论 | **`MIC_EXTEND` 有效；190.96 秒内没有观察到固件上限** |

`MIC_EXTEND` 是 ATVV 1.0 的 `0e <session>`；会话号取自 start 的 `offset 3`。参考实现每 10 秒一次。

## 五、与 26.5 的差异

| 测量项 | 26.5（`voice-firmware-26.5.md`） | 26.2 / A0（本机） |
|---|---|---|
| 帧长 / 帧率 | 240 B / 30 ms / 33.3 fps | **160 B / 20 ms / 50 fps** |
| 按下 → 首帧 | 37~87 ms | **181 ms** |
| 松手 → stop | 0~24 ms | **13~15 ms** |
| 点按 | 30~150 ms（1~5 帧） | **0 帧，149 ms 后 `00 02`** |
| 60 秒上限 | 音频停、不发 stop | **+60.0 s 主动发 `00 08` 并停流** |
| `MIC_EXTEND` | 忽略 | **有效；190.96 s 无上限** |
| 额外控制帧 | `sync`（26.5 文档已记录） | `08` + `sync`（约每 320 ms） |

**对插件最要紧的两条**：

1. **control 布局不变**：start `04 03 02 <sid>`、stop opcode `00`；`08` / `sync` 都不改变段语义。
2. **保活是必需的**：不发 `MIC_EXTEND` 时，60.0 秒的 `00 08` 会关闭段，后面的语音丢失；
   每 10 秒发 `0e <sid>` 才能继续。

## 六、对实现的含义

- `voice-session` 在 remote 模式下，收到 `audio-start` 后每 10 秒写一次 `0e <sid>`；
  stop / 链路结束 / 切到 system 模式时停掉定时器。26.5 与 `0x011B` 会忽略它，不影响旧路径。
- `0x08` 是 `unknown`，`sync` 走既有 `sync` 分支（重置解码器）；两者都不产生新的段。
- 26.2 的 stop 延迟是 13~15 ms，页面徽章会比 26.5 更早切「识别中」；不需要改代码。
- 26.2 的 60 秒上限**有 stop**（`00 08`），所以不保活时插件仍会在 60 秒交付前 60 秒的音频，
  不会出现 26.5 那种「段一直开着」的情况。
- `maxStreamMs` 在 26.2 上不是固件上限；主机侧当前不设上限，录音长度由按键按住时长决定。

## 七、证据

| 内容 | 位置 |
|---|---|
| 六轮原始抓帧 + analyze JSON + INDEX | `.dsh/sessions/session-4857754a-32b1-4aa3-ac56-f612eeaccd82/tasks/20261211-2250-firmware-26.2-calibration/evidence/` |
| 抓帧脚本（Linux，含 MIC_EXTEND） | `docs/voice-test/capture-linux.mjs` |
| 与 26.5 的行为模型 | `docs/voice-firmware-26.5.md` |
| 兼容性参考页 | https://remote.zfdang.com/g9n9n-compatibility.html |
