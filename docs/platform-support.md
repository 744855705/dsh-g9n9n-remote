# 平台支持与移植指引

**Linux 全部功能完成并实测；macOS 语音与设备发现完成并实测，按键受系统限制（见第三节）；
Windows 语音、设备发现与按键已实现，并在 26.2/A0 与 26.5/A3 真机验证（见第四节）。**
这份文档说明移植时要补什么、接口是什么、以及每个平台的坑。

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
│   ├── helper/main.swift CoreBluetooth + IOHID 的 Swift 辅助进程（voice/keys/access）
│   ├── helper-process.ts 行协议驱动，定位并启动辅助进程
│   ├── protocol.ts      行协议的纯函数分帧，含 1MB 行上限（LineSplitter）
│   ├── voice.ts         ATVV 语音，经辅助进程
│   ├── keys.ts          原始 HID 报告，经辅助进程；原生无报文时回退到日志
│   ├── log-keys.ts      从 unified log 恢复被丢弃的短报文
│   ├── devices.ts       设备发现：system_profiler 的蓝牙视图，5 秒缓存
│   ├── profile.ts       描述文件是否已装，30 秒缓存，异步探测
│   └── access.ts        权限探测：向辅助进程问 Input Monitoring 的真实状态
└── win32/               Windows 实现
    ├── index.ts         create()，装配共享的地址绑定表
    ├── helper/main.cpp  C++/WinRT 辅助进程（list / firmware / voice / keys）
    ├── helper-process.ts 行协议驱动与固件读取
    ├── binding-store.ts GATT 连接与 ETW 连接句柄的绑定
    ├── voice.ts         ATVV 语音 + 连接句柄发布
    ├── keys.ts          按键：按固件选 ETW（26.2）或原始 HID（其余）
    ├── devices.ts       SetupAPI 枚举 consumer HID，按蓝牙地址去重
    └── access.ts        权限探测：BthPort 的三项 ETW 注册表值与可复制命令
