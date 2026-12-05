# 按键归属矩阵 · Linux / KDE Wayland / Chromium

> 文件名即适用范围：`key-ownership-linux-kde-wayland-chromium.md`。
> 记录日期：2026-12-05。本文只写**在本机实测得到的结论**，不推测其他系统。

**本文结论只对下列环境成立：**

| 维度 | 本机取值 |
| --- | --- |
| 操作系统 | CachyOS Linux（内核 7.3.7-2-cachyos，x86_64） |
| 显示服务 | Wayland（`XDG_SESSION_TYPE=wayland`） |
| 桌面 / 合成器 | KDE Plasma 6.8.3 + KWin 6.8.3 |
| 全局快捷键服务 | `org.kde.kglobalaccel`（KGlobalAccel） |
| 浏览器 | Microsoft Edge 155.0.4283.62（Chromium 系） |
| 蓝牙栈 | BlueZ 5.88 + 内核 HOGP |

## 1 三条通道

遥控器的一颗键会同时出现在三条通道上，三条通道互不知情：

| 通道 | 谁在读 | 本机实测行为 |
| --- | --- | --- |
| `/dev/hidraw1` | 本插件自行解码 | 旁路副本，读它不影响其他进程 |
| `/dev/input/event256` | 内核 → KWin → 应用 | 系统真正消费的通道；`EVIOCGRAB` 可独占（本机实测可拿到） |
| 浏览器 `KeyboardEvent` | 页面 | 只能拦网页默认行为，拦不住 KWin/浏览器已经做出的动作 |

因此一颗键是否「打得干净」取决于**它在这套环境里有没有被别人先认领**。

## 2 判据

一颗键满足下面三条，才算「无冲突、可交给插件」：

1. **系统层无绑定**：KGlobalAccel 没有把它绑成全局快捷键；
2. **浏览器层无内建动作**：Chromium 没有把它的 keysym 映射成后退/回主页/音量/媒体控制，或映射后无对应命令；
3. **不进特权通道**：不是电源/睡眠这类即使无绑定也应交给系统处理的键。

任一条不成立，就归系统，插件不碰。

### 2.1 本机实测方法

```bash
# 1. 遥控器的 hidraw 身份
cat /sys/class/hidraw/hidraw1/device/uevent

# 2. 它声明的所有键码（12 组 64 位，MSB 在前，前导零组省略）
cat /sys/class/input/event256/device/capabilities/key

# 3. 逐键问 KDE：这个键有没有被谁认领（Qt key = 0x01000000 | 低 24 位）
python3 - <<'PY'
import dbus
from dbus.mainloop.glib import DBusGMainLoop
DBusGMainLoop(set_as_default=True)
bus = dbus.SessionBus()
acc = dbus.Interface(bus.get_object('org.kde.kglobalaccel','/kglobalaccel'),'org.kde.KGlobalAccel')
for label, k in [('KEY_COFFEE 152', 0x010000ba), ('KEY_HOMEPAGE 172', 0x01000090)]:
    print(label, [(str(i[0]), str(i[1])) for i in acc.getGlobalShortcutsByKey(k)] or 'NO BINDING')
PY
```

浏览器层直接读 Chromium 源码：`ui/events/keycodes/keyboard_code_conversion_x.cc`（XF86 keysym → VKEY）与
`chrome/browser/ui/accelerator_table.cc`（VKEY → 浏览器命令，Linux 走 `kLinuxAndChromeOSAcceleratorMap`）。

## 3 实测结果

设备：Chromecast Remote `70:4F:08:22:05:30` · VID/PID `18D1:9450` · HID `0x0110` · 固件 `26.5` · 型号 `A3` · 硬件 `CR PVT/MP`

### 3.1 无冲突，可交给插件（5 颗）

