# BloodlineUI 三端设计与交互准则（Desktop + Web + Native Mobile）

## 三端职责划分：共享核心，三端原生

BloodlineUI 围绕一份零依赖共享核心（`packages/core`，包名 `bloodlineui.core`）与原生图形共享底座（`packages/ui_base`，包名 `bloodlineui.ui_base`）构建三套彼此独立、尊重各自平台惯例的组件库：

- **共享核心（`packages/core` / `bloodlineui.core`）**：仅包含纯数据、设计令牌、10 套 WCAG 色板（330 组色对）、控件度量、圆角计算、本地化文案、键盘漫游与几何状态机（`roving.blood`）、表单校验与日历/时间/数值/颜色/grapheme 计算（`forms.blood`）、分页窗口/手风琴/表格/Toast/分栏/Diff/Markdown/日志纯逻辑（`logic.blood`），以及移动平台/设备形态/安全区/触控度量与 7 套无头移动状态机（`mobile.blood`：`NavStackState`、`SheetDetentState`、`SwipeActionState`、`PullRefreshState`、`PredictiveBackState`、`PinchZoomState`、`TabletSplitSpec`）。保持 `caps: []`，零 `ui` / DOM / FFI 依赖，原生桌面、iOS、Android 与 `wasm32` 共用同一实现。
- **原生图形底座（`packages/ui_base` / `bloodlineui.ui_base`）**：抽离 `Theme -> ui.Style` 映射、显式平台受控的 `FrostPolicy` / `allow_frost` 玻璃光学、基础排版/分割线/进度条与 65 枚矢量图标（`IconGlyph`，含完整 RTL 镜像方向箭头），供 `bloodlineui.desktop` 与 `bloodlineui.mobile` 共同复用。保持 `caps: []`，无状态绘制。
- **桌面端（`packages/desktop` / `bloodlineui.desktop`）**：基于 `bloodlineui.ui_base` 与 Blood 0.0.26 官方 `ui` / `ui.tokens` / `motion` 的原生桌面组件库（**6 组、39 类场景、136 种设计**）。聚焦原生桌面工作流与操作系统能力（`ui.MenuNode` 应用菜单栏、一体化标题栏、多窗口切换与浮动面板、后台伴随浮窗、显示缩放与防录屏隐私、原生偏好设置与钥匙串、原生文件面板与剪贴板桥接、专业属性检查器、可拖拽数值矩阵、系统通知与程序坞角标），保持 100% 公开 API 向后兼容。
- **网页端（`packages/web` / `bloodlineui.web` + `packages/web_runtime`）**：从零按真实网页产品场景设计（**3 大产品类别、21 类场景、76 种设计**，含响应式移动 Web 布局），运行于自实现的 `web_runtime` DOM + CSS / SSR / SSG / 三层 Islands WASM 引擎之上，涵盖登录后应用/SaaS、内容/营销/文档、交易/消费三类场景，而非桌面组件的换皮。
- **原生移动端（`packages/mobile` / `bloodlineui.mobile`）**：基于 `bloodlineui.ui_base` 与 `bloodlineui.core` 面向原生 **iOS + Android** 的触控优先组件库（**6 大类、26 类场景、89 种设计**），同时覆盖 **手机（Phone）与平板/折叠屏（Tablet / Foldable）** 形态，而非桌面或网页端缩屏套壳。

## 先判断用户的下一步

同一个对象可以对应多种任务。先判断这次操作会改变什么、结果能否撤回，以及哪些上下文需要保留，再选择布局和交互。

