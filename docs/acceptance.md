# 本地原生与网页双端验收

## 双端拆分、桌面重构与全量网页实现验收（2026-12-30，Blood 0.0.26）

在 macOS arm64、Blood 0.0.26（`.blood/toolchains/0.0.26/`）、Homebrew `lld 23.1.8`（`wasm-ld`）与 Playwright Chromium `161.0.8219.4` 上，按 6 个原子提交完成 BloodlineUI 双端拆分与全量落地：

1. **Commit 1（`4bb7f3b`）— 抽离零依赖核心包与桌面重命名**：
   - 新增 `packages/core`（`bloodlineui.core`，`caps: []`，`deps: []`），抽离主题令牌、10 套色板与纯 WCAG 对比度函数、控件度量与圆角计算、本地化、漫游焦点与几何、表单校验/日历/时间/数值/HSV 颜色、分页/手风琴/表格/Toast/分栏/Diff/Markdown/日志纯逻辑，实测原生与 `wasm32-unknown-unknown` 均可零导入编译（8,019 B）。
   - 将 `packages/kit` 破坏性重命名为 `packages/desktop`（`bloodlineui.desktop`），将 `gallery` 迁至 `apps/studio_desktop`。
2. **Commit 2（`013680a`）— 自实现 `web_runtime` 网页运行时与 Playwright 验收基础**：
   - 在 `packages/web_runtime/` 内自实现 5 个 Blood 包（`web_runtime`、`web_runtime.slots`、`web_runtime.http`、`web_runtime.dev`、`web_runtime.build`，`web_runtime`/`slots` 保持 `caps: []` 与 0 `unsafe`）及无外部依赖的 JS 运行时（`blood-tap.min.js`、`blood-boot.min.js`、`blood-motion.min.js`、`blood-net.min.js`、`serve.mjs` 与 SVG `createElementNS` 支持），在 `packages/web_runtime/NOTICE` 及文件头完整保留 MIT 声明与 `anomalyco/blood-web` 参考提交号 `7455e0ebf55a8fe4691380ed100dc1eef2054687`，零外部包依赖。
   - 在 `scripts/web_qa/` 隔离安装开发期 Playwright 验收工具（不进入任何 Blood 包或构建产物）。
3. **Commit 3（`214fe98`）— 桌面组件库全面审计重构与 5 类桌面专属场景**：
   - 移除 4 项偏网页的桌面设计（`form_otp`、`pagination`、`walkthrough`、`loading_skeleton`，纯算法保留于 `bloodlineui.core`），原位替换为 2 项桌面原生设计（`form_path_picker`、`hud_bezel`）。
   - 新增第 6 大类 `desktop`（5 类场景、18 项设计：`desktop_chrome.blood`、`desktop_io.blood`、`desktop_inspector.blood`），全部基于 Blood 0.0.26 `pkg.sig` 实存能力，保持 `caps: []` 与无状态绘制；桌面目录更新为 **6 组、39 类场景、136 种设计**。
4. **Commit 4（`e5e6f5b`）— `packages/web`（`bloodlineui.web`）全量 76 项网页产品设计**：
   - 从零按网页产品场景实现 App/SaaS（7 类 / 26 项）、Content/Marketing/Docs（8 类 / 28 项）、Commerce/Consumer（6 类 / 22 项），共 **21 类场景、76 种设计**（Tier 0：15 · Tier 1：19 · Tier 2：42），`caps: []`、0 `unsafe`。
   - `tokens_css.blood` 从 `bloodlineui.core` 确定性生成 `--bl-*` CSS 变量与 4 套风格预设，覆盖 `prefers-color-scheme`、`prefers-contrast`、`forced-colors`、`prefers-reduced-motion` 与高优先级 `prefers-reduced-transparency` 实体降级，100% 逻辑属性支持 RTL。
5. **Commit 5（`8e85b79`）— `apps/studio_web` 静态站点、42-Island WASM 与 Playwright 全量验收**：
   - 实现 `studio_web`、`studio_web.wasm`（42 个 Tier 2 孤岛零导入 `wasm32` cdylib，1.40 MB raw / 361 KB gz）与 `studio_web.build`（`web_runtime.build.Site` 生成 154 个 SSG 路由、哈希资源、sitemap、robots 与 manifest），以及 `./start_web.sh`、`scripts/web_catalog.py` 与 `scripts/web_qa/verify_web.mjs`。
