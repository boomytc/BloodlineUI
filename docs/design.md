# BloodlineUI 双端设计与交互准则

## 双端职责划分：共享核心，两端原生

BloodlineUI 围绕一份零依赖共享核心（`packages/core`，包名 `bloodlineui.core`）构建两套彼此独立、尊重各自平台惯例的组件库：

- **共享核心（`packages/core` / `bloodlineui.core`）**：仅包含纯数据、设计令牌、10 套 WCAG 色板（320 组色对）、控件度量、圆角计算、本地化文案、键盘漫游与几何状态机（`roving.blood`）、表单校验与日历/时间/数值/颜色计算（`forms.blood`）、分页窗口/手风琴/表格/Toast/分栏/Diff/Markdown/日志纯逻辑（`logic.blood`）。`caps: []`，零 `ui` / DOM / FFI 依赖，原生与 `wasm32` 共用同一套实现。
- **桌面端（`packages/desktop` / `bloodlineui.desktop`）**：基于 Blood 0.0.26 官方 `ui` / `ui.tokens` / `motion` 的原生桌面组件库（**6 大类、39 类场景、136 种设计**）。聚焦原生桌面工作流与操作系统能力（`ui.MenuNode` 应用菜单栏、一体化标题栏、多窗口切换与浮动面板、后台伴随浮窗、显示缩放与防录屏隐私、原生偏好设置与钥匙串、原生文件面板与剪贴板桥接、专业属性检查器、可拖拽数值矩阵、系统通知与程序坞角标），移除偏网页模式（如验证码格、页码分页栏、产品漫游引导、HTTP 骨架屏，相关纯算法保留于 `bloodlineui.core` 供网页端使用）。
- **网页端（`packages/web` / `bloodlineui.web` + `packages/web_runtime`）**：从零按真实网页产品场景设计（**3 大产品类别、21 类场景、76 种设计**），运行于自实现的 `web_runtime` DOM + CSS / SSR / SSG / 三层 Islands WASM 引擎之上，涵盖登录后应用/SaaS、内容/营销/文档、交易/消费三类场景，而非桌面组件的换皮。

## 先判断用户的下一步

同一个对象可以对应多种任务。先判断这次操作会改变什么、结果能否撤回，以及哪些上下文需要保留，再选择布局和交互。

- **桌面导航与窗口**：频繁切换的目的地常驻，临时命令靠近对象；应用菜单、命令面板、锚定/右键/级联菜单、可调多栏分栏、四向抽屉、Dock 工作区与多窗口切换器按任务层级展开。
- **表单与输入**：标签常驻，错误和修正方法放在对应字段附近。区分即时设置和需明确提交的草稿；桌面端提供原生文件/目录路径选择器（`form_path_picker`），网页端提供账号登录、MFA 验证码、魔法链接与侧滑 CRUD 表单。
- **数据与集合**：桌面端以原生 `v.list` 虚拟化列表/表/树与 7 层深度表格（`data_table_pro`）承载中大型本地集合；网页端以 URL 同步分页表格、分面筛选批量操作条及移动端表格转卡片适配浏览器与深链分享。
- **反馈与打断**：有可靠总量时显示进度；未知总量时使用确定动作出口，绝不伪造百分比。桌面端提供非阻塞 HUD 浮层提示框（`hud_bezel`）与 OS 通知/程序坞角标桥接；网页端提供可关闭系统公告条、骨架加载、404/错误恢复页与单层危险确认弹窗。模态框在双端均严禁嵌套。
- **工作流与产品场景**：桌面端覆盖媒体时间线、批处理队列、AI 协作对话、终端/日志、差异审阅与富笔记；网页端覆盖营销首屏、特性便当格、定价切换、文档目录与代码复制、商品网格分面筛选、侧滑购物车与多步结账。

## 统一主题轴与 StylePreset 风格体系

`packages/core/theme.blood` 将主题状态收敛在一个 `Copy` 且 `<= 64` 字节的 `Theme` 结构体中：通过 `flags` 位标志紧凑编码四套全局视觉预设 `StylePreset`、布局方向（`THEME_RTL`）、动态效果偏好（`THEME_REDUCED_MOTION`）与高对比度开关（`THEME_HIGH_CONTRAST`），配合 `dark`、`locale`（`En` / `Zh`）与 `density`（`Compact` / `Default` / `Comfortable`）作为双端唯一真源。

