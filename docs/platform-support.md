# 平台支持与移植指引

**Linux 全部功能完成并实测；macOS 语音与设备发现完成并实测，按键受系统限制（见第三节）；
Windows 只有入口。** 这份文档说明移植时要补什么、接口是什么、以及每个平台的坑。

## 一、已经留好的入口

```
host/platform/
├── backend.ts           平台无关：Backend 契约 + AccessState（ready / needs / unsupported）
├── index.ts             按目录名自动发现后端，无任何平台名字
├── linux/               Linux 实现（已完成）
│   ├── index.ts         唯一入口 create()，返回 Backend
│   ├── atvv-bluez.ts    ATVV 语音，走 BlueZ D-Bus
│   ├── hidraw.ts        按键，读 hidraw 原始报告
│   ├── devices.ts       设备发现：按蓝牙地址区分同型号遥控器
│   └── access.ts        权限探测：找设备 + 试读
├── darwin/              🟢 语音 + 发现完成并实测；按键受系统限制
│   ├── index.ts         create()，装配三个传输
│   ├── helper/main.swift CoreBluetooth + IOHID 的 Swift 辅助进程（voice/keys/list/access）
│   ├── helper-process.ts 行协议驱动，定位并启动辅助进程
│   ├── voice.ts         ATVV 语音，经辅助进程
│   ├── keys.ts          原始 HID 报告，经辅助进程
│   ├── devices.ts       设备发现：system_profiler 的蓝牙视图
│   └── access.ts        权限探测：向辅助进程问 Input Monitoring 的真实状态
└── win32/               待实现（新建目录即可）
```

## 二、后端契约

新增平台就是新增一个目录，导出 `create()`。**不需要改动任何已有文件**——
`loadBackend` 按目录名自动发现平台，里面没有任何操作系统名字。

`create()` 返回的对象必须满足 `host/platform/backend.ts` 里的 `Backend` 接口：

```ts
{
  platform,                          // 平台名
  openVoice(address, { onFrame }),   // ATVV 音频与控制帧
  openKeys(address, { onReport }),   // HID Report 2 的原始字节（3 字节一组）
  access()                           // 权限探测，返回 AccessState
}
```

### openVoice

返回 `{ write(bytes), close() }`。职责：

1. 连接遥控器的 ATVV 服务（UUID 见下）
2. 订阅**音频**和**控制**两个特征 —— 少订阅控制，能力回包就收不到，
   帧长永远未知，所有音频都会被丢弃（Linux 上踩过这个坑）
3. 每次通知调用 `onFrame(Uint8Array)`，**控制帧和音频帧都要转发**，
   分类由 `host/devices/frame-classifier.ts` 按长度做
4. `write` 把主机命令写到 transmit 特征（`MIC_OPEN` 等，但本插件只用 GET_CAPS）

ATVV 三个特征（与平台无关）：

```
服务   AB5E0001-5A21-4F05-BC7D-AF01F617B664
写入   AB5E0002-…   （主机 → 遥控器）
音频   AB5E0003-…   （遥控器 → 主机，notify）
控制   AB5E0004-…   （遥控器 → 主机，notify）
```

### openKeys

返回 `{ path, close() }`，并通过 `onReport(Uint8Array)` 交付**原始报告**。

报文格式（这台 0x011B 固件，已实测）：

```
每报告 3 字节：02 <usage_lo> <usage_hi>
02 42 00 → 上      02 00 00 → 松开
```

**`KeyTransport` 必须带 `ended`**（一个 Promise，流停止时 resolve）。
遥控器休眠会关闭设备节点，这是常态而非错误：听不到这一点的实现会一直坐在
死句柄上，按键从此失效直到插件重载。Linux 实现在读循环的 `finally` 与流的
`error` 事件里各触发一次。

**不要尝试走系统的键盘事件通道。** 这台遥控器的 HID 描述符声明的是
「16 位索引到 usage 表」，而固件实际发「16 位直接 usage」，两者对不上，
所以内核解析出的 consumer 设备**一个键码都没有**（Linux 上实测 `key: 0`）。
必须直接拿原始报告，这也是三个平台做法一致的原因。

### access