6. **Commit 6 — 重写 `AGENTS.md` 与双端架构/目录/验收文档同步**：
   - 重写根目录 `AGENTS.md`，明确 `bloodlineui.core` / `bloodlineui.desktop` / `web_runtime` / `bloodlineui.web` 与双端 Studio 边界、原创与依赖守则（MIT `anomalyco/blood-web` 仅限 `packages/web_runtime/`、Playwright 仅限 `scripts/web_qa/`）及双端验证闸门；同步更新 `README.md`、`docs/design.md`、`docs/llms.txt` 与本验收记录。

### 实测结果（双端当前基线，含全量深度审计修复闭环）

| 验证项 | 结果 |
|---|---|
| `python3 scripts/catalog.py --check` | 通过（桌面端 **6 组、39 类场景、136 种设计**） |
| `python3 scripts/web_catalog.py --check` | 通过（网页端 **3 类别、21 类场景、76 种设计**，T0=15 / T1=19 / T2=42） |
| `python3 scripts/contrast.py` | 10 套调色板 × 33 组（含 `on_accent` / `danger`）= **330 组** WCAG AA/AAA 色对全部通过（真源 `packages/core/theme.blood`） |
| `blood pkg fetch --offline` | 通过（21 个已锁定验证依赖，离线可复现） |
| `blood check` & `blood lint` | 全工作区 12 个成员 `ok: check` & **0 lint findings**（清零 `web_runtime` 28 项建议） |
| Blood 原生无头单测（`blood test --engine native`） | `bloodlineui.core` **7/7**、`bloodlineui.desktop` **104/104**、`studio` **18/18**、`bloodlineui.web` **13/13**、`studio_web` **3/3**、`web_runtime*` **99/99**（合计 **244/244** 通过，0 失败） |
| 桌面端 `./start.sh --build-only` + 探针 + Metal 截图 | `build/bloodlineui-studio` 构建通过；`scripts/interactions.py` **120 / 120** 通过；`scripts/verify.py` **313 / 313** 张有效 Metal PNG 截图通过，并目视核验 `desk-scrub-matrix`、`desk-menubar`、`desk-floating-palette` |
| 网页端 JS 运行时单测（`bun`） | `test-v4.mjs` **18/18**、`test-worker.mjs` **4/4**（`.js` + `.min.js`）、`test.mjs`（含 `studio-web.wasm` 与 `apps/studio_web/dist` 不变量）全部通过 |
| 网页端 `./start_web.sh --build-only` & `--dev` + Playwright 验收 | `studio-web.wasm`（0 imports，384 KB gz）+ 154 个 SSG 路由；`./start_web.sh --dev` 实测 HTTP 200 正常响应并优雅退出；`node scripts/web_qa/verify_web.mjs` **154/154** 路由（含全部 76 个详情页、76 个预览页、`/` 与 `/404.html`，0 嵌套 `<main>`、0 非法 `role="grid"`）严格通过 T0/T1/T2 预算、**22/22** 定向交互回归探针（含 OTP 拒字/重字受控同步、无焦点模态/抽屉/浮层 Popover Escape 关闭、真机 `window.scrollTo` 阅读进度与目录联动、Segmented 方向键、徽标居中/防折行/防拉伸、头像在线点防裁切与 LiquidGlass 顶栏透明度校验）、4 风格/AAA/OS/RTL/ZH/390px 矩阵全绿，12 张 Chromium PNG 完成目视核验 |
| 外部独立清单消费验证（`/tmp` 隔离目录） | `scripts/manifest.py` 桌面默认清单（13 依赖）与 `--web` 网页清单（4 依赖）在 `BLOOD_PKG_ALLOW_LOCAL=1` 下均通过 `blood pkg lock && blood check` |

---

## AI-IDE 级桌面工作流、静谧铬与 Studio 壳层升级验收（2026-12-30，Blood 0.0.26）

在 macOS arm64、Blood 0.0.26（`.blood/toolchains/0.0.26/`）上，按三波次（Wave A / B1 / B2 / C）完成桌面基础原语、专业工作流组件、导航/分栏静谧铬与 Studio 壳层全量升级并逐张核验真实 Metal 渲染截图：