- **导航与壳层**：桌面端常驻侧栏、命令面板、右键/级联菜单、Dock 工作区与多窗口切换；网页端采用吸顶顶栏、折叠侧栏与响应式抽屉；原生移动端按形态自适应——手机使用底部标签栏/悬浮胶囊底栏、自适应顶栏/大标题与可侧滑/预测性返回的推入导航栈，平板与展开折叠屏自动切换为侧边 Navigation Rail、主从两栏与横屏三栏工作区。
- **表单与输入**：标签常驻，错误和修正方法放在对应字段附近。区分即时设置与需明确提交的草稿；桌面端提供原生路径选择器，网页端提供认证/MFA/侧滑 CRUD 表单，原生移动端提供 `>= 44pt/48dp` 触控控件、随软键盘自动顶起的 IME 联动输入栏、6 位 OTP 大格、日期/时段/数量步进选择器与移动全屏搜索。
- **数据与集合**：桌面端以原生 `v.list` 虚拟化与 7 层表格承载大集合；网页端以 URL 同步分页表与分面筛选适配浏览器分享；原生移动端以圆角内嵌分组列表、双向左滑操作行、多选编辑批量条、下拉刷新/触底分页流、露边横滑卡片与捏合缩放媒体预览器服务单手与触控浏览。
- **反馈与打断**：有可靠总量时显示进度；未知总量时使用确定动作出口，绝不伪造百分比。三端均严禁嵌套模态框；桌面端提供非阻塞 `hud_bezel` 与 OS 通知桥接，网页端提供可关闭公告条与错误恢复页，移动端提供 Peek/Half/Full 三档 Bottom Sheet、平台自适应 Action Sheet（iOS 分离取消卡 vs Android Material 底部列表）、权限前置说明、生物识别认证浮层与非阻塞 Undo Snackbar / 顶部胶囊 HUD。
- **典型工作流与平板折叠专项**：桌面端聚焦媒体时间线、批处理、AI 对话、终端/日志与差异审阅；网页端聚焦营销首屏、文档与电商结账；原生移动端覆盖即时通讯（含 IME 避让）、图文社交、地图行程抽屉与生物识别收银台，并专设平板居中表单浮层、控件锚定 Popover 与折叠屏折痕避让书本分屏。

## 统一主题轴与 StylePreset 风格体系

`packages/core/theme.blood` 将主题状态收敛在一个 `Copy` 且 `<= 64` 字节的 `Theme` 结构体中：通过 `flags` 位标志紧凑编码四套全局视觉预设 `StylePreset`、布局方向（`THEME_RTL`）、动态效果偏好（`THEME_REDUCED_MOTION`）与高对比度开关（`THEME_HIGH_CONTRAST`），配合 `dark`、`locale`（`En` / `Zh`）与 `density`（`Compact` / `Default` / `Comfortable`）作为三端唯一真源。移动端运行环境（`MobilePlatform`、`FormFactor`、`SafeAreaInsets`、`ime_bottom`、`text_scale`、`predictive_back`、`viewport_w`/`viewport_h`）封装于独立的 `Copy` 且 `<= 64` 字节的 `MobileEnv` 显式传入，避免污染核心 `Theme` 或桌面/网页签名。

| 维度 | 桌面端映射（`bloodlineui.desktop`） | 网页端映射（`bloodlineui.web`） | 原生移动端映射（`bloodlineui.mobile`） |
|---|---|---|---|
| 视觉风格预设 | `Standard` / `LiquidGlass` / `Editorial` / `Elevated`，经 `bloodlineui.ui_base` 的 `page_backdrop_style`、`surface_style`、`preset_corners`、`glass_rim_for` 与桌面专属 `window_glass_knobs` 解析。 | `tokens_css.blood` 从 `bloodlineui.core` 确定性生成 `--bl-*` CSS 自定义属性，由 `data-bl-style` 驱动；`LiquidGlass` 仅在 `[data-bl-style="liquid-glass"]` 启用 `backdrop-filter: blur() saturate()` + 高光描边。 | 复用 `bloodlineui.ui_base` 并**始终固定 `allow_frost: false` / `FrostPolicy.Disable`**，全部玻璃表面使用无预算上限的 `QUAD_GLASS`（高光描边 + 半透明着色 + 层次投影），绝不调用 macOS 专属 `frost`。 |
| 明暗与 AAA 高对比度 | `Theme.effective_style()` 在 `is_high_contrast()` 时强制降级为不透明 `Standard`（禁用半透明、`frost` 与 `window_glass_knobs`）；10 套色板 / 330 组色对经 `scripts/contrast.py` 校验。 | `data-bl-theme="auto|light|dark"` + `prefers-color-scheme`；`data-bl-contrast="high"`、`prefers-contrast: more`、`forced-colors: active` 与 `prefers-reduced-transparency` 均强制 `backdrop-filter: none !important`。 | 共享同一 10 套色板 / 330 组色对；`is_high_contrast()` 自动将 `LiquidGlass` 浮层、胶囊底栏、Sheet 与操作表降级为高对比不透明实体面。 |
| 控件密度与触控尺寸 | `control_metrics_for(size, density)` 步进高度（`Md` 为 30 / 36 / 40 pt）、内距、字号与圆角。 | `data-bl-density="compact|default|comfortable"` 同步驱动 `--bl-control-h-*`、`--bl-control-px-*` 与 `--bl-space-*`。 | `touch_metrics_for(platform, size, density)` 在全部尺寸与密度下强制保障 **iOS `>= 44pt` / Android `>= 48dp`** 热区底线；文本经 `scaled_font_pt(base, env.text_scale)` 在 `[0.85, 2.0]` 缩放与 `[11pt, 64pt]` 边界内安全缩放。 |
| 布局方向（RTL） | `theme_direction(t)` 传递 `ui.Direction.RightToLeft`，`roving_horizontal` 自动镜像键盘方向。 | `dir="rtl"` + 100% CSS 逻辑属性（`padding-inline`、`margin-inline`、`inset-inline`、`border-inline-start`）+ `.bl-icon-flip`。 | `mobile_direction(t)` 传递 `ui.Direction.RightToLeft`，列表右箭头、返回按钮、导航栏与滑块拖拽方向自动镜像。 |
| 减少动态效果 | `motion_pref(t)` 映射为 `ui.MotionPref.Reduced`，抑制弹簧与位移过渡。 | `data-bl-motion="reduced"` + `prefers-reduced-motion: reduce` 将过渡时长收敛为 `0ms` 并停止非必要动画。 | `mobile_motion_pref(t)` 关闭进入位移/淡入与骨架屏呼吸动画，保持瞬时可读。 |