```

## 二、后端契约

新增平台就是新增一个目录，导出 `create()`。**不需要改动任何已有文件**——
`loadBackend` 按目录名自动发现平台，里面没有任何操作系统名字。

`create()` 返回的对象必须满足 `host/platform/backend.ts` 里的 `Backend` 接口：

```ts
{
  platform,                              // 平台名
  openVoice(address, { onFrame }),       // ATVV 音频与控制帧
  openKeys(address, { onReport, onPath?, onSilent? }),
                                         // HID Report 2 的原始字节（3 字节一组）
  access(address?, { fresh? }),          // 权限探测，返回 AccessState
  list(),                                // 已连接的遥控器，可以是 Promise
  choose(chosen)                         // 用哪个，可以是 Promise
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
   配置文件里存的是那串地址形式的外设标识，CoreBluetooth 给的是
   `C51DC4C1-…` 这样的 UUID。配置文件里仍然只存蓝牙地址，不在 profile 里保存 UUID；
   每次打开连接时，macOS 后端通过 IOHID 设备的 `DeviceAddress` 与
   `PhysicalDeviceUniqueID`（后者与 `CBPeripheral.identifier` 一致）实时解析出选中地址的 UUID。
   例如本机实测 `70:4F:08:22:16:E5` ↔ `28A00522-8B30-166F-C28A-9AED58F0D043`。
   helper 只连接这个 UUID 的外设；找不到或映射不唯一就直接报错退出（fail closed），
   绝不按设备名、型号或“只剩一个候选”连接。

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

**两条路不是二选一。** 装了描述文件时，原生与日志同时开着：系统接受的批次由原生送达，
被丢弃的批次由日志补上，两边都到的报文不会重复触发按键——`KeySource` 折的是 level 快照，
相同快照不产生 edge。曾经有过「6 秒静默就判定这个批次被丢、关掉原生」的逻辑，那等于拿
「用户还没按键」当「批次被丢」；在日志一行都没有的 15.x 上，它会把唯一能用的通路拆掉，
按键从此全死到宿主重启。该逻辑已于 2026-12-12 删除（`keys.ts`）。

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
   窗口内出现两只遥控器就是歧义，直接丢弃，不猜；而且只接受 dispatch 的 peripheral UUID
   等于选中地址解析出的 UUID 的报告，其他 UUID 的报告不收。身份解析失败时日志通道不开启。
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

### 多遥控器隔离与输入法共存契约

- 唯一身份是规范化的**蓝牙地址**；设备名、型号、VID/PID 与“唯一在线候选”都不能用来代替它。
  同型号两只遥控器可以分别分配给插件和遥控器语音识别输入法，由各自的设置项选择地址。
- macOS 地址到 CoreBluetooth 身份的解析每次都从当前 IOHID 设备读取（`DeviceAddress` ↔
  `PhysicalDeviceUniqueID` ↔ `CBPeripheral.identifier`），不写回 profile；重新配对后 UUID 变化也能跟随。
  解析不到、存在歧义或目标不在线时明确报错，不退回其他候选。
- 语音 helper 只连接并订阅选中 UUID 的 `CBPeripheral`，`bound`/`ready` 与每一帧都带实际地址与
  peripheral UUID；宿主逐帧校验选中地址与 UUID，不匹配的帧丢弃。
- 原生按键 helper 通过发送方 `IOHIDDevice` 的 `DeviceAddress` 过滤，只转发选中地址的报告；
  报告带实际地址与 peripheral UUID，宿主再次校验。日志恢复按选中 peripheral UUID 过滤 dispatch 归属。
- 宿主已经明确选择过 `remote` 后，该地址离线就保持离线并提示，不会自动改绑到另一只在线遥控器，
  也不会改写配置；只有从未选择过且仅一只在线时才自动采用。切换或重连时旧连接的迟到帧/事件按
  连接代际丢弃，避免旧遥控器的音频进入新会话。
- 后续写遥控器语音识别输入法时复用同一映射与过滤规则：每个应用只连接/接受自己选中地址对应的外设 UUID，
  两边同时说话时 ATVV 语音流在 CoreBluetooth 外设层就是独立连接，不会混到对方会话。

### 媒体键：只在实测档案上提供开关

macOS 会把遥控器 OK 键产生的媒体事件交给 `com.apple.rcd`（用户级 LaunchAgent）——
没有正在播放的应用时，它启动 Music。两条更细的路已实测排除：

- `hidutil property --set '{"UserKeyMapping":…}'`：属性确实落在设备上（回读可见），
  但 Consumer 页的源用法不经过它——映射到 `0x0C000079`、`0x70000028` 都不生效；
- `CGEventTap`（HID 层 + 会话层）：对照组的键盘按键可见，这颗键的媒体事件不可见。

所以设置页只给一条**命令**，由用户复制执行，插件不代跑：停用用
`launchctl disable gui/$(id -u)/com.apple.rcd && launchctl bootout …`，恢复用
`launchctl enable … && launchctl bootstrap …`。命令是终端、SSH 与脚本都成立的载体；
真需要密码时也在用户自己的 shell 里输入，凭据不经过插件。该命令在本机无需 sudo。

**影响范围是会话级的，不是设备级**：停用后本机所有媒体键（播放/暂停、上一首/下一首）
失效，不只是这只遥控器；音量与静音走另一条路径，不受影响（实测 50 → 56 → 69 → 100）。
`launchctl disable` 是持久覆盖，重启后仍保持，必须显式恢复。

**门禁**：只有 `host/platform/darwin/media-keys.ts` 登记的这一组才提供——
设备固件 `26.5` + macOS `15.8.3`。命中时 `/g9n9n-remote/media-keys` 返回 200，
否则 404；设置页拿不到就整块不渲染。其他平台的后端根本不带 `mediaKeys` 成员，
所以页面上不会出现「别的系统的命令」。

### 权限

读原始 HID 需要「输入监控」（Input Monitoring）授权，在
「系统设置 → 隐私与安全性 → 输入监控」里勾选，授权后通常需要重启进程。

## 四、Windows 要注意什么

### 语音

用 WinRT 的 `BluetoothLEDevice` + `GattCharacteristic.WriteValueAsync` /
`ValueChanged`，由 C++/WinRT 辅助进程实现（Node 不能直接调用 WinRT）。26.2 与 26.5 的
ATVV 特征属性都是 **Notify**；必须用 `WriteClientCharacteristicConfigurationDescriptorAsync(Notify)`
并等两个订阅都成功后 helper 才发 `ready`。不能用 Indicate（26.5 返回 `0x80650080`）。

`firmware` 模式读 Device Information Service 的 `0x2A26` 固件字符串；宿主据此选
`g9n9n-26.2` / `g9n9n-26.5` 语音配置。

### 按键

先读固件，按批次选路（**按蓝牙地址选中的那一只**，不按型号或报文长度猜）：

- **26.5 / A3**（普通 G9N9N）：用 `CreateFile(GENERIC_READ)` 打开该地址的 consumer HID
  collection，`ReadFile` 读原始报告。26.5 的 3 字节报告 `01 06 00`（OK）直接交给共享 `keysOf`。
- **26.2 / A0**：Windows HID 栈不交付报告（`ReadFile` 永远无数据，WinRT HID `AccessDenied`），
  且它在空中发的是描述符之外的 8 字节 `[idx, 0, ...]`。只能读 BthPort ETW Event 402 的 ATT 通知，
  包在 helper 里把 8 字节归一化成共享解码器能读的 report 1。

**地址归属（防止另一只遥控器触发）：**

- 26.2 的 ETW 只看到 HCI 连接句柄，看不到蓝牙地址。语音 helper 在自己的 GATT 连接上发送一条
  无害的 ATVV `GET_CAPS` 写命令（Write Without Response，**永远不会被 GATT 缓存**），
  在 ETW 的 ACL Sent 包里匹配这条 `52 <handle> 0a 01 00 00 03 03`，
  得到该地址的 HCI 连接句柄，并通过 `AddressBindings` 交给按键 helper。
- 按键 helper 在 ETW 入站通知里**只接受这个连接句柄**的 HID 属性（`0x0029`/`0x0046`）8 字节批次。
  另一个遥控器（哪怕同型号同固件）的连接句柄不同，通知被丢弃。26.5 只打开该地址自己的 HID 节点，
  另一只 26.5 的节点不会进入这条流。
- helper 启动 ETW 前先让实时消费者就绪；不要用 `GetGattServicesForUuidAsync` 的随机 UUID
  作为探针：Windows 11 的 GATT 缓存会直接返回空结果而不发 ATT 包，导致无法绑定。
  若 helper 被强杀留下同名会话，下一次启动用相同的按地址/角色命名会话，先 `ControlTrace` 停掉旧会话再启动。

### 权限

BthPort ETW 需要注册表参数 `EtwLogSensitiveData=1`、`MaxEtwBytes>=1024`、`EtwDropLargeEvents=0`，
由用户在管理员 PowerShell 执行设置页显示的复制命令一次（之后 `Performance Log Users` 或管理员可运行，
普通用户运行期不提权）。设置页 `access()` 读这三项，缺失时返回 `needs` + 可复制命令；
helper 的 `list` / `voice` / `keys` 不需要管理员。

Windows 11 验证（本机）：26.2/A0 与 26.5/A3 均通过语音能力回包与按键实测；
26.2 ETW 绑定句柄 512 随连接建立得到，26.5 走 `win32-hid`。Windows 10 未验证——
参考项目记录过部分 Windows 10 的 Event 402 不发 ACL Sent 包，此时 26.2 无法绑定连接句柄。

找设备：`SetupDiGetClassDevs` 按 HID 类枚举，匹配 `VID_18D1` / `PID_9450`。
**不要按路径或名字找**——和 Linux 上踩过的坑一样，名字不是契约。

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
| Windows | WinRT GATT（C++/WinRT helper） | 26.2：BthPort ETW（语音连接句柄过滤）；其余：原始 HID | BthPort ETW 注册表设置（一次性管理员命令）；运行期无需提权 |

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
- 能力回包现在有两道保险：helper 等订阅确认才宣告 ready（见上），
  宿主在帧长仍未知时收到 `audio-start` 会再发一次 `GET_CAPS`
  （`host/core/voice-session.ts` 的 `askCapabilities`）
- 测试要钉住顺序，而不只是钉住"发出了 ready"：`tests/darwin.test.mjs` 第 20 条
  断言 `ready` 不在发现回调里发出，且必须等 `requiredSubscriptions.isSubset(of:)`

### 2. 重复通知会把每一帧翻倍

**症状**：录音刚开始就结束，或者一句话被切成两三段。

**根因**：BLE 栈可能把同一条通知投递两次。重复的 `audio-start` 会重复 `begin()`，
重复的 `audio-stop` 会把一个正常的录音提前 `finish()`。

**避免**：去重**必须按 handle**，不能用全局槽位。音频流的静音帧字节完全相同，
全局去重会把每隔一帧的正常数据当重复丢掉；反过来，控制帧也不能挤掉
恰好同字节的音频帧。这条规则现在只有一份：`host/core/link/frame-dedupe.ts`
（按 handle 分槽，窗口 20ms）。helper 只随帧转发 handle（CBUUID / D-Bus path），
去重由 Node 侧做——规则必须可测，而且不能有两份实现。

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


### 7. 一个「宣告了却没人听」的信号，等于没写

**症状**：没有任何症状。`keys.ts` 从第一天起就调用 `handlers.onPath?.('hid' | 'log')`，
而插件入口从来没传过这个回调——可选链把「没人接」变成了静默。

**根因**：可选回调在契约里是「你可以不管」，在实现里却容易变成「忘了就不管」。
使用者不会报错，实现者也不会发现。

**避免**：
- 写可选的向外通知时，同时把它接进至少一个真正的消费者；接不进去就删掉，
  别留着当「以后可能有用」。
- 一条可选的链路，最迟在补测试时暴露：测试里传一个记录器，
  断言「这个回调在装/不装描述文件两种情况下取不同值」。写不出这条断言，
  就说明它本来就没打算被用。
- 这次的做法：`onPath` → `status.keyPath` → 设置页显示「原生 HID / 蓝牙日志恢复」。
  用户装完描述文件能立刻看到通道变化，这正是它存在的理由。

### 8. 慢的系统命令会偷走蓝牙帧

**症状**：打开设置页的那一瞬间，按遥控器没反应。

**根因**：`execFileSync` 阻塞事件循环。`system_profiler` ≈192ms、`SPManagedClientDataType`
≈206ms，一次设置页打开要付两遍，而且**没有缓存**。这 450ms 内所有按键/语音帧都排在后面。

**避免**：
- 面向子进程的探测一律用异步版本；只有初始化时就固定、之后不再变的东西才配用同步。
- 给它一个 TTL：`profiles list` / `system_profiler` 的结果不会毫秒级变化。
  本插件取描述文件状态 30 秒、设备发现 5 秒。
- 「重新检测」这类按钮要能**绕过缓存**（本插件的 `?fresh=1`），否则用户刚装完
  描述文件却还看到旧结论，会以为插件坏了。
- 验收要看事件循环是否真被让出来：在探测期间挂一个 10ms 定时器，
  冷路径下应看到几十次触发，而不是 0~1 次。

### 9. 单槽位 waiter 会把先来的人钉在超时上

**症状**：两个页面/标签同时请求录音，先点的那个一直显示「录音中」，90 秒后才失败。

**根因**：`LatestCapture.wait()` 只有一个 waiter 字段。第二个请求直接覆盖了第一个的
resolver，**但没清第一个的定时器**——第一个请求的 Promise 再也不会被 settle，
只能等到自己的 90 秒到期。

**避免**：
- 单槽位资源（一个麦克风、一份录音）要显式回答「忙」，不要让第二个请求排队。
  排队等于承诺一件做不到的事，而且承诺的时长往往是最坏情况的超时。
- 覆盖 waiter 前先想清楚：旧 waiter 怎么 settle？想不出来就说明这个设计不成立。
- 测试要并发起来测：两个 `wait()` 同时挂着，断言第二个「1 秒内」得到 `busy`，
  而不是「90 秒后」得到 `timeout`。

> 2026-12-06：转写移到宿主后，页面不再等音频，`LatestCapture` 与这个 waiter 一起删掉了。
> 这一节保留为教训——「单槽位资源要么答忙、要么别排队」对以后的任何等待仍然成立。

### 10. `process.on('exit')` 覆盖不了 SIGKILL，别把它写成能覆盖

**症状**：`kill -9` 宿主后，`log stream` 子进程留在系统里。

**根因**：`process.on('exit')` 只在事件循环正常收尾时执行。实测（node v26.13.1）：

```
normal   rc=0    hook_ran=1
throw    rc=1    hook_ran=1
reject   rc=1    hook_ran=1
term     rc=143  hook_ran=0
int      rc=130  hook_ran=0
sigkill  rc=137  hook_ran=0
```

SIGKILL/SIGTERM 都不跑钩子。这条守卫能覆盖的是**崩溃、未捕获 rejection、正常退出**，
不是强杀。

**避免**：
- 写守卫时把覆盖范围写清楚，别在验收里承诺它做不到的事。
  改成「kill -9 后由子进程因管道关闭自行退出」这类外部行为，并标明它依赖子进程实现。
- 守卫用完要 `removeListener`：每次重连加一个，迟早触发 max-listeners 警告。
  测试直接断言 `process.listenerCount('exit')` 前后相等。
- `log stream` 在沙箱里根本起不来（`log: Cannot run while sandboxed`，退出码 64）。
  要测这类子进程的生命周期，用一个说同样协议的替身脚本，并把「真机 predicate 对不对」
  单独列为手工项。

### 11. 能力帧写失败却报「已连接」：一次静默的全链路失效

**症状**：页面显示麦克风已连接，说话却永远不出字。

**根因**：`transport.write(getCapabilitiesFrame())` 的返回值被丢弃。
写失败 = 遥控器收不到请求 = 能力回包不会来 = `frameSize` 永远是 `null` =
之后每一帧音频在 `onAudio` 里被 `if (this.frameSize === null) return` 丢掉。
而从页面的角度看，一切正常。

**避免**：
- 首帧握手（能力请求/会话建立）的写必须检查返回值；写不进去就是链路失败，
  不要继续宣告「已连接」。
- 「已连接」的判据应该是「链路能承载会话」，不是「对象已创建」。
- 测试用一个 `write: () => false` 的假 transport：断言不 `onLink(true)`、
  会 `close()`、并会在 `RETRY_MS` 后重连。这三条一起测，才钉得住行为。

### 12. 原生进程「活着但永远不 ready」比直接退出更糟

**症状**：遥控器走远时按语音键，20 秒没有任何反应，然后才恢复。

**根因**：Swift helper 的订阅失败分支只 `emitError` 然后 `return`。
进程还活着，`announceIfReady()` 却永远满足不了（`requiredSubscriptions` 不齐），
宿主只能干等 `READY_TIMEOUT_MS = 20_000` 超时。

**避免**：
- 原生辅助进程里的失败分支要分「可重试」和「致命」。可重试的重订阅一次；
  致命的报原因后 `exit`，让宿主立刻重连。
- 不要在 CoreBluetooth 回调里直接 `exit`：`DispatchQueue.main.async { exit(2) }`，
  否则会在栈里把进程撕开。
- 辅助进程上报的每条错误都要有对应的退出或自愈路径；「报告了但什么都不做」
  是最难查的一类。

### 13. 可选回调 + 跨作用域赋值 = 第一次按键才炸

**症状**：插件启动正常，按第一下遥控器按键，整个宿主抛 `ReferenceError`。

**根因**：回调写在模块作用域的函数里，回调和调用方不在同一层：

```js
function watchKeys(...) {            // 模块作用域
  backend.openKeys(address, {
    onPath: (path) => { keyPath = path },   // keyPath 声明在 apply() 里
  })
}
function apply() { let keyPath = null; watchKeys(...) }   // 看不到
```

ESM 是严格模式，赋值未声明变量抛 ReferenceError。而 `onPath?.()` 的可选链
让「没人接」或「接错了」都不报错——直到真的按下那一刻。
`tsc` 也抓不到，因为 `index.js` 不在 `tsconfig` 的 `include` 里。

**避免**：
- 跨函数作用域传值，一律走参数或返回值，不要指望闭包能看见。
- 给未受类型检查的入口文件加一个**冒烟测试**：真的 `apply()` 一次，
  再打一下路由。启动时不炸不等于第一次回调时不炸。
- 验证要覆盖「回调真的被调用」这一层：注入一个会触发回调的假后端，
  断言下游看到的值。只断言「代码里有这行」是自欺。

### 14. 「改成可执行契约」不是换个写法，是换一层

**症状**：修「伪测试」时，删掉了读 `main.swift` 文本的断言，转头又给 `index.js`
写了一条正则断言「调用点带了回调」。依然是读源码文本。

**根因**：把「不要读源码」理解成了「换个更有意义的字符串去匹配」，
而真正要换的是**被测的层**：从「写了什么」换到「做了什么」。

**避免**：
- 判据很简单：**把被测代码改坏，这条断言会红吗？** 会红还不够——还要问
  「改名/换行/重排会让它红吗？」会，就说明它测的是文本。
- 需要注入时，给被注入点一个环境变量式的测试缝（本仓库用
  `G9N9N_HELPER_PATH`、`G9N9N_LOG_COMMAND`、`G9N9N_PLATFORM_MODULE`），
  让它跑真实链路。补测试缝的成本，远低于留一条永远绿的假断言。
- 编译产物本身也是契约：`g9n9n-helper access` 要么返回合法 JSON、
  要么以退出码 2 拒绝未知模式。这比读它的源码强。

### 15. 保护条件写错作用域：一个「忙」把常用路径全堵死

**症状**：遥控器语音键基本不可用——偶尔能出字，更多时候页面上的「录音中」一直不消失。
按键完全正常。

**根因**：我在修「单槽位 waiter 被覆盖」时，把保护条件写成了「只要有 waiter 就返回 busy」：

```ts
if (this.waiter !== null) return Promise.resolve({ kind: 'busy' })
```

但页面按下语音键就会先挂一个等待（最长 90 秒），所以「有 waiter」在日常使用里**几乎总是成立**。
而第一次「按了但没出声」（点按、或固件没推流）时，`onEmpty` 只发布了事件，**没有释放这个 waiter**。
于是那一个请求一直挂到超时，期间每一次按键都被判成 busy。实测：空录音之后第二次按键 **461ms** 返回 busy。

原缺陷（第二个 waiter 覆盖第一个、且不清旧 timer）是真的，但正确的修法不是「拒绝后来者」，
而是「覆盖前清 timer + 每个 waiter 只 settle 一次」。保护条件必须落在**真正的竞争方**上，
不能落在「某一类状态存在」上。

**避免**：
- 写「拒绝第二次调用」的保护前，先问：**正常使用里这个条件会不会恒为真？** 会，就说明保护点选错了。
- 凡是「等待」都要有**全部**出口：成功、失败、空结果、调用方放弃、宿主卸载。漏一个出口，
  那个等待就会变成下一轮的阻塞源。本仓库现在用 `abandon(outcome)` 覆盖空结果这一路。
- 等待窗口要与它描述的事情相称。领录音的等待覆盖的是**一次按键**
  （按下 → 松开 → stop 帧约 1 秒），所以现在是 90 秒；转写本身另有
  `DICTATION_TIMEOUT_MS` 管，两者不要混成一个数。
- 单元测试要配一条**端到端**：这个缺陷在单元层面看不出来——slot 的实现是对的，错的是调用方没调。
### 16. 用「没有音频包」当说话结束：一句话被切成两段

**症状**：说到一半，「录音中」徽章消失，转写只有前半句；说完立刻再按一次，
上一句的尾巴会串到下一句里。点按之后则「一闪而过」，什么都没插入。

**根因**：`VoiceSession` 用 `SILENCE_MS = 300` 判结束——每帧音频重置一个
300ms 计时器，超时即 `finish('silence')`。真机抓帧
（`.dsh/handover/evidence/voice-capture-20261204.log`）显示固件的 `audio-stop`
比末帧音频晚 **1002~1018ms**，所以静音超时**永远先赢**，`audio-stop` 那条路
根本走不到。第二个缺陷独立存在：`audio-stop` 不带 sessionId（两字节 `00 02`），
上一轮迟到的 stop 落在新一轮录音中间时会把新句拦腰切断。按真实节奏重放，
一次按键被切成 `[2.00s, 0.58s, 1.34s]` 三段。第三个：请求窗口只有 10 秒，
静音超时取消后任何超过 10 秒的长句都会在页面侧先超时，录音随后落进槽里被下一次
按键取走。

**避免**：
- **结束只由事件决定**：`audio-stop`、链路结束，或下一次按键把它们分开。
  不要用「多久没数据」推断松手——用户句中停顿思考时这是必然误判。
- 无法关联的事件（stop 不带 sessionId）只能**计数**：每开一段记一笔欠账，
  收到 stop 先还欠账再考虑关当前段。欠账要有上限（120 秒；固件输入窗口约
  60 秒），否则丢一帧会永久吞掉后面每一次真实的 stop。
- 录音**不设时长上限**。固件约 60 秒自行断流时丢的是末尾，用户能发现；
  设上限则会在说到一半时切断。
- 页面领录音的等待要覆盖完整一次按键，且**每个 capture 带按键编号**，
  请求方按编号取。否则补交的录音会被当成刚说的这句，或长句录音永远取不到。
- 判据：一次按键 = 一段完整音频 = 一次转写 = 一次插入。任何一次出现两段即失败。

### 17. Linux 上 PnP id 变成全 0：遥控器「未连接」，语音却正常

**症状**：Linux 设置页显示「未连接」，按键完全没反应；蓝牙里遥控器在线、地址正确，语音照常可用。

**根因**：`discover()` 只认 `HID_ID=0005:000018D1:00009450`。这台机器上一次 HOGP 注册没拿到 PnP id，
节点报 `HID_ID=0005:00000000:00000000`（地址与名字都正确），于是被判成「不是这只遥控器」，列表为空。
语音经 BlueZ 按地址直连、不读 hidraw，所以不受影响；按键经 `deviceAt()` 找节点，找不到就报「未连接」。

**避免**：

- 型号 id 的精确匹配保留为正常路径；**另加一条退化识别**：vendor/product 全为 0 时，
  要求 `HID_UNIQ` 能规范化、且 `HID_NAME` 含 `Chromecast` 才认。
- 不能只按地址认：同机另一台蓝牙输入设备也有合法地址（实测 `XinYi`），只按地址会把别人的按键当成遥控器的。
- udev 规则要覆盖同一种口径：除了 `id/vendor`+`id/product`，再加一条
  `ATTRS{name}=="Chromecast Remote"` 的 `uaccess`，否则 PnP 0 的节点能发现却读不了。
- 测试必须包含真实回归样本（PnP 0 + Chromecast + 合法地址）与反例（PnP 0 + 其他名字）。

### 18. macOS 上蓝牙注册不带 PnP id：设置页「未连接」，整只遥控器都不可用

**症状**：macOS 设置页显示「未连接」；蓝牙里 `Chromecast Remote` 明明在线（BLE、电量 100%）、地址正确。
同一只遥控器接到 Linux 上一切正常。

**根因**：`system_profiler SPBluetoothDataType -json` 的 connected 项只有 `device_address`、
`device_batteryLevelMain`、`device_minorType`、`device_services` 四个字段——**没有 `device_vendorID`、
没有 `device_productID`**。darwin 的发现逻辑要求这两个 PnP id 精确等于 `0x18d1` / `0x9450`，缺字段即判
「不是这只遥控器」，列表为空；于是语音拿不到地址、按键拿不到节点，整只遥控器都不可用。
同一只遥控器的 HID 节点（`ioreg -r -c IOHIDDevice`）反而齐全：`VendorID = 6353`、`ProductID = 37968`、
`DeviceAddress = "47-54-51-78-68-6e"`、`kBTFirmwareRevisionKey = "26.2"`、`ModelNumber = "A0"`。
PnP id 来自蓝牙 SDP 记录，HID id 来自 HID 描述符，不是同一个来源，所以能一边缺失、一边完好。

**避免**：

- 正常路径仍是 PnP id 精确匹配；**只在缺失时**走退化路径：按 `DeviceAddress` 把蓝牙条目与 HID 节点对上，
  再要求 HID 的 vendor/product 等于型号、且 `kBTFirmwareRevisionKey` 在 `KNOWN_FIRMWARES` 里。
- 固件是**实测过才有资格**认：26.2/A0 在 60 秒处自己关段，认错固件会把这条行为当成别的固件。
  新增一个批次 = `KNOWN_FIRMWARES` 加一行 + 一条 fixture，不是放宽条件。
- 不能只按名字认：名字用户能改、别的设备能共用；HID id + 地址才是契约。
- `ioreg` 的 dump 约 1.5 MB，超过 `execFile` 默认 1 MiB 的 `maxBuffer`，必须显式放宽，
  否则读到一半被截断，现象是「一个节点都没有」。
- 只有蓝牙列表里出现「无 PnP 的条目」时才去读 registry，其它情况不付这 0.4 秒。

### 19. 固件 → voice profile 由设备自己决定

**为什么**：各批次的帧间隔、松手延迟、保活需求不一样，写死一套参数就是让另一个批次跑错。

**规则**：

- 每次开语音会话时按地址读一次固件号（macOS 取 `ioreg` 的 `kBTFirmwareRevisionKey`；Linux 侧暂未实现，
  返回 `null` 即回落），用 `profileForFirmware()` 选 profile；读不到就回落 reference —— 与旧行为一致。
- 表在 `host/core/voice-firmware.ts` 的 `MEASURED_PROFILES`：目前 `26.2`（20 ms 帧、松手 14 ms、60 s 上限、需保活）
  与 `26.5`（30 ms 帧、松手 24 ms、未见上限）。数值只能来自实测文档，不能从别的批次推。
- `G9N9N_VOICE_PROFILE` 环境变量优先级最高，用来试一个还没进表的批次。
- `keepAliveMs` 是 profile 字段：26.2 必须每 10 秒补一次 `MIC_EXTEND`，26.5 忽略该命令（发了也无害）。
- 会话启动时日志会打出 `voice profile <id> (firmware <版本>)`，真机上以此确认走的是哪一套。

## 九、哪些只能真机验，哪些自动测试已经覆盖

把边界写清楚，是因为「看起来都测了」比「明说没测」更危险。

> 语音链路换固件、换遥控器时要重测：固定规程、每轮操作口令、当前固件基线值见
> [`voice-firmware-test.md`](./voice-firmware-test.md)（配套脚本在 `docs/voice-test/`，不参与 `npm run verify`）。

**自动测试覆盖**（`npm run verify`，无真机、无蓝牙）：

| 内容 | 测试文件 |
|---|---|
| 行协议分帧、半行拼接、1MB 行上限 | `tests/darwin.test.mjs`、`tests/log-keys.test.mjs` |
| helper 的 ready / ended / error / 重连 / stderr 末行 / 退出守卫 | `tests/helper-process.test.mjs`（用替身进程跑真实协议） |
| `log stream` 的解析、归属窗口、退出守卫、缓冲上限 | `tests/log-keys.test.mjs` |
| 语音只由 stop 帧结束、句中停顿不断句、迟到 stop 不切新句 | `tests/voice-session.test.mjs` |
| 欠账计数与 120 秒清理、链路结束交付、能力帧补发、重复 start 去重 | 同上 |
| 文字按编号交付一次、超时过期、超过上限丢最旧 | `tests/text-bucket.test.mjs` |
| 串行转写、失败分类（缺服务 / 未就绪 / 空 / 超时 / 失败）、清理后不回调 | `tests/transcriber.test.mjs` |
| 领取文字的成功 / 已取走 / 不可达、重复通知只领一次 | `tests/remote-text.test.mjs`、`tests/dictation.test.mjs` |
| 语音路由端到端：定向投递、无页面入桶、焦点补发、三种失败映射 | `tests/transcript-flow.test.mjs` |
| 请求体上限、探测缓存与事件循环不被阻塞 | `tests/probe-cache.test.mjs` |
| 按键通道（hid/log）的契约与解析，以及注入假后端时的端到端接线 | `tests/key-path.test.mjs`、`tests/remote-keys.test.mjs` |
| 双编码报告解码、地址规范化、设备发现解析 | `tests/darwin.test.mjs` |

**只能真机手工验收**：

1. 按住遥控器语音键说话 → 松开 → 文字进入当前输入框。
2. 按方向键 / OK / 返回 → 页面有对应反应。
3. 装描述文件前，设置页「按键通道」显示**原生 HID**；装完之后（长按任意键触发
   日志路径）显示**蓝牙日志恢复**。
4. 遥控器休眠再唤醒后，无需重启 DSH，按键与语音仍可用。
5. 两个标签页同时点录音：第二个应≤1 秒得到「忙」，不是一直转圈。
6. 打开设置页时按遥控器：不应有明显的「卡一下」。
7. 退出 DSH（正常退出）后 `pgrep -x log` 不再新增进程。
8. 一句话中间停顿 ≥1.5 秒 → **仍然是一段**，只插入一次。
9. 说完立刻再按（间隔 <1 秒）→ 两次各自完整，不被切成三段。
10. 连续快速按 3 次 → 三次各自完整，无错位。
11. 长句（>10 秒）→ 整段转写，不丢；松手后徽章再停留约 1 秒才变「识别中」。
12. 点按不说话 → 提示「没有识别到语音」，不卡住，下一次按键正常。

第 3 条是本轮新增的，它同时验证 `onPath` 这条链路真的接通了；
第 8~12 条是语音切断缺陷重写后的验收项，必须真机按，不能用单测代替。