1. **Wave A — 静谧基础原语与浮层预算（`foundation.blood`、`primitives.blood`、`feedback.blood`）**：
   - `FieldStyleSpec` 新增 `borderless: bool`，支持无边框嵌入式输入；新增 `overlay_surface_unfrosted_style`，将 `tooltip_box` 与浮层 `toast_card` 切换为非雾化半透明玻璃以严格守住 Blood `MAX_FROSTED = 8`/帧硬件预算。
   - 新增 `StatusBarSpec`、`status_bar_style` 与 `status_line_quiet`（单顶细线静谧状态栏）；柔化 `alert_banner` 描边（AAA 保持 1pt 实线）并移除 `event_history` 激活行蓝框描边。
2. **Wave B1 — 旗舰工作流组件全面升级（`workflows.blood`）**：
   - `dialogue_stream`：重塑为右对齐用户气泡 + 附件芯片、无边框助手 Markdown 正文、可折叠 `DialogueStep` 思考/工具步骤行、单细线 `DialogueChange` 审阅胶囊与带 `composer_pills` 及圆形 Send↔Stop 变形按钮的浮动输入卡。
   - `diff_viewer` & `diff_viewer_review`：修复 Split 中线断裂为 3 列全高细线网格，行号槽拓宽至 `34pt`，变更块头降噪为柔底 + 3pt 左强调条；新增 `diff_viewer_review` 支持文件折叠与每块 `Copy`/`Accept`/`Reject` 动作。
   - `terminal_console` & `log_stream`：`terminal_console` 收敛为统一单框执行卡片（退出码、耗时、嵌入式 `$` 输入与 `Copy`/`Rerun`/`Clear`/`Stop`）；`log_stream` 对齐 `.Sm` 分段筛选与带搜索图标输入条、6px 语义圆点、等宽列与 `Copy`/`Clear`。
   - `rich_notes` & `workspace_bar`：提示块升级为 3pt 左强调条无框柔底，`workspace_bar` 升级为基于 `status_line_quiet` 的静谧细线栏（分支、同步点/旋转器、仅在 `> 0` 时着色的 `0E`/`0W` 计数）。
3. **Wave B2 — 静谧导航铬、实时拖拽与元数据侧栏（`navigation.blood`、`sidebar.blood`）**：
   - `Standard`/`Elevated` 下 `route_target`、`file_row`、`dock_pane_view` 与 `sidebar_item` 激活态全面去蓝框（仅 `Editorial` / `AAA` 保留 1pt 轮廓）；`dock_area` 合并为单外框共享 1px 细线分割并消除玻璃叠玻璃；`command_palette` 顶部搜索栏改为 `borderless: true` 齐平嵌入并新增 28pt 结果计数与快捷键底栏。
   - `resizable_split` 与 `resizable_multi_split` 升级为 8pt 命中区 + 1px 全高细线并支持 `.Move` 连续实时拖拽；`drawer_sheet` 贴边直角化并在 `LiquidGlass` 下采用 8pt 浮片；`context_menu` 新增 `context_menu_height` 精确约束分组菜单高度；`sidebar.blood` 新增 `sidebar_item_rich`（状态点、计数胶囊、右对齐时间戳）与 `sidebar_section_label`。
4. **Wave C — Studio 旗舰场景接线与外壳精简（`gallery/`、`scripts/interactions.py`）**：
   - `pattern:flow-chat`、`pattern:flow-terminal`、`pattern:flow-log-stream`、`pattern:flow-workspace-bar` 与 `pattern:flow-diff-viewer` 全部接入上述独立强类型组件，消除重复路径标题并保持每族 3–5 变体；`pattern:nav-sidebar` 展示 `sidebar_section_label` + `sidebar_item_rich` 实时线程列表；`pattern:feedback-overlay-primitives` 将通知预览画布增高至 `364pt` 彻底消除底右通知栈与 `stage-hint` 重叠。
   - Studio 侧栏底栏收敛为单行无边框工具条（`Style` 触发条 + 紧凑日/月外观图标 + `中文/EN` 胶囊）；`studio_a11y_panel` 改为透明点击捕获背景（`alpha: 0.01`）实现全亮度实时预览；`Cmd+K` 快速跳转顶部新增明暗外观、4 套风格预设、密度循环与语言切换快捷命令。

### 实测结果（当前基线）