## 桌面端 Apple Liquid Glass 与静谧铬准则

1. **硬件光学分工**：常规面板、工具栏、胶囊与玻璃按钮使用无帧上限的 `QUAD_GLASS`（高光描边 + 半透明着色）；实时背景模糊 `frost`（Blood 0.0.26 macOS-only `MAX_FROSTED = 8`/帧）**仅限桌面端瞬态真浮层（`overlay: true && frosted: true`）**，通知与提示框使用 `overlay_surface_unfrosted_style` 保护模糊槽位；密集正文、表格单元与代码差异行绝不使用玻璃材质。
2. **复合行同心圆角与整行热区**：外层复合行采用统一外轮廓与悬停态（消除双胶囊嵌套重影），内嵌次级图标目标通过 `preset_inset_radius(t, outer, inset)` 计算同心内圆角；`sidebar_group` 与 `form_multi_combobox` 触发条整行承担展开/收起热区。
3. **无副作用绘制契约**：桌面专属组件均保持 `caps: []` 与纯绘制，通过强类型事件枚举向宿主发出 `ui.desktop.Host` / `CredentialHost` / `ui.Window` / `ui.app.Runner` 意图。

## 原生移动端触控、安全区与形态契约

1. **零悬停与明确按压态**：`bloodlineui.mobile` 全面禁止鼠标专属 `hover_bg`、`hover_border`、Tooltip、HoverCard 与右键菜单；所有可点击控件通过 `mobile_touch_style` 显式提供 `pressed_bg` / `pressed_border` 反馈；`bloodlineui.core` 提供纯数据 `HapticIntent` 枚举（`Selection` / `ImpactLight` / `ImpactMedium` / `ImpactHeavy` / `Success` / `Warning` / `Error`）供宿主在事件处理中按需映射原生触觉反馈。
2. **触控热区硬约束**：所有交互控件严格遵守 `touch_metrics_for`——iOS 最小点击目标 `>= 44pt`，Android 最小点击目标 `>= 48dp`，且全量 `packages/mobile/*.blood` 均由单元测试断言 `st.frost == 0.0`、`st.hover_bg.is_none()` 与 `st.hover_border.is_none()`。
3. **平台惯例自适应（`MobilePlatform`）**：在统一 4 套 `StylePreset` 的前提下，仅在系统习惯处区分平台——导航标题对齐（iOS 居中 vs Android 起始对齐）、返回手势（iOS 左缘位移侧滑返回 vs Android 14+ 缩放至 0.90 的预测性返回预览）、操作表形态（iOS 分离取消卡 vs Android Material 底部图标列表）、开关与弹窗按钮排布。
4. **安全区、IME 与预测性返回**：页面通过 `safe_area_box` / `mobile_page` 自动避让状态栏、灵动岛/挖孔与底部指示条；底部输入栏通过 `ime_avoidance_spacer` 与 `MobileEnv.effective_bottom_inset()` 避让软键盘；边缘返回手势经 `NavStackState` + `PredictiveBackState` 驱动无副作用状态迁移。
5. **平板与折叠屏自适应（`FormFactor`）**：`form_factor_for(width, height)` 以最短边 `>= 600pt` 区分紧凑手机（`Phone`，含横屏手机）与常规平板/展开折叠屏（`Tablet`）；多栏工作区通过 `compute_tablet_split` / `TabletSplitSpec` 保持列宽精确守恒并在窄屏自动从 `ThreeColumn -> TwoColumn -> Single` 退化；折叠屏书本态通过 `foldable_hinge_split` 避开中央折痕区；平板浮层将手机底抽屉提升为限宽居中卡片或控件锚定 Popover。
6. **无副作用绘制契约**：`bloodlineui.mobile` 保持 `caps: []`，不在 `draw` 内调用宿主 FFI；软键盘请求、触觉反馈、生物识别、权限弹窗与系统分享均以强类型消息回传宿主（`studio_mobile.ios` / `studio_mobile.android`）。

