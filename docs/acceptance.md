# 本地原生验收

## 全套风格预设、液态玻璃、虚拟化与全量组件验收（2026-12-30，Blood 0.0.26）

在 macOS arm64、Blood 0.0.26（`.blood/toolchains/0.0.26/`）上，基于当前主分支提交 `b95c209` 完成全量回归与原生视觉验收。本阶段在 `a0a0a76` 基线之上依次落地：真浮层与键盘漫游（`roving.blood`、`overlay_backdrop`/`overlay_floating`、四向抽屉、右键菜单、级联子菜单、多栏分栏、Dock 工作区）、富输入与数据虚拟化（`form_textarea`、`form_number_input`、`form_multi_combobox`、`form_date_range`/`form_time_picker`、`form_color_picker`、`data_table_pro`、原生 `v.list` 驱动的 `virtual_list`/`virtual_table`/`virtual_tree`、`sortable_list`、`chart_view`）、全套主题化基础原语、独立强类型工作流组件（`diff_viewer`、`rich_notes`、`workspace_bar`、`dialogue_stream`、`log_stream`、`terminal_console`）、复合行同心圆角与 RTL 对齐统一（`ad11d2f`），以及四套统一 `StylePreset`（`Standard`、`LiquidGlass`、`Editorial`、`Elevated`）与产品级 Apple 液态玻璃原语体系（`b95c209`）。全程仅使用官方 Blood 0.0.26 标准 UI API，无新增外部依赖，组件包 `caps: []`，绘制保持无状态。

### 场景覆盖

| 类别 | 场景族 | 设计数 |
|---|---:|---:|
| 导航与布局（Navigation） | 7 | 23 |
| 表单与控件（Forms） | 7 | 29 |
| 数据与内容（Data） | 7 | 23 |
| 反馈与打断（Feedback） | 7 | 27 |
| 专业工作流（Workflows） | 6 | 18 |
| 合计 | 34 | 120 |

### 实测结果

| 项目 | 结果 |
|---|---|
| `python3 scripts/catalog.py --check` | 通过（34 类场景、120 种设计，目录与 Studio 注册表零漂移） |
| `python3 scripts/contrast.py` | 4 套调色板 × 32 组 = **128 组** WCAG 对比度全部通过：浅色标准最低 **4.70∶1**（`success`/`accent_soft`）、深色标准最低 **5.46∶1**（`muted`/`accent_soft`）、高对比浅色 AAA 最低 **7.52∶1**（`success`/`accent_soft`）、高对比深色 AAA 最低 **7.67∶1**（`danger`/`accent_soft`） |
| `blood lint packages/kit gallery` | 通过（**0 条**提示 / 0 lint findings） |
| `blood test bloodlineui` | **80 / 80** 通过（0 失败、0 跳过、0 拒绝） |
| `blood test studio` | **14 / 14** 通过（0 失败、0 跳过、0 拒绝）；无头单元测试合计 **94 / 94** 通过 |
| `./start.sh --build-only` | 通过（`build/bloodlineui-studio` 2,780,495 字节） |
| `python3 scripts/interactions.py` | **87 / 87** 原生交互探针全部通过（`artifacts/interactions/report.json`，覆盖全部新场景族、双语切换、高对比/密度/RTL/减动效、四套 `StylePreset` 切换、AAA 强制降级实体面与窄窗设置浮层） |
| `python3 scripts/verify.py` | **276 / 276** 张有效无头 Metal PNG 截图（`artifacts/verification/report.json`：1200×800 浅色目录与 120 种设计共 121 张、1200×800 深色目录与 120 种设计共 121 张、640×800 场景族代表窄窗 34 张） |
| 风格预设与复合行视觉核验 | 另行核验全部 4 套 `StylePreset`（`Standard`、`LiquidGlass`、`Editorial`、`Elevated`）渲染截图，以及重构后的 `sidebar_group` 在中文（`zh`）、RTL 与深色外观下的统一行轮廓与同心圆角视觉效果 |

### 验证边界与平台约束