| 项目 | 结果 |
|---|---|
| `python3 scripts/catalog.py --check` | 通过（34 类场景、120 种设计，目录与 Studio 注册表零漂移） |
| `python3 scripts/contrast.py` | 10 套调色板 × 32 组 = **320 组** WCAG 对比度全部通过 |
| `blood lint packages/kit gallery` | 通过（**0 条**提示 / `ok: 0 lint findings`） |
| `blood test bloodlineui` | **104 / 104** 通过（0 失败、0 跳过、0 拒绝） |
| `blood test studio` | **18 / 18** 通过（0 失败、0 跳过、0 拒绝）；无头单元测试合计 **122 / 122** 通过 |
| `./start.sh --build-only` | 通过（`build/bloodlineui-studio`） |
| `python3 scripts/interactions.py` | **103 / 103** 原生交互探针全部通过（新增对话步骤折叠/发送停止、终端运行/清空、日志筛选、工作区栏同步/诊断、差异块接受/文件折叠、富侧栏新增线程与 `Cmd+K` 快捷命令探针） |
| `python3 scripts/verify.py` | **276 / 276** 张有效无头 Metal PNG 截图 |
| 真实 Metal PNG 目视核验 | 逐张目视确认 `flow-chat`、`flow-diff-viewer`、`flow-terminal`、`flow-log-stream`、`flow-workspace-bar`、`nav-command-palette`、`nav-dock-area`、`nav-sidebar`、`feedback-overlay-primitives`、`index`（亮/暗）及无遮暗 `studio_a11y_panel` 零重叠、零裁切、层次清晰 |

---

## 交互打磨、整行点击热区与零双胶囊悬停光晕验收（2026-12-30，Blood 0.0.26）

在 macOS arm64、Blood 0.0.26（`.blood/toolchains/0.0.26/`）上，面向全库组件与 Studio 壳层完成交互热区与悬停反馈专项审计与修复：

1. **统一 `sidebar_group` 单一点击展开行**：移除 `sidebar_group` 拆分双目标（`open` + `toggle`），签名收敛为单一 `move toggle: Msg`，整行 `"header"`（图标、标题、留白、右侧装饰箭头）承担统一点击展开/收起热区，保留 RTL 感知左右键折叠与完整 `SELECTABLE`/`SELECTED`/`EXPANDED` 语义，彻底消除 `LiquidGlass` 胶囊内层嵌套双胶囊光晕与标题区点击无反馈问题。
2. **Studio 目录与品牌导航闭环**：`.ToggleGroup(index)` 立即切换展开态，且在目录页展开新分类时同步切换右侧目录至该分类（示例页展开/收起则保留当前演示草稿）；宽窗侧栏与窄窗顶栏 `BloodlineUI` 品牌标识在示例页可点击返回目录并带柔和悬停反馈；设置浮层三枚开关升级为整行点击热区。
3. **全库复合行悬停与热区修复**：
   - `file_row`（`document_strip`/`document_index`）、`hierarchy_index`、`dock_area` 标签与 `tag`：将主区域悬停统一提升至外层轮廓，移除内层 `"file"`/`"select"` 叠加 `hover_bg`，消除 `LiquidGlass` 及全预设下的内嵌双胶囊悬停接缝，同时保留次级关闭/展开图标的同心内嵌悬停反馈。
   - `dock_area`：修复 `v.on_drag` 吞掉普通鼠标点击导致标签必须依赖键盘 `.Activate` 才能切换的问题，小位移松手（`< 8pt`）直接触发 `.SelectTab`。
   - `form_multi_combobox`：将整条 `"trigger-bar"` 升级为统一点击展开/收起热区并补齐悬停/按压反馈，同时保留芯片 `×` 移除按钮独立点击而不误触下拉切换。
   - `checkbox` / `switch` / `radio_group` / `form_checklist` / `form_permissions` / `form_preferences` / `accordion` / `accordion_list` / `details(.Expand)` / `data_table_pro`：补齐按压反馈、预设圆角一致性、纵向表单行整行点击（`full: true` / `checkbox_row`）以及可展开表格行 `ui.EXPANDED` 无障碍标志。

### 实测结果（当前基线）