返回 `AccessState`：

```js
{ state: 'ready' }
{ state: 'needs', detail: '...', steps: [{ label, command? }] }
{ state: 'unsupported', detail: '...' }
```

`command` 是可选的：需要用户跑命令时给，需要在系统设置里点开关时不给
（硬造一条命令只会让人去找不存在的东西）。

## 三、macOS 要注意什么

> 现状：语音与设备发现已完成并实测，按键受系统限制（见下）。
> Node 调不到 CoreBluetooth 和 IOHID，所以两种链路都由 `helper/main.swift`
> 编译出的辅助进程承担，Node 侧只做行协议驱动与协议解码。
> 协议本身（ATVV 帧、ADPCM、consumer usage）仍在 `host/devices/`，两平台逐字节共用。

### 语音（已完成并实测）

`CoreBluetooth` 连 ATVV 服务。两个关键点，都是踩出来的：

1. **这台遥控器不广播**，`scanForPeripherals` 永远扫不到它。它是 BLE HID 设备，
   `bluetoothd` 已经持有连接，只能用
   `retrieveConnectedPeripherals(withServices: [ATVV])` 拿到它。
2. **CoreBluetooth 用每台主机自己的 UUID 标识外设**，不是蓝牙地址。
   配置文件里存的是 `30:A1:81:E1:4D:4E`，CoreBluetooth 给的是
   `C51DC4C1-…`。两者唯一的共同字段是设备名，所以多只遥控器时按名字区分。

先订阅 audio + control 再发 GET_CAPS，否则能力回包收不到，帧长未知，所有音频帧都会被丢弃。
实测回包 `0b0100020300f70100`，与 Linux 逐字节一致；音频帧 120 字节 ADPCM。

### 按键：分批次，两条路

按键能不能用取决于**批次**，不是取决于权限。不同批次的固件在
「描述符声明的报告长度」和「实际发出的长度」上不一致：

| 批次 | 报告格式 | macOS 表现 | 走哪条路 |
|---|---|---|---|
| HID 0x0110 / FW 26.2 | Report ID 1，描述符 3 字节，固件发完整 3 字节 | 正常上送 IOHID | 原生 HID |
| DIS A0 / FW 26.7 | Report ID 1，描述符 3 字节，单键只发 1 字节 | 被 BTLEServer 丢弃 | 日志恢复 |
| **HID 0x011B（本机）** | **Report ID 2，小端 16-bit usage，描述符声明 3 字节，固件只发 2 字节** | **公开 IOHID 零按键** | **日志恢复** |

本机实测与第三行逐条吻合：

```
描述符 214 字节，report 2 声明 16-bit usage + 8-bit buttons（共 3 字节）
IOHIDDeviceGetReport 对所有 report id 只返回 1 字节：01 / 02 / 03 / 05 / 1E
942 个输入元素（report 2 含 670 个 consumer 元素）按键期无任何变化
按遥控器音量键 20 秒，系统音量恒为 50 —— macOS 自己也没收到
```

**为什么所有原生通道都是 0：** 报文短于描述符声明，`BTLEServer` 在交给 IOHID
之前就整包丢弃。所以 manager 级回调、device 级回调、`IOHIDEventSystemClient`
（三种 client type）、轮询 `GetReport` 全部为空，这是同一个原因的不同表现，
不是权限问题（`IOHIDCheckAccess` 一直是 granted），也不是机制问题
（同一套代码监听全设备时，键盘 12 秒收到 1574 个值）。

**日志恢复怎么工作**（`log-recovery.ts` / `log-keys.ts` / `profile.ts`）：

1. 随包发布 `host/platform/darwin/profiles/bluetooth-logging.mobileconfig`，
   类型 `com.apple.system.logging`，只打开 `com.apple.bluetooth` 子系统的
   `Enable-Private-Data` + `Level.Enable = Debug`。
2. `log stream` 用谓词只取两条句子：
   - `bluetoothd`：`Dispatching GATT indication for device "<UUID>" ...`
   - `BTLEServer`：`Updated input report for ID #<n>: {length = <n>, bytes = 0x<hex>}`
