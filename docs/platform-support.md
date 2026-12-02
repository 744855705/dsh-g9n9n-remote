# 平台支持与移植指引

插件目前只在 **Linux** 上完成并实测。macOS 与 Windows 的入口已经留好，但实现在
这两个平台上是空的。这份文档说明移植时要补什么、接口是什么、以及每个平台的坑。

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
├── darwin/              待实现（新建目录即可）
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

### 语音

用 `CoreBluetooth` 连 ATVV 服务。参考实现（zfdang/remote-buddy）是 Swift，
协议逻辑已在 `host/devices/` 里，只需要写传输层。

### 按键

用 `IOHIDManager` 注册 `IOHIDDeviceInputReportCallback` 拿原始报告。

**这里有个已知的大坑**：这颗遥控器属于短报文批次，
`02 42 00` 这种 3 字节报告会被 macOS 的 `BTLEServer` 按描述符长度校验丢弃，
**公开的 IOHID 面拿不到单键事件**（只有同时按两个键凑够长度才进得来）。

参考实现的做法是：安装一个限定 `com.apple.bluetooth` 子系统的 `.mobileconfig`
描述文件，然后读系统统一日志里的原始报文。这条路径可行但有代价——
需要用户手动安装描述文件并在系统设置里确认。

所以 macOS 的 `access()` 应当返回类似：

```js
{
  state: 'needs',
  detail: '需要安装蓝牙日志描述文件才能读取按键',
  steps: [{ label: '在「系统设置 → 通用 → 设备管理」中安装后回来重新检测' }]
}
```

注意 `steps` 里**不要给 shell 命令**，那是图形界面操作。

如果找到更好的路径（比如新版 macOS 的 IOHID 行为有变），优先用更简单的那个。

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