| 项目 | 结果 |
|---|---|
| `python3 scripts/catalog.py --check` | 通过（34 类场景、120 种设计，目录与 Studio 注册表零漂移） |
| `python3 scripts/contrast.py` | 10 套调色板 × 32 组 = **320 组** WCAG 对比度全部通过 |
| `blood lint packages/kit gallery` | 通过（**0 条**提示 / `ok: 0 lint findings`） |
| `blood test bloodlineui` | **94 / 94** 通过（0 失败、0 跳过、0 拒绝） |
| `blood test studio` | **16 / 16** 通过（0 失败、0 跳过、0 拒绝）；无头单元测试合计 **110 / 110** 通过 |
| `./start.sh --build-only` | 通过（`build/bloodlineui-studio`） |
| `python3 scripts/interactions.py` | **93 / 93** 原生交互探针全部通过（新增 `sidebar-directory-expand`、`sidebar-directory-switch-expand`、`sidebar-brand-directory`、`multi-combobox-bar-toggle`，并将 `dock-area-tab-zoom` 升级为真实鼠标 `--click`） |
| `python3 scripts/verify.py` | **276 / 276** 张有效无头 Metal PNG 截图 |
| 真实 Metal PNG 目视核验 | 核验 `LiquidGlass` 中文目录页点击 `导航与布局` 整行即时展开且胶囊内零双层光晕、`form-multi-combobox` 点击空白触发条收起下拉、以及 `dock-area` 真实鼠标点击切换至 `发布计划.md` 且零内嵌双胶囊光晕 |

---

## 视觉精细度、四套差异化风格调色板与 Studio 壳层同步验收（2026-12-30，Blood 0.0.26）

在 macOS arm64、Blood 0.0.26（`.blood/toolchains/0.0.26/`）上，面向全部 4 套 `StylePreset` 与真实 Metal 截图完成三波次视觉精细度与产品级壳层升级：

1. **波次 1 — 四套差异化 WCAG 调色板与硬件光学基座**：为 `Standard`、`LiquidGlass`（冰川冷调 + `page_backdrop_style` 纵向渐变画布 + 校准 `GlassRim` + `.Capsule` 胶囊族）、`Editorial`（暖纸张/深浓缩咖啡 + 陶土红强调 + 2pt 锐角 + 1pt/1.5pt 细线零投影）与 `Elevated`（内凹冷调画布 + 纯白抬升卡片 + 靛紫强调 + 实体多层投影）建立独立色板；`scripts/contrast.py` 扩展至 **10 套调色板 × 32 组 = 320 组 WCAG 色对**（8 套 AA >= 4.70∶1 + 2 套 AAA >= 7.52∶1）；新增 `field_style_sized`（`FieldStyleSpec`）解决 `.Sm` 下行部裁切与空态占位色对比，新增 `Maximize`/`Minimize` 矢量图标（共 46 枚）与全量原语风格同步。
2. **波次 2 — 组件视觉精细度与几何修复**：
   - `forms.blood`：`form_color_picker` SV 色板改为无三角形双层渐变零接缝渲染 + 双环取色准星 + 描边色相滑块；`form_number_input` 收敛为紧凑统一框条（`max_w: 220`）；`form_time_picker` 标题与徽标右对齐；`form_textarea` 代码模式新增着色行号槽与 1pt 竖线分割；浮层下拉在 `LiquidGlass` 下补齐 `overlay_glass_shadow_style`。
   - `navigation.blood`：`resizable_multi_split` 三栏统一等高；`drawer_sheet` 主画布与抽屉顶底齐平；`cascading_submenu` 垂直对齐触发父项并按需保留勾选列（`MenuCheckLane`）；`dock_area` 升级为 `Maximize`/`Minimize` 图标、着色标签栏与 260pt 工作区高度。
   - `data.blood`：`chart_view` 数据点修复为正圆 + 活动光环、X 轴 7 日标签与刻度精准对齐并支持选中态悬浮提示卡；`data_table_pro` 桌面搜索与筛选单行合流、主列锁定态配锁图标与柔色胶囊、640px 窄窗紧凑布局清晰不折断；`virtual_list`/`virtual_table`/`virtual_tree` 增加 RTL 自适应 5pt 比例滚动条；`sortable_list` 改为单一外框 + 1pt 细线分割。
   - `feedback.blood` & `workflows.blood`：通知/气泡/弹窗补齐 `LiquidGlass` 外投影；`diff_viewer` 拆分独立 14pt `+`/`-` 前缀槽避免粘连与窄窗折行错位；对话流与终端主操作宽窗行内右对齐。