- **已验证环境**：macOS arm64 无头 Metal 离屏渲染与 `ui.Scene` 原生事件注入。
- **尚未验证范围**：前台物理键鼠输入、系统实时输入法（IME）候选窗口、VoiceOver 读屏、代码签名分发与安装包、Linux / Windows 宿主平台一致性；以及本轮文档提交之后的独立外部 Git 消费构建（需在提交进入 Git 历史后按新 `HEAD` 复验）。
- **Blood 0.0.26 上游限制**：
  - 原生浮层仅提供 2 层 z-order（常规内容层与 `overlay: true` 浮层），不支持任意多层嵌套 z-index 堆叠；
  - `draw` 阶段不提供组件绝对坐标 `rect_of` 查询（锚定菜单/浮层定位由调用方布局或状态参数驱动）；
  - 实时背景模糊 `frost` 为 macOS 专属特性且受 `MAX_FROSTED = 8` 每帧硬件槽位上限约束（因此本库仅在真浮层启用 `frost`，常规玻璃面使用无预算限制的 `QUAD_GLASS`）；
  - 原生 `v.scroll` 与 `v.list` 当前仅支持纵向滚动。

---

## 桌面组件扩展与矢量原语验收（2026-12-29，Blood 0.0.26）

在 macOS arm64、Blood 0.0.26（`.blood/toolchains/0.0.26/`）上，于 `a0a0a76` 基线之上扩展统一控件尺寸阶梯（`ControlSize`）、语义软底色令牌、23 种画布绘制矢量图标、桌面原语、5 个新场景族（18 种新设计）以及 Studio `Cmd+K` 快速跳转面板。全程使用官方 Blood 0.0.26 标准 UI API，无新增外部依赖，组件绘制保持无状态。

### 场景覆盖

| 类别 | 场景族 | 设计数 |
|---|---:|---:|
| 导航与布局 | 6 | 19 |
| 表单与控件 | 6 | 24 |
| 数据与内容 | 6 | 19 |
| 反馈与打断 | 6 | 23 |
| 专业工作流 | 6 | 18 |
| 合计 | 30 | 103 |

### 实测结果

| 项目 | 结果 |
|---|---|
| `python3 scripts/catalog.py --check` | 通过（30 类场景、103 种设计） |
| `blood check` / `blood lint` | 通过 / 0 条提示 |
| `blood test` | 39/39 通过（0 失败、0 跳过、0 拒绝；含无头 `ui.Scene` 交互与 380 点窄窗检查） |
| `./start.sh --build-only` | 通过（核验 11 个依赖；Studio 可执行文件 2,168,911 字节） |
| `python3 scripts/contrast.py` | 64 组全部通过（浅色 32 组最低 4.70∶1 `success`/`accent_soft`，深色 32 组最低 5.46∶1 `muted`/`accent_soft`） |
| `python3 scripts/interactions.py` | 59/59 通过（原有 34 项 + 新增 25 项，覆盖全部 18 种新设计与 Studio `Cmd+K` 快速跳转） |
| `python3 scripts/verify.py` | 238/238 张有效 PNG（亮/暗 1200×800 目录页与全部 103 种设计 + 30 张 640×800 窄窗代表图） |

人工复查亮色、暗色及 640×800 窄窗截图（覆盖目录页、全部 18 种新设计、模态框、步进器及数据控件）。复查中定位并修复了两处排版问题：`popover_panel` 密度切换条改用 `toggle_group(..., .Sm)` 消除卡片右侧溢出，`WorkspaceBar` 宽窗文件列加宽至 268 点消除文件名后缀断词折行；修复后全量重跑构建、测试、交互探针与截图并复验通过。

### 验证边界

本轮交互与无头测试均通过原生 `ui.Scene` 驱动。尚未在本轮提交前重跑独立外部包消费构建（需在提交进入本地 Git 历史后按 `HEAD` 引用核验），亦未验收前台物理键鼠、系统输入法候选窗口、VoiceOver、签名分发或 Windows/Linux 平台。

## Blood 0.0.26 升级复验（2026-12-29）