3. 报告句子本身不带设备身份，所以按 **100 ms 窗口**把 dispatch 与 report 配对；
   窗口内出现两只遥控器就是歧义，直接丢弃，不猜。
4. 只接受两种形状：report 1 的 1–2 字节，report 2 的 2 字节小端 usage。

**两种编码不能混用，这是解码层的硬约束。** report 2（本机批次）的字节是
16 位小端 usage；report 1（0x0110 批次）的字节是**索引**——指向 HID 描述符里
按顺序声明的 usage 表。索引 `0x05` 表示"表里第 5 项"，那一项是 `left`，
而不是 usage `0x0005`。按 usage 去解索引会得到**错误的键**，比解不出来更糟，
因为页面会照着执行。

因此 `keysOf(data, reportId?)` 按 id 分流，并且**所有传输层都必须交出带 id 的
原始报文**（hidraw 本来就是这样，Swift 的 IOHID 回调也是）。日志通道原本只传
payload，而 2 字节的 report 1 索引对和 2 字节的 report 2 用法在长度上无法区分，
所以 `log-keys.ts` 现在显式补上 id 字节。这一点由测试第 19 条钉住。

**设置页只提供文件，不给命令。** 这两件事是一个决定的两种做法，而 macOS 已经不做
第一种：新版系统**不允许用命令行安装配置描述文件**，`sudo profiles install` 会被
拒绝，用户照着敲只会失败。所以 `AccessStep` 多了 `file` 字段（`href` / `name` /
`hint`），页面渲染成下载链接加一句安装路径说明，而不是代码块加复制按钮。

安装方式是**双击下载的文件**，然后在「系统设置 → 通用 → 设备管理」里确认；
移除也在同一个地方。这属于降低系统隐私设置，必须由用户本人操作，插件**从不自行安装**。

**注意**：`profiles install` 装的是 **Computer 级**描述文件，`profiles list` 只列
**用户级**，所以查 `profiles list` 会把装好的机器读成「没装」。检测走
`system_profiler SPManagedClientDataType`，并匹配 profile 的 payload 内容
（`com.apple.bluetooth` + `Enable-Private-Data`）而不是显示名——用户改个名字不该
让检测失效。

**系统版本下限**：日志恢复依赖 `BTLEServer` 的 `Updated input report` 日志行。
实测 **macOS 15.8.3 上没有这条日志**（全系统 2 小时内 0 条，`com.apple.hid` 子系统
也没有日志）。参考项目跑在 macOS 26 上，所以这条路在 15.x 不成立——描述文件能让
日志解除脱敏（已验证 `<private>` 归零、设备 UUID 可见），但**没有那条报文日志可读**。