3. **波次 3 — Studio 壳层风格同步、侧栏降噪与示例打磨**：
   - `gallery/view.blood` & `gallery/layout.blood`：Studio 根容器接入 `page_backdrop_style`；`LiquidGlass` 宽窗侧栏以 12pt 外边距悬浮于渐变画布之上（16pt `.Squircle`、移除通高分割线），`Elevated` 侧栏带阴影分层，`Editorial` 保留 1pt 建筑细线；`links` 页签四风格同步（胶囊玻璃 / 1pt 陶土红框 / 柔色抬升胶囊 / 下划线）；窄窗顶栏与 `studio_a11y_panel` 同步风格与玻璃投影；侧栏底栏由 5 行密集按钮墙精简为 2 行（`Style · <当前风格>` 按钮直达完整标签浮层 + 统一轮廓外观/语言双键行）；目录页同排卡片以 `h: .Fill` 对齐底边。
   - `gallery/patterns/*.blood`：移除 `dock_area` 重复说明与重置条；对齐 `drawer_sheet` 与 `resizable_multi_split` 演示高度；调整 `context_menu` 默认坐标（`180, 112`）避免遮挡说明文字；为 `form_color_picker` 预设胶囊加入 8px 实时色点；`sortable_list` 序号徽标统一 `.Neutral`；`feedback-choice-primitives` 宽窗采用两列卡片避免底部裁切；`feedback-overlay-primitives` 为 tooltip 与 hover card 配备真实图标/作者触发器并将通知锚定包裹在有界预览画布内；`flow-rich-notes` 消除三重重复标题；`flow-chat` 预置 2 轮真实问答样例。

### 实测结果（当前基线）

| 项目 | 结果 |
|---|---|
| `python3 scripts/catalog.py --check` | 通过（34 类场景、120 种设计，目录与 Studio 注册表零漂移） |
| `python3 scripts/contrast.py` | 10 套调色板 × 32 组 = **320 组** WCAG 对比度全部通过：Standard 浅 **4.70∶1** / 深 **5.46∶1**，LiquidGlass 浅 **4.93∶1** / 深 **6.17∶1**，Editorial 浅 **5.27∶1** / 深 **6.74∶1**，Elevated 浅 **4.75∶1** / 深 **6.22∶1**，High-Contrast AAA 浅 **7.52∶1** / 深 **7.67∶1** |
| `blood lint packages/kit gallery` | 通过（**0 条**提示 / 0 lint findings） |
| `blood test bloodlineui` | **94 / 94** 通过（0 失败、0 跳过、0 拒绝） |
| `blood test studio` | **16 / 16** 通过（0 失败、0 跳过、0 拒绝）；无头单元测试合计 **110 / 110** 通过 |
| `./start.sh --build-only` | 通过（`build/bloodlineui-studio`） |
| `python3 scripts/interactions.py` | **89 / 89** 原生交互探针全部通过（`artifacts/interactions/report.json`，含 `cascading/submenu-slot/submenu/markdown` 与宽/窄窗 `Style` 浮层探针） |
| `python3 scripts/verify.py` | **276 / 276** 张有效无头 Metal PNG 截图（`artifacts/verification/report.json`：1200×800 亮/暗各 121 张 + 640×800 窄窗 34 张） |
| 真实 Metal PNG 逐张目视核验 | 核验全部 4 套风格亮/暗目录页（悬浮玻璃侧栏、渐变背景、暖纸张极简、高程阴影、同排卡片齐底、双行精简底栏）、`form-color-picker`（零接缝 + 色点预设）、`data-chart-view`（正圆点 + 7 日对齐 + 悬浮卡）、`flow-diff-viewer`（14pt 符号槽）、`data-table-pro`（桌面单行 + 640px 紧凑）、`nav-multi-split`/`drawer-sheet`/`dock-area`/`context-menu`、`feedback-choice-primitives`/`overlay-primitives`、`data-virtual-list`/`sortable-list`、`flow-rich-notes`/`flow-chat` 以及 `LiquidGlass` 雾化浮层（`Cmd+K` 与 `Display & Accessibility`） |

---

## 全量审计闭环、RTL/交互修正、液态玻璃一致性与去重验收（2026-12-30，Blood 0.0.26）

在 macOS arm64、Blood 0.0.26（`.blood/toolchains/0.0.26/`）上，在 `60efb2e` 基线之上完成三阶段闭环修复与全量原生复验：