在 macOS 27.3 arm64 上从 `fcb45e7` 和 0.0.25 重建基线。按[官方发行说明](https://github.com/anomalyco/blood/releases/tag/v0.0.26)核对 `UPGRADE.md`、`api-diff.txt` 和 macOS arm64 压缩包，压缩包 SHA-256 为 `d057a989731a975d68da322a5cee546b72dff5a0553ae9a7df0bf3cdbe2bf028`。保留旧工具链，新版在 `.blood/toolchains/0.0.26/`。

### 接口与语义

- `pkg update --offline` 使用已核实的官方标签。对 `packages` 和 `gallery` 预览 rewrite，15 条 `.end()` 提示均为 `ui.View` 关闭布局组。工作区预览后仅应用工具链版本变更，再按实际引用补依赖并执行 `pkg lock --offline`。11 个依赖全部固定到 `5e39bf1df33b6f948a10ad29dc8060682bf0233d`，9 个内容哈希改变。新增直接声明的 `ui.tokens`、`motion` 原本已在依赖图中。
- 组件库 `caps: []`，Studio 仅声明 `.Env` 和 `.Stdio`。保留原生 UI 的 FFI 及重排回调许可。高级搜索向同一视图注册输入回调后还会调用详情绘制函数，0.0.26 要求此处的消息可存储。约束放在 `form_advanced_search<Msg: std.Storable>`，绘制和状态归属未变。
- 未发现将常量或单元枚举当作简写字段匹配的模式。复核了 `??` 的索引、数字、日期和颜色回退。趋势图显式处理左键按下，其余事件透传。未直接使用变更的窗口枚举、内部输入路由、原始 IME 接口、`row_rev` 或 `col_rev`。未持久化 wyhash、KV 表或 GPU 缓存头。编译缓存与 DB 按版本隔离，未迁移用户数据。

### 两版实测

| 项目 | 0.0.25 | 0.0.26 |
|---|---:|---:|
| 场景族 / 设计 | 25 / 85 | 25 / 85 |
| `check --frozen` / lint 提示 | 通过 / 0 | 通过 / 0 |
| `test --guard` | 16/16 | 16/16 |
| 原生截图 / 交互探针 | 197/197、34/34 | 197/197、34/34 |
| Studio 可执行文件（字节） | 1,969,663 | 2,003,567 |

按[布局复验步骤](grid.md)比较目录、85 个设计的亮暗外观、25 张窄窗和 34 个交互结果。另测深色计数器，380、959、960、1440 点的深色批量页，混合 Unicode 输入后换肤，以及高级搜索展开勾选和输入后应用。239 对 PNG 的节点数和状态报告相同，全部存在像素变化。逐图统计任一 RGB 通道不同的像素占比，中位数 1.33%，范围 0.81%–3.97%。差异最大的 380 点队列冲突页仍显示 2/4、重命名后的文件和后续操作。记录表和选中趋势点的差异图主要显示字形边缘，与[官方 Metal 后端](https://github.com/anomalyco/blood/blob/5e39bf1df33b6f948a10ad29dc8060682bf0233d/pkg/ui/mac/metal_mac.m)关闭 CoreGraphics 额外的亚像素量化相符。抽查未见布局偏移，未逐屏人工审阅。52 组对比度通过，浅色最低 4.70∶1，深色最低 5.46∶1。

新版 `./start.sh --list-scenes` 从空项目缓存启动，传入旧工具链和外部存储覆盖时仍使用独立目录。显式指定 0.0.25 可执行文件会拒绝启动。离线重启后的深色计数器与新版首次截图逐字节相同。`scripts/before.sh` 以 0.0.24 重建的记录页与历史归档一致。README 独立示例从本地 Git 引用组件包，通过 12 个依赖核验、`load .`、`check`、`lint` 及原生构建。

默认入口启动了独立进程。为让 macOS 桌面工具识别窗口，另将字节相同的可执行文件放入临时应用包。通过窗口操作进入高级搜索，逐键输入 `notes`、展开、勾选并换肤，核对查询和选中数保留。应用后无匹配，清空后保留旧结果，再次应用显示 Design library 和 Launch plan。临时 `ui.Scene` 测试另核对中文预编辑、取消、组合提交和换肤。未验证系统输入法候选窗口、物理设备、VoiceOver、远端消费、签名或其他平台。Blood 仍为 pre-alpha，本项目未引入加密或 TLS 能力。

### 冷检查耗时

在两份对应版本的源码快照上交替执行 `/usr/bin/time -p` 计时的 `blood check --frozen`。每次新建 HOME、XDG 缓存、DB 和临时目录，预置各版锁定的包缓存，编译任务数和线程数均为 3。单位为秒。

| Blood | 第 1 轮 | 第 2 轮 | 第 3 轮 | 第 4 轮 | 第 5 轮 | 第 6 轮 | 中位数 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 0.0.25 | 4.59 | 4.67 | 4.75 | 6.56 | 6.71 | 5.89 | 5.320 |
| 0.0.26 | 3.55 | 3.49 | 3.96 | 6.25 | 3.52 | 4.35 | 3.755 |

系统文件缓存未清空，期间有其他负载。数据只描述本轮编译检查，未测量窗口首帧耗时。

## Blood 0.0.25 升级复验（2026-12-28）

在同一台 macOS 27.3 arm64 主机上，先以 `8eea19b` 和 Blood 0.0.24 建立基线，再更新工具链和锁文件。组件、画廊和测试源码均未改变。

- [官方 0.0.25 发布页](https://github.com/anomalyco/blood/releases/tag/v0.0.25)的 macOS arm64 压缩包 SHA-256 实测为 `d480f13c805a11a829297fd5dcc9cb0cef71fbcbbacae87725dd3edaabdbe566`。用 `blood pkg update --offline` 从已获取的官方标签更新依赖。11 个包均由 `41b020de` 切换到 `427981f4d5a53da52eaa1f70b75170bd23c2de46`，内容哈希、依赖关系、FFI 和回调许可不变。
- 两版均通过 `check`、`lint`（零提示）、`test --guard`（16/16）和 `./start.sh --list-scenes`。25 类场景、85 个设计的 ID 和顺序一致。两版 Studio 都是 1,969,663 字节，二进制 SHA-256 不同。
- 按[布局复验步骤](grid.md)分别运行 `verify.py`（197/197）和 `interactions.py`（34/34）。亮暗两套目录与全量设计、25 张 640 点窄窗、所有交互结果均逐对比较。另测深色计数器和 380、959、960、1440 点宽的深色批量页。236 对 PNG 的文件字节和解码像素完全一致，渲染和交互状态输出一致。目视抽查记录表、选中趋势点和 380 点批量页。52 组对比度均通过，浅色最低 4.70∶1，深色最低 5.46∶1。
- 用 `scripts/before.sh` 和 0.0.24 重建 `464f64e` 的记录表，截图与归档一致。两版独立应用都通过本地 Git URI 引用 `8eea19b` 的 `packages/kit`，各自使用对应版本的示例清单和隔离存储。12 个依赖核验、`pkg lock`、`load .`、`check`、`lint` 和 README 示例构建通过，产物均为 1,456,593 字节。

### 冷检查耗时

两份临时源码快照仅 `workspace.blood` 和 `package.lock` 不同。每轮交替先后顺序，每次都使用新的 `HOME`、`XDG_CACHE_HOME`、`BLOOD_DB` 和临时目录，预置同一份包缓存，`BLOOD_JOBS` 和 `BLOOD_THREADS` 均为 3。用 `/usr/bin/time -p` 测量 `blood check --frozen` 的实际耗时，单位为秒。

| Blood | 第 1 轮 | 第 2 轮 | 第 3 轮 | 第 4 轮 | 第 5 轮 | 第 6 轮 | 中位数 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 0.0.24 | 4.50 | 4.13 | 4.08 | 4.48 | 4.33 | 5.09 | 4.405 |
| 0.0.25 | 4.34 | 3.94 | 3.76 | 4.79 | 4.09 | 4.85 | 4.215 |

本次中位数降低约 4.3%，第 4 轮新版较慢。系统文件缓存未清空，机器有其他负载，样本不足以断言稳定提速。

### 验证边界

输入通过原生 `ui.Scene` 注入。未验收前台物理键鼠、系统输入法、VoiceOver、远端新提交消费、签名、安装包或其他操作系统。官方仍将 Blood 标为 early pre-alpha，Windows x86_64 为实验支持。

## 早期验收记录（2026-12-27，Blood 0.0.24）

### 独立实现

从空 Git 仓库独立创建，未导入其他组件库的源码、历史、资产或 API 实现。`package.lock` 的 11 个外部依赖均来自官方 Blood 同一发布提交（0.0.24）。首轮验收在无远端的独立本地仓库完成；正式公开前统一 BloodlineUI 名称并重新验证，不代表签名分发或跨平台验收。

### 场景覆盖

| 类别 | 场景族 | 设计数 |
|---|---:|---:|
| 导航与布局 | 5 | 15 |
| 表单与控件 | 5 | 20 |
| 数据与内容 | 5 | 15 |
| 反馈与打断 | 5 | 20 |
| 专业工作流 | 5 | 15 |
| 合计 | 25 | 85 |

每个场景族包含 3–4 种不同交互与布局设计。索引由 `scripts/catalog.py` 生成，校验唯一场景 ID、变体数量、公开 API 是否存在和对应示例位置。

### 实测

设备：Apple M4 Pro，macOS 27.3；Blood 0.0.24。

- `blood check` 通过，`blood lint` 零问题，`blood test --guard` 9/9：主题控件尺寸与禁用门禁、场景索引和全部场景的常规/窄窗语义布局、日期/时间与区间、文本过滤、进度与精确确认。
- 原生 Studio 构建成功，单一可执行文件 1,953,103 字节（约 1.86 MiB；BloodlineUI 更名后重新构建）；未测量正式分发安装包体积。
- `python3 scripts/verify.py`：85 个设计的亮色/暗色原生 1200×800 捕获，共 170 张；两张目录页、25 个场景族代表性 640×800 窄屏，共 197/197 张有效 PNG。
- `python3 scripts/interactions.py`：17/17 真实输入驱动的状态断言与截图，包括鼠标点击导航/数据行、原生字段输入、数字步进、选择、实际计量任务、撤回、错误确认拦截、输入正确确认词后激活、未选择审批时拒绝、明确批准、本地队列取消及重试、帧检查模式与时间定位、拒绝空导入/选择后导入。业务效果均为隔离演示动作，不操作真实用户媒体、文件或模型。
- 手动审阅五类场景代表缩略图总览（明、暗、窄窗）；统一顶部导航、按可用宽度安排目录与变体，帧检查操作位于代表性窄窗首屏。全部 PNG 容器、尺寸及可渲染性已核对，不等同于逐屏逐像素无瑕疵。
- 由主题颜色计算典型正文/次要、主操作、选中、异常语义文字与背景对比均高于 4.5:1；视觉对比不能代替完整可访问性验收。

证据：`artifacts/verification/report.json`、`artifacts/interactions/report.json`、对应真实原生截图、执行日志。生成产物保留本地，不把所有重复截图或二进制提交到 Git。

前一阶段独立消费验收：以根提交 `25eb731` 的真实本地 Git URI、固定 SHA 生成 manifest，使用隔离工作目录和外部 package store，`pkg lock`、`load`、`check`、`lint` 均通过，并成功构建 1,440,065 字节的原生示例。

本阶段独立消费复验：固定实际提交 `e1e211e`，在隔离目录与外置 package store 通过 `pkg lock`、`load`、`check`、`lint` 和 README 原生示例构建，产物 1,456,593 字节。

公开 Git 消费复验：在全新隔离目录从 `https://github.com/boomytc/BloodlineUI.git` 固定引用 `a652543`，无需启用本地文件 URI 白名单；12 个依赖校验、load、check、lint、README 原生示例构建均通过（1,456,593 字节）。GitHub 匿名 API 确认仓库公开、MIT 许可证及 main 默认分支。

本阶段公开数据接口以稳定 ID 代替数组位置，详情展开使用 Option<u64>，工作流由宿主处理 FlowEvent；表单及反馈的状态所有权仍在宿主。媒体示例是手动定位和帧检查，不模拟真实的自动播放。

尚未在真实前台键鼠/系统输入法、VoiceOver、Windows/Linux 上完整验收；尚未做正式签名和安装包验证。
