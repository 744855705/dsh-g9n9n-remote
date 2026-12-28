<!-- 兼容表：插件版本 ⇄ DSH 版本 ⇄ 构建提交 -->

| 插件版本 | 构建基准 DSH | 说明 |
| --- | --- | --- |
| `0.4.0-rc.1.0.1` | `0.4.0-rc.1` | DSH 0.4.0-rc.1 适配；官方语音 UI 的 13 个 vendored 文件中仅 locales.ts 变化（俄语措辞），其余 12 个逐字节相同；升级指南 v0.4.0-alpha.1 / alpha.2 / alpha.3 共 28 项均不涉及本插件（`ctx.on` 的 prepend 布尔简写、timer 注入、agentCarrier、workspace 三改、sessionSearch、forge、ptc executionMode、llm/types 声明等接口均未使用；`remote:speech` 已在 alpha.1 迁移完成） |
| `0.4.0-alpha.1.0.1` | `0.4.0-alpha.1` | DSH 0.4.0-alpha.1 适配；官方语音 UI 的 13 个 vendored 文件与 rc.4 逐字节相同（仅未 vendor 的 mount.ts 注入键改为 `remote:speech`）；升级指南 v0.3.0-rc.4 的 13 项与 v0.4.0-alpha.1 新增 4 项中仅 cordis-associate-colon 涉及本插件：`ctx.get('remote.speech')` 迁移为 `remote:speech`（旧点号当前仍由兼容层规范化） |
| `0.3.0-rc.4.0.1` | `0.3.0-rc.4` | DSH 0.3.0-rc.4 适配；官方语音 UI 0.3.0-rc.4 文件与 rc.3 逐字节相同（仅 tsconfig 与预览 SVG 文档变化）；升级指南新增 exec-host-allowed-hosts、exec-host-policy-rename、exec-host-workspaces、session-history-events、workflow-ralph-removal 五项，不涉及本插件 |
| `0.3.0-rc.3.0.1` | `0.3.0-rc.3` | DSH 0.3.0-rc.3 适配；官方语音 UI 0.3.0-rc.3 文件与 rc.2 逐字节相同；升级指南新增 chat-tools、computer-use-skill、cua-default-enabled 三项，不涉及本插件 |
| `0.3.0-rc.2.0.1` | `0.3.0-rc.2` | DSH 0.3.0-rc.2 适配；官方语音 UI 0.3.0-rc.2 文件与 rc.1 逐字节相同；升级指南仅 Computer use 内置化（停用 cua bundle），不涉及本插件 |
| `0.3.0-rc.1.0.1` | `0.3.0-rc.1` | DSH 0.3.0-rc.1 适配；官方语音 UI 0.3.0-rc.1 文件与 alpha.1 逐字节相同；升级指南仅移除 rewind，不涉及本插件 |
| `0.3.0-alpha.1.0.1` | `0.3.0-alpha.1` | DSH 0.3.0-alpha.1 适配；官方语音 UI 0.3.0-alpha.1 文件未变；合入 26.2 固件辨识 |
| `0.2.3-alpha.4.0.1` | `0.2.3-alpha.4` | 兼容性排查通过；重新 vendor alpha.4 官方语音 UI（仅内部 hook 重构） |
| `0.2.3-alpha.3.0.2` | `0.2.3-alpha.3` | 遥控器语音与 14 颗按键；平台层契约化重构 |
| `0.2.3-alpha.3.0.1` | `0.2.3-alpha.3` | 全量吸收 dsh-voice-anywhere，未含遥控器代码 |

> 版本号规则：`<DSH 版本>.<插件修订>`。DSH 版本变了，修订号归零回 `.0.1`。
> 插件**不拦截**版本不匹配：DSH 升级后通常仍可用，设置页会显示当前 DSH 与构建基准是否一致。

# dsh-g9n9n-remote

把 Google Chromecast 的 **G9N9N 蓝牙遥控器**当作 DSH 的输入设备：
遥控器自己的麦克风做语音输入，14 颗按键做编辑与导航。