1. **阶段 1（`fd7de2a`）— 功能、排序、交互与 RTL 正确性**：移除 `sidebar_group`、`tag`、`accordion`、`accordion_list` 的 4 处 RTL 内距双重镜像；修正图表、OTP、24 小时时间、代码差异、终端、右键菜单、抽屉、通知栈与 Studio 弹层的 8 项 RTL 方向约定；用 20 份恒定几何拖拽分片修复 `range_slider` 跳变、`f0 > 0.95` 反转与多步漂移；补齐 Studio `pattern:data-table-pro` 真实排序与 `pattern:feedback-surface-primitives` 空态切换文案同步；修复 `data_table_pro` 数值列 16pt 对齐、`dock_area` 640pt 垂直堆叠、`form_multi_combobox` 方向键误改选态、`cascading_submenu` 过期子菜单与 overlay `Escape`、`theme_rev_mix` 缓存键及 `workflows.blood` 减动效/RTL/列表对齐/预变更块保留。
2. **阶段 2（`b704eb9`）— `StylePreset`、Apple 液态玻璃与控件密度一致性**：新增 `overlay_glass_shadow_style`、`command_palette_frosted` 与共享 `button_chrome_style`，同步 `glass_sheet` 入场动效并为 `command_palette`、`popover_panel`、`modal_dialog`、`drawer_sheet` 与 Studio `Cmd+K` 面板补齐液态玻璃外投影与雾化模糊；按 `docs/design.md` 准则使密集文本输入 `field_style` 保持实色扁平并继承预设圆角与密度高度；保持 `LiquidGlass` 下按钮、分段控件、侧栏与路由项悬停/按压半透明连贯；补齐 `virtual_table` 底角圆角裁切、`data_table_pro` 详情圆角、`icon_button` 高程投影、`Editorial` 滑块零投影、表单/触发器密度高度、全库预设圆角传播、`form_textarea` 空格键回退与 Studio AAA 风格锁定提示。
3. **阶段 3（本提交）— 死代码清理、组件去重、细节打磨与全量复验**：移除 `gallery/patterns/workflows.blood` 中不可达分支并更新对比度文档数值；对 `segmented_control`、`tag`、`form_multi_combobox`、`action_menu`/`action_menu_overlay` 及 `popover_panel`/`modal_dialog`（通过 `open_overlay_backdrop`/`end_overlay_backdrop`）去重；修正 `glass_bar` 默认布局覆盖顺序、`data_table_pro` 按列宽动态切换紧凑模式并堆叠筛选/列开关条、清理残留 `v.width()`、去除非居中按钮/链接硬编码 `.Left` 对齐以适配 RTL、保留 `sidebar_group`/`hierarchy_index` 展开按钮无障碍标签、将虚拟列表/表/树与可排序列表未选行改为透明背景以透出液态玻璃容器，并为 Studio 目录卡片启用 `clip_children`。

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
| `blood test bloodlineui` | **89 / 89** 通过（0 失败、0 跳过、0 拒绝） |
| `blood test studio` | **16 / 16** 通过（0 失败、0 跳过、0 拒绝）；无头单元测试合计 **105 / 105** 通过 |
| `./start.sh --build-only` | 通过（`build/bloodlineui-studio` 2,797,023 字节） |
| `python3 scripts/interactions.py` | **87 / 87** 原生交互探针全部通过（`artifacts/interactions/report.json`） |
| `python3 scripts/verify.py` | **276 / 276** 张有效无头 Metal PNG 截图（`artifacts/verification/report.json`：1200×800 亮/暗各 121 张 + 640×800 窄窗 34 张） |
| 专项 Metal 截图目视核验 | 逐张核验 RTL 专项截图（`sidebar_group`、`accordion`、`chart_view`、`form_otp`、`form_time_picker`、`diff_viewer`、`studio_a11y_panel`）、浅色 `LiquidGlass` 浮层与虚拟列表截图（`command_palette`、`context_menu`、`modal_dialog`、`virtual_list`）、`data-table-pro` 降序排序与数值列对齐，以及 640×800 `dock_area` 与 `data-table-pro` 窄窗紧凑布局（无水平溢出） |

### 验证边界与平台约束

- **已验证环境**：macOS arm64 无头 Metal 离屏渲染与 `ui.Scene` 原生事件注入。
- **尚未验证范围**：前台物理键鼠输入、系统实时输入法（IME）候选窗口、VoiceOver 读屏、代码签名分发与安装包、Linux / Windows 宿主平台一致性；以及远端推送后的公开 GitHub 消费构建（本地 Git 消费构建在本提交落地后以隔离目录按 `HEAD` 实测）。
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