**参考**：批次划分与日志句子格式来自
[G9N9N 兼容性指南](https://remote.zfdang.com/g9n9n-compatibility.html) 与
[zfdang/remote-buddy](https://github.com/zfdang/remote-buddy)（GPL-3.0-only）。
本项目只取协议事实（报文格式、日志字段、100 ms 关联窗口），**未复制其代码**
（本仓库为 Apache-2.0）。

### 权限

读原始 HID 需要「输入监控」（Input Monitoring）授权，在
「系统设置 → 隐私与安全性 → 输入监控」里勾选，授权后通常需要重启进程。

## 四、Windows 要注意什么

### 语音

用 WinRT 的 `BluetoothLEDevice` + `GattCharacteristic.WriteValueAsync` /
`ValueChanged`。注意 `GattSession.MaintainConnection` 会影响独占，
以及 WinRT 的异步 API 在 Node 里需要通过原生模块桥接。

### 按键

用 `CreateFile` 打开 HID 设备 + `HidD_GetInputReport` / `ReadFile` 读原始报告。

找设备：`SetupDiGetClassDevs` 按 HID 类枚举，匹配 `VID_18D1` / `PID_9450`。
**不要按路径或名字找**——和 Linux 上踩过的坑一样，名字不是契约。

好消息：Windows 读 HID 通常**不需要提权**，所以 `access()` 大概率直接返回
`{ state: 'ready' }`。

## 五、移植步骤

1. 建目录 `host/platform/darwin/`（或 `win32/`）
2. 写传输层，导出 `openAtvv(address, { onFrame }): Promise<VoiceTransport>`
3. 写按键层，导出 `openReports(address, { onReport }): Promise<KeyTransport>`；
   `KeyTransport` 必须带 `ended`，遥控器休眠时按它通知上层重连
4. 写权限探测，导出 `probeAccess(address?): Promise<AccessState>`
5. 写 `index.ts`，导出唯一入口 `create()`：

   ```ts
   import type { Backend, Remote } from '../backend.ts'

   export async function create(platform: string): Promise<Backend> {
     return {
       platform,
       openVoice: (address, handlers) => openAtvv(address, handlers),
       openKeys: (address, handlers) => openReports(address, handlers),
       access: (address) => probeAccess(address),
       list: (): Remote[] => discover(),
       choose: (chosen) => resolveAddress(chosen),
     }
   }
   ```

   **不要修改 `host/platform/index.ts`。** 它按目录名发现平台，没有平台名字。
   返回类型标 `Backend` 是硬约束：签名写错会编译失败。

6. 跑 `npm run verify`
7. 实机验证：按键能解出 `up` / `ok` / `back`，语音能录到 3 秒以上音频

`host/devices/`、`host/core/`、`src/` 里的任何文件都**不需要改动**。
如果发现必须改，说明这个接口设计有问题，先回来讨论。

## 六、验证清单

移植完成后，用这套清单自检（Linux 上就是这么验的）：

- [ ] `access()` 返回 `ready`，设置页显示「已授权」
- [ ] 按上/下/左/右，原始报告是 `02 42 00` 这类，解码出 `up down` / `up up`
- [ ] 长按语音键 3 秒，得到 WAV，单声道 16 kHz，能量非零
- [ ] 快按语音键（<1.5 秒），得到空提示而不是空录音
- [ ] 音量键能滚动页面
- [ ] 拔掉遥控器再连回，能自动恢复

## 七、已知的平台差异汇总

| | 语音 | 按键 | 权限 |
| --- | --- | --- | --- |
| Linux | BlueZ D-Bus | hidraw 原始报告 | udev 规则（一次即可） |
| macOS | CoreBluetooth | 需描述文件 + 统一日志 | 输入监控授权 |
| Windows | WinRT GATT | HID API 原始报告 | 通常无需 |

语音部分每个平台都要重写（ATVV 是 GATT 服务，没有跨平台的「原始」层）。
按键部分三个平台都拿原始字节，**解码逻辑完全共用**，这是当初选内核路线的理由。
## 八、踩过的坑（移植前先读这节）

这一节记录已经付出过代价的教训。每条都写清楚**症状**、**根因**和**怎么避免**，
因为其中几条的症状极具误导性，不写下来一定会再犯。

### 1. 订阅是异步的：先确认，再宣告 ready

**症状**：语音输入时好时坏。按一下语音键，录音 1 秒就停，只收到一两个字；
关掉再开有时又正常。Linux 上从不复现。

**根因**：macOS 的 `setNotifyValue()` 是异步的——它返回只代表请求发出去了，
真正生效要等 `didUpdateNotificationStateFor` 回调。原来的 helper 在**调用之后**
就发 `ready`，宿主收到 `ready` 立刻写能力请求帧。如果那一刻订阅还没生效，
遥控器的能力回包（固件**只发一次**）就丢了，`frameSize` 永远是 `null`，
`onAudio` 里的 `if (this.frameSize === null) return` 把所有音频帧静默丢弃。

Linux 没有这个问题的原因是结构性的：它的 helper 先 `StartNotify()` 再打
`ready`，等宿主写能力帧时订阅必然已就位。

**避免**：
- 任何"宣告就绪"都必须基于**系统确认的回调**，不能基于发起请求的调用
- helper 的 `ready` 要作为所有前置条件（句柄到手 + 每个订阅确认）的汇合点，
  用一个 `announceIfReady()` 统一判断，不要在两个回调里各写一遍
- 单次性的握手（能力回包、session 建立）**必须**有重试或基于确认。
  只发一次且不等确认的协议，一旦丢包就是永久失效
- 测试要钉住顺序，而不只是钉住"发出了 ready"：`tests/darwin.test.mjs` 第 20 条
  断言 `ready` 不在发现回调里发出，且必须等 `requiredSubscriptions.isSubset(of:)`

### 2. 重复通知会把每一帧翻倍

**症状**：录音刚开始就结束，或者一句话被切成两三段。

**根因**：BLE 栈可能把同一条通知投递两次。重复的 `audio-start` 会重复 `begin()`，
重复的 `audio-stop` 会把一个正常的录音提前 `finish()`。

**避免**：去重**必须按 handle**，不能用全局槽位。音频流的静音帧字节完全相同，
全局去重会把每隔一帧的正常数据当重复丢掉；反过来，控制帧也不能挤掉
恰好同字节的音频帧。Linux 和 macOS 现在都按 characteristic 路径分槽，
窗口 20ms。

### 3. 平台接口能调用 ≠ 语义一致

**症状**：同样的代码 Linux 稳、macOS 飘。

**根因**：两个平台的 API 形状相似（都有"设通知"、"写值"），但**时序语义不同**。
BlueZ 的 `StartNotify()` 同步完成；CoreBluetooth 的 `setNotifyValue()` 异步完成。
照着一个平台的心智模型写另一个平台，编译器不会报错，只会偶发故障。

**避免**：移植时对每个异步 API 都问一遍"这个调用返回时，事情**真的**做完了吗"，
并去找对应的完成回调。找不到完成回调，说明这个前提不能假设。

### 4. 症状指向错误的方向时，先做对照实验

**症状**："解析不到按键"——但同样的解码代码在 Linux 上是对的。

**根因**：实际是**报文根本没到用户态**，而不是解析写错了。macOS 因为描述符声明的
长度与固件实发的长度不符，在 `BTLEServer` 层就整包丢弃了。

**避免**：怀疑解析之前，先用**同一套监听机制**去听一个已知正常的设备
（比如笔记本键盘），确认机制本身有效。对照组有数据、目标没有，才说明是目标的问题；
对照组也没有，说明是自己的代码或权限问题。这一步能省掉大量瞎猜。

### 5. 不要把需要人配合的验证做成限时实验

**症状**：跑一个"请在 20 秒内按键"的脚本，结果永远是 0，然后回头怀疑代码。

**根因**：人看不到正在运行的命令，只能在这一轮结束后才知道要做什么。任何
秒级窗口在你看到请求时就已经过期了。

**避免**：需要人操作时，用**持续录制**而不是限时采样——把收到的数据追加到文件，
让用户什么时候操作都行，事后读取。或者直接用 `ask_user_question` 停下来等人，
不要自己造倒计时。**基于做不到的时间窗口得出的"失败"结论是假的，不能用来判断代码**。
### 6. 清理函数必须删自己的节点，不能依赖全局单例判断

**症状**：语音内容已经转写并插入输入框，但页面上的「录音中」徽章一直不消失，
跟着页面越来越卡，最后浏览器卡死。关掉这个标签页再打开就正常。

**根因**：`showRecording()` 返回的清除器里有这样一行：

```ts
if (mounted !== own) return   // ← 认为"已经被别人接管了，不用我删"
```
`dictation.ts` 在 `onRecorded` 里做的是「先调用旧清除器，再显示新徽章」。
一旦这段被调用第二次，`mounted` 已经指向新徽章，旧清除器就**直接 return**，
它自己的那个节点永远留在 DOM 里。每个 episode 泄漏一个，而这些节点带
`animation: ... infinite`，浏览器持续合成，**这就是页面卡死的直接原因**。

**避免**：
- 清除器持有自己创建的节点引用，**无条件删除它**；删完再根据需要更新全局变量。
  「全局变量指向别处所以我不管」这种判断，等于把资源泄漏的责任推给不存在的接盘者。
- 凡是往 `document` 上挂节点的模块，挂之前**按 id 查一遍 DOM**。模块变量在页面重载、
  插件重载、HMR 下都可能为 `null` 而节点还在，只信变量就会叠加。
- 带 `infinite` 动画的节点尤其危险：漏一个用户就能感觉到卡，漏几个就卡死。
  测试里用「统计 document 节点数」来断言，比看截图可靠。