> 🎯 **核心目标**：按遥控器语音键 → 走遥控器麦克风；按系统麦克风键 → 走系统麦克风。
> 两条路径互不干扰，识别出的文字都落进同一个输入框。
 设置页可以把遥控器麦克风关掉：那时语音键就是插件快捷键，按一下开始系统录音、再按一下结束。
 这个开关属于 profile，与操作系统无关，Linux / macOS 同一个实现。

**平台状态：Linux 全部功能完成并实测；macOS 语音与设备发现完成并实测，按键受系统限制；Windows 语音、设备发现与按键已实现，并在 26.2/A0 与 26.5/A3 真机验证。**
见 [扩展新平台](#扩展新平台) 与 [docs/platform-support.md](docs/platform-support.md)。

## 功能

| 能力 | 说明 |
| --- | --- |
| 遥控器麦克风听写 | 语音键按住说话，ATVV 传输，ADPCM 解码，WAV 转写后插入光标处 |
| 遥控器麦克风开关 | 关闭后遥控器不录音；语音键等同插件快捷键，按一下开始系统录音、再按一下结束 |
| 14 颗按键映射 | 上下左右移动光标、OK 提交、返回删除，音量滚动 |
| 弹窗导航 | 问答弹窗里上下换行、左右切按钮，OK 点击高亮项 |
| 长按连发 | 除麦克风键外的所有按键按住不放即连续执行 |
| 多遥控器选择 | 同型号多只时按蓝牙地址区分，设置页下拉切换；macOS 通过 IOHID 身份映射精确绑定选中外设，同型号两只可分别给插件与输入法使用 |

## 安装

开发机上推荐**本地目录 + 软链**：装进去的是指向本仓库的软链，之后每次 `npm run build`
都直接生效，刷新页面即可，不必重装。

```bash
npm install && npm run build                      # 先产出 client.js 与 dist/
dsh plugin install /绝对路径/dsh-g9n9n-remote    # 装成软链，不复制文件
```

也可以在 DSH 的「插件 → 添加插件」里填同一个绝对路径。

发布版则用：

```bash
dsh plugin install github:744855705/dsh-g9n9n-remote#master
```

装好后刷新页面。首次使用前需要两件事：

### 1. 配对遥控器

在系统蓝牙设置里配对并连接 G9N9N。遥控器名称为 `Chromecast Remote`。

### 2. 授予按键读取权限

（以下为 Linux 的按键权限步骤；Windows 的一次性命令见下方；macOS 的按键尚不可用，见文末「已知限制」。）

按键走 `/dev/hidraw*` 原始报告，需要一条 udev 规则。进「设置 → G9N9N 遥控器」，
「权限」一栏会显示当前状态与**可直接复制的命令**：

```bash
sudo tee /etc/udev/rules.d/99-g9n9n-remote.rules >/dev/null <<'RULE'
SUBSYSTEM=="hidraw", ATTRS{id/vendor}=="18d1", ATTRS{id/product}=="9450", TAG+="uaccess"
RULE
sudo udevadm control --reload-rules
sudo udevadm trigger --subsystem-match=hidraw
```

这条规则只匹配这颗遥控器的厂商与产品 ID，用 `uaccess` 把设备授予当前登录会话，
**不需要 root 常驻、不需要 `input` 组、不需要重新插拔**。

> 为什么不用系统键盘通道？这颗遥控器的固件声明的描述符与它实际发送的报文不匹配，
> 内核解析出的设备**一个键码都没有**。必须直接读原始报告，这也是三个平台做法一致的原因。

**Windows 11 需要两条路径：** 语音走 WinRT GATT（ATVV）；26.5 等普通批次的按键走原始 HID 报告；
26.2/A0 的 8 字节索引批次被 Windows HID 丢掉，必须从 BthPort ETW（Event 402）读取。
设置页「权限」一栏在缺少 ETW 配置时会显示一条**可复制的 PowerShell 命令**，在管理员 PowerShell
运行一次即可（写入 `EtwLogSensitiveData=1`、`MaxEtwBytes=1024`、`EtwDropLargeEvents=0` 并重启蓝牙适配器；
若提示需要重启系统，就重启 Windows）。命令执行后回到设置页点「重新检测」。运行期不需要管理员提权。
在 Windows 上 `npm run build` 需要安装 Visual Studio Build Tools（Desktop development with C++），
它会自动把 C++/WinRT 辅助进程编译到 `build/win32/g9n9n-helper.exe`。

## 按键映射

### 固定行为

| 按键 | 行为 |
| --- | --- |
| 上 / 下 | 移动光标一行；有问答弹窗时切换选项行 |
| 左 / 右 | 移动光标一个字符；弹窗按钮行内切换按钮 |
| OK | 提交输入框；弹窗内点击高亮项 |
| 返回 | 删除光标前一个字符（支持删换行） |
| 音量 + / − | 有弹窗时由 DSH 处理（折叠 / 取消）；否则滚动页面 |

**长按连发**：除麦克风键外的所有按键按住超过 500ms 后每 80ms 重复一次；
可配置键的绑定与默认动作也连发。麦克风键走 ATVV，不在 HID 按键表里，不参与连发。

### 自由绑定

以下 6 颗键可以在设置页任意绑定成快捷键：

**Home · 静音 · YouTube · Netflix · 输入源 · 电源**

其中两颗带默认值：**YouTube** 未自定义时删除光标前一个字符，**Netflix** 未自定义时 `Shift+Enter`（换行）。
录制了别的组合就执行那个组合；在设置页删掉录制内容，就回到默认——不是变成空键。

绑定方式是录制一个键盘组合，遥控器按下时派发同一组合。

每颗 HID 按键（14 颗）还能设为「插件不接管」：插件完全不处理——固定动作、绑定和默认值都不执行，
按键只交给系统（系统收到什么取决于内核怎么解析这台遥控器）。语音键不在此列，用上面的麦克风开关。

设置页的遥控器图上还能选中 **ring**（方向环）：它是图示上的区域，用来说明「方向环本身不是按键，
它的四个方向各自绑定」。它不是 HID 键，不参与绑定或「交给系统」。

### 弹窗导航

有问答弹窗时，上下键在**选项 → 自定义输入框 → 页码按钮 → 跳过/提交按钮**之间移动高亮
（蓝色描边），两端循环。左右键在横排按钮内切换。OK 点击当前高亮项。

这不是插件另起的一套规则：OK 在选项上就是 `.click()`，DSH 自己的单选前进、多选切换、
空答案拒绝等逻辑原样生效。

## 配置

配置文件随 profile 走：

```
~/.dsh/profiles/<profile>/g9n9n-remote/config.json
```

Web 版本即 `~/.dsh/profiles/web/g9n9n-remote/config.json`。

| 字段 | 作用 |
| --- | --- |
| `allow` | 额外允许出现浮动麦克风的 CSS 选择器列表 |
| `disable` | 明确禁用的位置 |
| `triggers` | 自定义触发键 |
| `submit` | 提交触发键 |
| `settingsPage` | 是否显示设置页 |
| `remote` | 选定的遥控器蓝牙地址；只有一只时自动写入 |
| `micMode` | `remote`（默认：遥控器麦克风，按住说话）或 `system`（遥控器麦克风关闭，语音键切换系统录音） |

文件缺失或不可解析时按空处理：只有内置位置生效，不会报错。
## 开发

```bash
npm install          # 只装 devDependencies（typescript）
npm run vendor       # 从本机官方包复制 UI 源码到 src/vendor（显式、可审、带哈希）
npm run build        # 产出 client.js 与 dist/（不读官方包，只编译本仓库源码）
npm run build:host   # 只重新编译 dist/（改了 host/ 或 shared/ 的 .ts 时）
npm run typecheck    # tsc --noEmit
npm test             # 逐个跑 tests/*.test.mjs
npm run check-vendor # 校验 vendored 代码与本机官方包是否一致
npm run check-build  # 校验 client.js 与 dist/ 都与源码一致（防止改了没重建）
npm run verify       # 以上串起来，CI 跑的就是它
```

改了 `src/` 或 `host/` 之后**必须** `npm run build` 再刷新页面，
`check-build` 会在 `verify` 里拦住忘记重建的情况。

改 `host/` 或 `index.js` 属于宿主侧代码，**需要重启 DSH 进程**才生效，刷新页面不够。

### 为什么会有 `dist/`

Node 拒绝为 `node_modules` 下的文件剥离 TypeScript 类型
（`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`，见 Node 文档 “Type stripping in dependencies”），
而插件总是装在某个 `node_modules` 里：从 GitHub 装是真实目录，从本地目录装是指向
本仓库的软链——**两条路都落在 `node_modules` 之下**，连 `--preserve-symlinks` 也救不了。

所以宿主运行时读的是 `tsc` 编译出的 `dist/`。`host/`、`shared/` 仍是源码与类型检查的对象，
`dist/` 是构建产物，由 `check-build` 重新编译一份逐字节比对。

> `host/config.mjs` 本来就是 JavaScript，不经过编译，`index.js` 直接原位导入。
> 页面侧不受影响：`client.js` 一直是构建产物。

## 项目结构

两半，各跑在一个进程里，只通过 HTTP 与一条 SSE 通信：

```
index.js              宿主入口：注册路由、拉起两条链路
client.js             浏览器入口（构建产物，勿手改）

host/                 宿主侧（Node）
├── core/             会话状态机（voice-session）、转写队列（transcriber）与按键折边（key-source）
├── devices/          协议与解码：atvv / adpcm / wav / frame-classifier / g9n9n
├── platform/         ★ 平台扩展点
│   ├── backend.ts      契约：Backend / AccessState / KeyTransport
│   ├── index.ts        按目录名发现平台，不含任何平台名字
│   ├── linux/          Linux 实现
│   └── win32/          Windows 实现（C++/WinRT helper + TS 平台层）
├── config.mjs        profile 工作目录与配置读写
├── events.ts         SSE 事件中心（广播 + 定向投递）
└── text-bucket.ts    页面还没取走的文字（按编号，取走即删）

shared/protocol.ts    两边共用的唯一契约：HostEvent 及其解析

src/                  浏览器侧（React）
├── core/             组合根与基础设施（client / config / locales / scope …）
├── remote/           遥控器领域（听写、按键、绑定、连发、弹窗导航）
├── input/            输入目标与插入（targets / insertion / selectors …）
├── dsh/              DSH 适配（官方组件注入面、语音服务、快捷键）
├── surface/          几何计算（placement）
├── floating/         浮动麦克风控件
├── settings/         设置页
├── trigger/          触发器表达式与引擎
├── components/       提示条与错误边界
└── vendor/           官方 UI 的逐字复制件与来源清单，只读
```

### 三条设计约束

重构时刻意维持的性质，改动时请一并维持：

1. **平台契约由编译器强制。** `Backend` 在 `host/platform/backend.ts` 定义一次，
   每个平台实现标注返回类型。签名漂移会编译失败，而不是在某个调用点才崩。

2. **资源必须有主。** 拿到的每样东西（监听器、定时器、DOM 节点）都要能被收回，
   重复收回不出错。徽标、卡片游标都按这条做——它们都曾因「显示过就再也关不掉」出过问题。

3. **链路状态要能上报。** 传输层必须告诉上层「我结束了」。遥控器休眠会关闭设备节点，
   这是常态不是错误；听不到这一点的代码会一直坐在死句柄上。

## 扩展新平台

平台层按**目录名自动发现**：`loadBackend()` 会去找 `host/platform/<platform>/index.ts`，
导出 `create()` 即可。**不需要改动任何已有文件**——这是开闭原则在这里的落点。

```
host/platform/
├── backend.ts     契约，所有平台共用
├── index.ts       发现逻辑，无平台名字
├── linux/         ✅ 已完成
├── darwin/        🟢 语音 + 发现已完成；按键受 macOS 限制
└── win32/         ✅ 语音 / 发现 / 按键（26.2 走 BthPort ETW，其余走原始 HID）
```

实现一个平台就是新建一个目录，提供四样东西：

| 成员 | 职责 |
| --- | --- |
| `openVoice(address, { onFrame })` | ATVV 语音传输，音频帧与控制帧都要转发 |
| `openKeys(address, { onReport })` | HID 原始报告，必须带 `ended` 信号 |
| `access(address?)` | 权限探测，返回 `AccessState` |
| `list()` / `choose()` | 设备发现与选择 |

**详细的移植指引见 [docs/platform-support.md](docs/platform-support.md)**，
里面有每个平台的坑：macOS 的 IOHID 拿不到这台遥控器的按键、语音要走 `retrieveConnectedPeripherals`、Windows 26.2 的 HID 报告被系统丢掉而要走 BthPort ETW、
以及完成后的自检清单。

分支约定：各平台在自己的分支上开发（`platform/linux`、`platform/win32`、`platform/darwin`），
最终合回 `master`。
## 官方代码的复用

浮动麦克风界面来自官方语音插件，但**构建时不读官方包**：`npm run vendor` 把用到的
13 个文件复制到 `src/vendor/voice-input/`，并把上游版本与每文件 sha256 写进 `src/vendor/voice-input/PROVENANCE.json`。
构建只编译本仓库源码，任何机器可复现。

判断「要不要更新」用**代码哈希**，不用版本号（DSH 一周一版，版本变了不代表这些文件变了）：

| 状态 | 判据 | 表现 |
|---|---|---|
| match | 本机官方包哈希 == 构建时哈希 | 正常运行 |
| mismatch | 两者不同 | 照常可用，麦克风旁出现小圆点，设置页黄色提示条 |
| unknown | 宿主读不到官方包 | 照常可用，设置页灰色提示 |
| broken | 官方组件与当前副本不兼容 | 浮动控件停用，设置页红色提示 |

遇到 mismatch：

```bash
npm run vendor   # 复制新代码，打印逐文件 diff
npm run verify   # 含 check-vendor，不一致会红
npm run build    # 重新产出 client.js
```

## 已知限制

- **Linux 全部可用；macOS 语音可用、按键不可用；Windows 语音、发现、按键在 26.2 / 26.5 上可用（需一次性 ETW 配置；Windows 10 未验证）。**
  macOS 的限制是系统性的（IOHID 必然过描述符解析，这台遥控器的 consumer 设备不产生投递），
  实测细节与剩余方案见 [docs/platform-support.md](docs/platform-support.md) 第三节。
- **Windows 26.2 按键依赖 BthPort ETW：** 需要管理员一次性设置，之后普通用户（本机为 `Performance Log Users`）即可读取；
  普通批次（26.5）不依赖该路径。不同固件的分流与遥控器归属都在 helper 内完成：按选中的蓝牙地址读取固件，
  26.2 用语音 GATT 连接握手得到的 HCI 句柄过滤 ETW，其余批次只打开该地址的 HID 节点。
- **长录音按批次**：录音期间宿主每 10 秒发一次 ATVV `MIC_EXTEND`。0x0110 / FW 26.2（A0）实测可连续录 190.96 秒、不在 60 秒断流；26.5 与 0x011B 批次忽略保活，仍按约 60 秒断流。断流即结束并提示，已收到的内容照常转写。
- **不自动提交**：文字只插入输入框，提交始终由你决定。
- **语音键**（`0x00cd`）不进 usage 表：按下它时固件会顺带把之前按住的键标记为松开。

## 许可证

本项目以 **Apache License 2.0** 授权，全文见 [LICENSE](LICENSE)。