## 网页端三层 Islands 交付纪律

`bloodlineui.web` 与 `apps/studio_web` 严格按交互复杂度分级交付客户端脚本，避免把整个应用拖入重型运行时：

| 层级 | 运行时成本 | 适用组件（共 76 项） |
|---|---|---|
| **Tier 0**（静态零 JS） | **0 B JS · 0 B WASM** | 15 项纯展示与语义结构（吸顶顶栏、编辑首屏、CTA 横带、特性网格/便当格/交替行、空工作区、客户评价、文章排版、页脚等） |
| **Tier 1**（`blood-tap`） | **~2.0 KB gz `blood-tap.min.js` · 0 B WASM** | 19 项轻量声明式交互（折叠侧栏/抽屉、多栏大菜单、命令复制、月/年定价切换、FAQ 手风琴、文档 TOC 滚动联动、阅读进度条、公告关闭、有限步引导、错误页 Request ID 复制等），通过 `v.tap(...)` / `data-bw-*` 零标记接线 |
| **Tier 2**（WASM Island） | **`blood-boot.min.js` + 零导入 WASM** | 42 项有状态交互应用（认证/MFA、URL 分页与分面筛选表、CRUD 抽屉/设置/RBAC/Webhook、收件箱/通知/确认弹窗、商品筛选/画廊/购物车/多步结账/预订/评论流等），经 SSR 直出首屏 HTML 后零标记水合 |

独立预览路由 `/preview/<route_slug>/` 严禁注入 Studio 控制脚本，由 `scripts/web_qa/verify_web.mjs` 在真实 Chromium 中强制校验每条路由的 `<script>` 与 `.wasm` 网络预算。

## 三端场景索引与验收边界

- **桌面端目录**：`docs/patterns/*.json`（6 组、39 类场景、136 种设计），由 `scripts/catalog.py --check` 校验唯一 ID、公开 `bloodlineui.desktop.*` API 存在性、示例文件与每类 3–5 种差异化变体，并生成 `docs/catalog.md`、`docs/catalog.json` 与 `apps/studio_desktop/catalog.blood`。
- **网页端目录**：`docs/web_catalog.json`（3 类别、21 类场景、76 种设计），由 `scripts/web_catalog.py --check` 校验公开 `bloodlineui.web.*` API 存在性与 Tier 分类并生成 `docs/web_catalog.md`。
- **原生移动端目录**：`docs/mobile_patterns/*.json`（6 大类、26 类场景、89 种设计；每族严格 3–5 种差异化变体，支持 Phone：80、支持 Tablet/Foldable：85），由 `scripts/mobile_catalog.py --check` 校验唯一 `mobile:*` slug、公开 `bloodlineui.mobile.*` API 存在性、双平台与双形态覆盖，并确定性生成 `docs/mobile_catalog.json`、`docs/mobile_catalog.md` 与 `apps/studio_mobile/catalog.blood`。
- **对比度真源**：`scripts/contrast.py` 直接扫描 `packages/core/theme.blood`，在三端共享的 10 套色板 × 33 组 = 330 组色对上强制校验 WCAG AA（>= 4.5∶1）与 AAA（>= 7.0∶1）。