| # | 键 | hidraw 索引 | Consumer usage | Linux keycode | Chromium 映射 | KDE 绑定 |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | OK | 7 | `0x0041` | 353 `KEY_SELECT` | 无 `XF86XK_Select` 分支 | 无 |
| 11 | YouTube | 14 | `0x0077` | 588 `KEY_CAMERA_ACCESS_DISABLE` | 无 `XF86XK_CameraAccessDisable` 分支 | 无 |
| 12 | NETFLIX | 15 | `0x0078` | 589 `KEY_CAMERA_ACCESS_TOGGLE` | 无 `XF86XK_CameraAccessToggle` 分支 | 无 |
| 13 | 输入源 | 17 | `0x0089` | 377 `KEY_TV` | 无 `XF86XK_MediaSelectTV` 分支 | 无 |
| 15 | 语音 | 不走 HID | —（ATVV `ab5e0003`） | — | 不进入输入子系统 | 无 |

### 3.2 归系统/浏览器，插件不碰（10 颗）

| # | 键 | hidraw 索引 | keycode | 认领方 | 实测证据 |
| --- | --- | --- | --- | --- | --- |
| 1 | 上 | 3 | 103 `KEY_UP` | 浏览器 | 页面收到 `ArrowUp`，无 KDE 绑定 |
| 2 | 下 | 4 | 108 `KEY_DOWN` | 浏览器 | 页面收到 `ArrowDown`，无 KDE 绑定 |
| 3 | 左 | 5 | 105 `KEY_LEFT` | 浏览器 | 页面收到 `ArrowLeft`，无 KDE 绑定 |
| 4 | 右 | 6 | 106 `KEY_RIGHT` | 浏览器 | 页面收到 `ArrowRight`，无 KDE 绑定 |
| 6 | 返回 | 11 | 158 `KEY_BACK` | 浏览器后退 | `VKEY_BROWSER_BACK → IDC_BACK` |
| 7 | 主页 | 10 | 172 `KEY_HOMEPAGE` | 浏览器回主页 | `VKEY_BROWSER_HOME → IDC_HOME` |
| 8 | 静音 | 8 | 113 `KEY_MUTE` | KDE 静音 | `getGlobalShortcutsByKey(0x01000071)` → `kmix/mute` |
| 9 | 音量+ | 12 | 115 `KEY_VOLUMEUP` | KDE 提高音量 | `0x01000072` → `kmix/increase_volume` |
| 10 | 音量− | 13 | 114 `KEY_VOLUMEDOWN` | KDE 降低音量 | `0x01000070` → `kmix/decrease_volume` |
| 14 | 电源 | 1 | 152 `KEY_COFFEE` | KDE 锁定会话 | `0x010000ba`（Key_ScreenSaver）→ `ksmserver/Lock Session` |

### 3.3 其他实测事实

- `0x00cd`（Play/Pause）与 `0x0079` 是描述符里的占位项，本机固件未发出过对应报文，故不入表。
- 内核把 `0x0077`/`0x0078` 解成 `KEY_CAMERA_ACCESS_DISABLE`/`KEY_CAMERA_ACCESS_TOGGLE`，把 `0x0089` 解成 `KEY_TV`（见 `drivers/hid/hid-input.c` 的 consumer 分支），这三个 keycode 在本机都没有 KDE 绑定。
- `EVIOCGRAB` 在本机可用：第二次 grab 同一个节点返回 `Device or resource busy`；`/dev/input/event256` 对当前用户带 ACL（`user:yanhongbin:rw-`），不需要加组。
- `keyd` 未接管这只遥控器：journal 为 `DEVICE: ignoring 18d1:9450 (Chromecast Remote)`，`/etc/keyd/remote.conf` 的 `[ids]` 只有 `1915:1025`。

## 4 落地约束

- 归属必须是**数据**，不是散在各个 switch 里的判断；同一颗键换环境结论会变，硬编码一定错。
- 被系统/浏览器认领的键，插件必须**完全不处理**，包括不重复发等效键。
- 只有系统完全不识别的键，才允许插件按该键在本环境的原生动作用**等效模拟**补上；此时它属于「插件处理」，不进可绑定列表。
- 设备档案（型号/固件/硬件修订）与**环境档案**（OS/桌面/浏览器）是两份数据，判定要两者交叉。