| 维度 | 桌面端映射（`bloodlineui.desktop`） | 网页端映射（`bloodlineui.web`） |
|---|---|---|
| 视觉风格预设 | `Standard` / `LiquidGlass` / `Editorial` / `Elevated`，通过 `page_backdrop_style`、`surface_style`、`preset_corners`、`glass_rim_for`、`window_glass_knobs` 解析。 | `tokens_css.blood` 从 `bloodlineui.core` 确定性生成 `--bl-*` CSS 自定义属性，由 `data-bl-style` 驱动；`LiquidGlass` 使用 `backdrop-filter: blur() saturate()` + 半透明高光边框。 |
| 明暗与 AAA 高对比度 | `Theme.effective_style()` 在 `is_high_contrast()` 时强制降级为不透明 `Standard`（禁用半透明、`frost` 与 `window_glass_knobs`）；10 套色板 / 320 组色对经 `scripts/contrast.py` 校验。 | `data-bl-theme="auto|light|dark"` + `@media (prefers-color-scheme: dark)`；`data-bl-contrast="high"`、`@media (prefers-contrast: more)`、`forced-colors: active` 与 `prefers-reduced-transparency: reduce` 均自动强制 `backdrop-filter: none !important` 回退至不透明实色面。 |
| 控件密度 | `control_metrics_for(size, density)` 步进高度（`Md` 为 30 / 36 / 40 pt）、内距、字号与圆角。 | `data-bl-density="compact|default|comfortable"` 同步驱动 `--bl-control-h-*`、`--bl-control-px-*` 与 `--bl-space-*`。 |
| 布局方向（RTL） | `theme_direction(t)` 传递 `ui.Direction.RightToLeft`，`roving_horizontal` 自动镜像键盘方向。 | `dir="rtl"` + 100% CSS 逻辑属性（`padding-inline`、`margin-inline`、`inset-inline`、`border-inline-start`）+ `.bl-icon-flip`。 |
| 减少动态效果 | `motion_pref(t)` 映射为 `ui.MotionPref.Reduced`，抑制弹簧与位移过渡。 | `data-bl-motion="reduced"` + `@media (prefers-reduced-motion: reduce)` 将过渡时长收敛为 `0ms` 并停止非必要动画。 |

## 桌面端 Apple Liquid Glass 与静谧铬准则

1. **硬件光学分工**：常规面板、工具栏、胶囊与玻璃按钮使用无帧上限的 `QUAD_GLASS`（高光描边 + 半透明着色）；实时背景模糊 `frost`（Blood 0.0.26 macOS-only `MAX_FROSTED = 8`/帧）**仅限瞬态真浮层（`overlay: true && frosted: true`）**，通知与提示框使用 `overlay_surface_unfrosted_style` 保护模糊槽位；密集正文、表格单元与代码差异行绝不使用玻璃材质。
2. **复合行同心圆角与整行热区**：外层复合行采用统一外轮廓与悬停态（消除双胶囊嵌套重影），内嵌次级图标目标通过 `preset_inset_radius(t, outer, inset)` 计算同心内圆角；`sidebar_group` 与 `form_multi_combobox` 触发条整行承担展开/收起热区。
3. **无副作用绘制契约**：桌面专属组件（`app_menu_bar`、`unified_titlebar`、`window_switcher`、`floating_palette`、`accessory_popover`、`display_controls`、`preferences_*`、`credential_vault`、`file_intake_zone`、`export_destination_sheet`、`clipboard_tray`、`recent_documents`、`property_inspector`、`transform_matrix`、`os_notification_bridge`）均保持 `caps: []` 与纯绘制，通过强类型事件枚举向宿主发出 `ui.desktop.Host` / `CredentialHost` / `ui.Window` / `ui.app.Runner` 意图。

## 网页端三层 Islands 交付纪律

`bloodlineui.web` 与 `apps/studio_web` 严格按交互复杂度分级交付客户端脚本，避免把整个应用拖入重型运行时：

| 层级 | 运行时成本 | 适用组件（共 76 项） |
|---|---|---|
| **Tier 0**（静态零 JS） | **0 B JS · 0 B WASM** | 15 项纯展示与语义结构（吸顶顶栏、编辑首屏、CTA 横带、特性网格/便当格/交替行、空工作区、客户评价、文章排版、页脚等） |
| **Tier 1**（`blood-tap`） | **1.4 KB `blood-tap.min.js` · 0 B WASM** | 19 项轻量声明式交互（折叠侧栏/抽屉、多栏大菜单、命令复制、月/年定价切换、FAQ 手风琴、公告关闭、有限步引导、错误页 Request ID 复制等），通过 `v.tap(...)` 零标记接线 |
| **Tier 2**（WASM Island） | **`blood-boot.min.js` + 零导入 WASM** | 42 项有状态交互应用（认证/MFA、URL 分页与分面筛选表、CRUD 抽屉/设置/RBAC/Webhook、收件箱/通知/确认弹窗、商品筛选/画廊/购物车/多步结账/预订/评论流等），经 SSR 直出首屏 HTML 后零标记水合 |

独立预览路由 `/preview/<route_slug>/` 严禁注入 Studio 控制脚本，由 `scripts/web_qa/verify_web.mjs` 在真实 Chromium 中强制校验每条路由的 `<script>` 与 `.wasm` 网络预算。

## 场景索引与验收边界

- **桌面端目录**：`docs/patterns/*.json`（6 组、39 类场景、136 种设计），由 `scripts/catalog.py` 校验唯一 ID、公开 `bloodlineui.desktop.*` API 存在性、示例文件与每类 3–5 种差异化变体，并生成 `docs/catalog.md`、`docs/catalog.json` 与 `apps/studio_desktop/catalog.blood`。
- **网页端目录**：`docs/web_catalog.json`（3 类别、21 类场景、76 种设计），由 `scripts/web_catalog.py` 校验公开 `bloodlineui.web.*` API 存在性与 Tier 分类并生成 `docs/web_catalog.md`。
- **对比度真源**：`scripts/contrast.py` 直接扫描 `packages/core/theme.blood`，在双端共享的 10 套色板 × 32 组 = 320 组色对上强制校验 WCAG AA（>= 4.5∶1）与 AAA（>= 7.0∶1）。
