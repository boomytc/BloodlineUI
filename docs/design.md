# BloodlineUI 设计与交互准则

## 先判断用户的下一步

同一个对象可以对应多种任务。先判断这次操作会改变什么、结果能否撤回，以及哪些上下文需要保留，再选择布局和交互。

- **导航**　频繁切换的目的地常驻，临时命令靠近对象。切换工作模式时保留定位线索；命令面板、锚定菜单、右键菜单、级联子菜单、可调多栏分栏、四向抽屉与 Dock 工作区按任务层级浮出或展开。
- **表单**　标签常驻，错误和修正方法放在对应字段附近。区分即时设置和需要明确提交的草稿；筛选单选/多选标签下拉、日历与日期区间、24 小时时间、分段验证码、快捷键录制、多行编辑器、数值步进与 HSV 拾色器各自匹配真实输入约束。
- **数据**　用行浏览记录，用对齐的列比较属性，用可筛选/可调宽/可展开表格、分页窗口、折叠区块、原生 `v.list` 虚拟化列表/树、拖拽重排列表与多序列交互图表组织中大型集合。查看详情时保留当前选择。
- **反馈**　有可靠总量时显示进度。等待时间未知时给出当前动作和可用出口，使用 GPU 驱动的不确定进度条或真实加载骨架而不伪造百分比；非阻塞通知堆叠呈现并按上限收敛溢出计数，确认弹窗保持单层且不嵌套。
- **工作流**　按任务安排工具。时间定位靠近媒体，批量操作靠近选择范围，代码差异、结构化笔记、工作区状态栏、对话流、事件日志与运行终端各自具备强类型数据与事件契约，危险操作在执行前显示影响对象。

## 统一主题轴与 StylePreset 风格体系

`foundation.blood` 将主题状态收敛在一个 `Copy` 且 <= 64 字节的 `Theme` 结构体中：通过 `flags` 位标志紧凑编码四套全局视觉预设 `StylePreset`、布局方向（`THEME_RTL`）、动态效果偏好（`THEME_REDUCED_MOTION`）与高对比度开关（`THEME_HIGH_CONTRAST`），配合 `dark`、`locale`（`En` / `Zh`）和 `density`（`Compact` / `Default` / `Comfortable`）统一驱动全库 120 个设计。

| 维度 | 枚举 / 构造器 | 行为规则 |
|---|---|---|
| 视觉风格预设 | `StylePreset`：`Standard` / `LiquidGlass` / `Editorial` / `Elevated`（`theme_styled` / `Theme.with_style`） | 四套预设各自拥有独立且通过 WCAG AA 校验的亮/暗色板（与 2 套 AAA 高对比度色板合计 **10 套调色板 / 320 组色对**），并由 `page_backdrop_style`、`surface_style`、`preset_corners`、`preset_surface_radius`、`preset_popup_radius`、`preset_control_radius` 中心化解析。`Standard` 为中性冷灰 10pt/7pt 实体面；`LiquidGlass` 为冰川冷调纵向大气渐变画布（`page_backdrop_style`）+ 16pt/18pt `.Squircle`、`.Capsule` 胶囊、校准高光描边与浮层雾化玻璃；`Editorial` 为暖纸张/深浓缩咖啡底色 + 陶土红强调色、2pt 锐利圆角、1pt/1.5pt 建筑细线与零投影；`Elevated` 为内凹冷调画布 + 纯白抬升 14pt/16pt `.Squircle` 卡片、靛紫强调色与柔和多层实体投影。 |
| 控件密度 | `Density`：`Compact` / `Default` / `Comfortable`（`Theme.with_density`） | `control_metrics_for(size, density)` 将 `Sm` / `Md` / `Lg` 与三档密度组合步进高度、水平内距、字号、图标尺寸、间距与圆角（如 `Md` 依次为 30 / 36 / 40 点）。 |
| 布局方向 | `Theme.with_rtl` / `theme_direction` | 向原生 `ui.Style.direction` 传递 `.RightToLeft`，同步翻转侧栏缩进、折叠箭头方向、键盘左右漫游（`roving_horizontal`）与行内图标顺序。 |
| 减少动态效果 | `Theme.with_reduced_motion` / `motion_pref` | 映射为 `ui.MotionPref.Reduced`，关闭弹层位移/淡入、抑制弹簧过渡，并将 `progress_indeterminate` 降级为静止状态条。 |
| 高对比度 AAA | `theme_high_contrast`（>= 7.0∶1） | `Theme.effective_style()` 在 `is_high_contrast()` 为真时**强制降级为不透明 `Standard` 实体面**，自动关闭 `LiquidGlass` 半透明填充、`frost` 模糊与 `window_glass_knobs`，保证文本与语义色对比度不被底图稀释。 |

## Apple Liquid Glass 产品级材质准则

BloodlineUI 在 Blood 0.0.26 原生 Metal 光学管线上提供产品级液态玻璃原语，分为两种渲染路径并遵循严格的层次边界：

1. **光学原语与宿主接线**：
   - `glass_surface` / `glass_surface_style`（配置 `GlassSurfaceSpec`）：基础液态玻璃容器，依据明暗外观通过 `glass_rim_for` 分别校准线性 sRGB 高光、边缘光晕与折射参数。
   - `glass_bar`：导航栏或工具栏；挂载在浮层（`overlay: true`）时自动启用 `frosted: true`。
   - `glass_pill`：胶囊切换器、浮动状态簇或模式指示器（`.Capsule` + `.Pill`）。
   - `glass_sheet`：居中模态玻璃面板；因 Blood `QUAD_GLASS` 着色器复用四元投影通道绘制高光边缘，由外层透明 `.Squircle` 容器独立承担投影，内层负责 `frosted` 玻璃与 `Escape`/遮罩关闭。
   - `ActionStyle.Glass`：显式玻璃按钮变体，在高对比度模式下自动退化为描边实体按钮。
   - `window_glass_knobs(t, corner_radius, clear)`：供宿主调用 `Window.set_glass` 配置整窗原生材质；非 `LiquidGlass` 或高对比度下自动返回 `ui.GlassKnobs.off()`。
2. **`QUAD_GLASS` 与硬件 `frost` 预算分工**：
   - 常规面板、工具栏、胶囊与按钮仅使用 `QUAD_GLASS`（高光描边 + 半透明着色），不消耗硬件模糊槽位。
   - 实时背景模糊 `frost`（受 Blood 0.0.26 macOS-only `MAX_FROSTED = 8` 每帧上限约束）**仅允许在真浮层（`overlay: true && frosted: true`）启用**，覆盖命令面板、弹窗、抽屉、浮栏等瞬态顶层表面。
3. **禁止用于高密度正文与数据行**：
   - 液态玻璃仅用于结构性浮层、主导航栏、浮动胶囊与选中强调，**绝不施加在数据表格单元格、长列表正文行、代码差异行或密集表单字段背景上**，避免折射边缘与背景噪点干扰扫描效率。

## 基础控件与桌面原语

同一视图只突出一个主操作。确认危险动作时，`Danger` 占用这个位置。其他命令按使用频率与边界需求选用 `Secondary`、`Outline`、`Ghost` 或 `Glass`。用组内间距和组间留白表达关系，只在结构边界使用分隔线。

| 选择 | 使用方式 |
|---|---|
| 固定标题的动作 | `action` 与 `icon_button` 遵循同一 `ControlSize`（`Sm` / `Md` / `Lg`）与 `Density`，用同一几何边界表达正常、选中和禁用。选中时增加轮廓，禁用时保留可读的文字或图标。 |
| 两种标题的动作 | `action_pair` 按较宽的标题预留位置。保存期间由调用方同时传入等待标题和禁用状态。播放与暂停可以共用位置并保持可操作。 |
| 矢量图标与媒体 | `icon` 直接在原生画布绘制 44 种 `IconGlyph`，避免系统字体符号基线漂移；另提供 `system_icon` 与 `media_image`。 |
| 主题化交互原语 | 完整提供 `checkbox`（三态 `CheckState`）、`switch`、`radio_group`（含键盘漫游）、`slider`、`range_slider`、`segmented_control`、`toggle_group`、`badge`、`tag`（可移除胶囊）、`kbd`、`link`、`alert_banner`、`card` / `card_with_footer`、`empty_state`、`tooltip_box`、`hover_card`、`avatar` / `avatar_image` / `avatar_group`、`spinner`、`skeleton` / `skeleton_rows` 与 `status_line` / `status_line_quiet`（`StatusBarSpec`，单顶细线静谧状态栏）。 |
| 输入与校验 | `field_style` / `field_style_sized`（`FieldStyleSpec`，含 `borderless: true` 无边框嵌入式输入用于命令面板搜索条、浮动对话输入卡与内嵌终端行）保持 1 点边框宽度一致，按 `ControlSize` 与密度计算垂直内边距防止 `.Sm` 字符下行部裁切，空态占位文本自动采用 `t.muted` 语义色；焦点由原生控件呈现，错误仅切换异常色并由宿主给出具体说明。 |
| 可计量进度与等待 | `progress` 接收实际比例并向语义树提供只读范围。未知总量时使用 `progress_indeterminate`（GPU `Drift.Slide` / `Drift.Breathe`，减动效时退化为静止条）、`spinner` 或 `loading_skeleton`，绝不伪造百分比。 |
| 真浮层与弹窗 | `overlay_backdrop`（阻塞遮罩 + 点击遮罩与 `Escape` 关闭 + 前景吸收点击）与 `overlay_floating`（非阻塞浮层）配合 `overlay_surface_style` / `overlay_surface_unfrosted_style`（非雾化半透明玻璃，为 `tooltip_box` 与 `toast_stack` 保护每帧 `MAX_FROSTED = 8` 预算）/ `popup_surface_style` 服务命令面板、动作菜单、右键菜单（含 `context_menu_height` 分组高度裁剪）、级联子菜单、气泡面板、通知堆叠、四向抽屉（靠边直角 + `LiquidGlass` 8pt 浮片）与单层模态框（`modal_dialog` / `modal_dialog_overlay`），模态框不嵌套。 |

## 复合行视觉对齐与同心圆角纪律

当一行内同时承载主选择目标与次级图标操作（展开箭头、关闭按钮、行操作菜单、移除按钮）时，遵循统一几何规范：

- **单一外轮廓 + 同心内嵌目标**：外层复合行使用统一高度（如 `ROW_HEIGHT` 40 点）、统一背景/悬停与外圆角 `outer`，内嵌图标目标通过共享私有原语 `inset_icon_target` 绘制，尺寸收窄至 `outer_h - 2 * inset`，内圆角由 `preset_inset_radius(t, outer, inset)` 计算，消除按钮外挂灰块与基线高低差。
- **全库一致落点**：`file_row`（`document_strip` 与 `document_index`）、`hierarchy_index`、`dock_area` 标签栏、`tag` 移除按钮、`data_table_pro` 展开/行菜单按钮、`virtual_tree`、`alert_banner` 与 `sortable_list` 均按此规范统一对齐、全行悬停无嵌套内胶囊重影与 RTL 方向镜像；`sidebar_group` 与 `form_multi_combobox` 触发条则整行统一承担展开/收起交互，消除无效死点与内层双胶囊光晕。

## 无头状态机、虚拟化与独立工作流组件

- **纯无头状态机与几何辅助（`roving.blood`）**：不依赖 `ui.View`，可供调用方与单元测试直接复验：
  - 键盘漫游：`roving_first`、`roving_last`、`roving_next`、`roving_prev`、`roving_horizontal`（自动感知 RTL）、`roving_grid_step`（二维网格跳过禁用项）。
  - 菜单与集合辅助：`safe_triangle_contains`（级联子菜单对角悬停安全区）、`toast_visible_count` / `toast_overflow_count`、`id_set_contains` / `id_set_toggle` / `id_set_toggle_exclusive`（无 64 位位掩码上限的开放集合）、`reorder_move_index`。
- **原生 `v.list` 虚拟化与缓存（`data.blood`）**：`virtual_list`、`virtual_table`、`virtual_tree` 直接构建于 Blood 原生 `v.list` 窗口化原语（`vlist_from_count`、`vlist_from_rows`）及 `memo_col` 子树缓存之上，稳定承载数百至上千行记录与树节点，配合粘性分组头与键盘漫游。
- **独立强类型工作流组件（`workflows.blood`）**：在保留通用 `workflow(FlowDesign, ...)` 入口的同时，提供独立语义化结构与事件枚举的专项组件：`diff_viewer` 与 `diff_viewer_review`（统一/双栏对比、3 列全高细线分割、34pt 行号槽、文件折叠与变更块 `Copy`/`Accept`/`Reject` 静谧操作）、`rich_notes`（3pt 左强调条提示块与软边框代码块/表格）、`workspace_bar`（基于 `status_line_quiet` 的顶细线分支/同步点/按需着色 `0E`/`0W` 诊断栏）、`dialogue_stream`（右对齐用户气泡 + 附件芯片、无边框助手 Markdown 正文、可折叠 `DialogueStep` 思考/工具步骤、单细线 `DialogueChange` 变更审阅胶囊与带 `composer_pills` 及圆形 Send↔Stop 按钮的浮动输入卡）、`log_stream`（等高 `.Sm` 分段筛选与带搜索图标输入条、6px 语义圆点、等宽列与 `Copy`/`Clear`）、`terminal_console`（统一单框命令卡片、退出码与耗时、嵌入式 `$` 提示符与 `Copy`/`Rerun`/`Clear`/`Stop`）。
- **静谧桌面铬与实时交互（`navigation.blood`、`sidebar.blood`）**：`Standard`/`Elevated` 下路由项、文档标签与 `dock_area` 激活态统一采用无边框柔色胶囊（仅 `Editorial` 与 `AAA` 保留 1pt 强调描边）；`dock_area` 合并为单外框共享 1px 细线分割并消除玻璃叠玻璃；`resizable_split` / `resizable_multi_split` 采用 8pt 隐形命中区 + 全高 1px 细线并支持 `.Move` 连续实时拖拽；`command_palette` 顶部搜索栏改为 `borderless: true` 齐平嵌入并附 28pt 底部结果计数与按键提示栏；`sidebar.blood` 新增 `sidebar_item_rich`（状态点、未读计数胶囊、右对齐相对时间戳）与 `sidebar_section_label`（11.5pt 静谧分组标题 + 可选右对齐图标动作）。

## Studio 中的浏览与试用

宽窗（>= 960 点）侧栏将每个大类标题（`sidebar_group`）统一为单一 40 点整行点击展开/收起按钮（点击图标、标题、留白或箭头均即时展开或收起，无内嵌双胶囊边界）；焦点位于分组头时，LTR 下按右箭头展开、左箭头收起（RTL 下自动镜像）。在目录视图下展开某一分类会同步切换右侧目录至该分类；在具体示例页展开或收起任意分组均保留当前示例与草稿状态，点击顶部 `BloodlineUI` 品牌标识（或窄窗顶栏品牌）可随时返回目录。Studio 外壳与当前 `StylePreset` 完全同步：根背景统一使用 `page_backdrop_style`，`LiquidGlass` 下宽窗侧栏以 12 点外边距悬浮于渐变画布之上（16 点 `.Squircle` 玻璃面、移除通高分割线）且激活页签呈胶囊玻璃态，`Elevated` 下侧栏带柔和阴影分层且激活页签呈柔色抬升胶囊，`Editorial` 下保持 1 点建筑细线与陶土红框选，`Standard` 下呈现克制原生边栏与下划线页签。窄窗（< 960 点）切换为同风格顶部大类导航与设置浮层。目录按场景族排成一至三列并按行对齐底边（`h: .Fill`），滚动区顶部呈现 12 点淡出边缘（`scroll_fade_top`）。

- **快速跳转与快捷命令**：按 `Cmd+K` 或点击侧栏/顶栏的 **Jump to pattern / 快速跳转设计** 打开基于 `command_palette_frosted` 的真浮层搜索面板，顶部置顶 Studio 快捷命令（明暗外观切换、4 套视觉风格预设、控件密度循环、EN/中文语言切换），下方支持按中英文设计名、场景族或大类实时筛选全部 120 个设计，按 `Escape`、再次按 `Cmd+K` 或点击遮罩关闭。
- **静谧单行底栏与无遮暗实时预览设置浮层**：宽窗侧栏底部收敛为单行无边框工具条（左侧当前 `Style` 风格触发条 + 紧凑明暗图标按钮 + `中文/EN` 切换胶囊），点击风格入口在透明点击捕获层之上弹出 `Display & Accessibility` 浮层——不压暗主画布，让风格、密度与 `AAA` 切换在全亮度下即时预览；窄窗通过顶栏齿轮按钮打开同一浮层。切换任何设置均保留当前演示输入。
- **命令行直达与无头截图**：Studio 支持 `--style`、`--high-contrast`、`--density`、`--rtl`、`--reduced-motion`、`--lang`、`--dark`、`--scene`、`--list-scenes`、`--width` / `--height`、`--snap`、`--activate` / `--click` / `--input` / `--then`，既可交互试用，也可确定性地生成原生 Metal 截图。

## 可复用的布局约束

| 使用场景 | 公开接口与尺寸（逻辑点） |
|---|---|
| 相关控件、工具条、内容区 | `SPACE_XS / SM / MD / LG / XL` 依次为 4、8、12、16、24。相邻操作用 4 或 8，区块间用 16 或 24。 |
| 文字层级 | `META_SIZE` 13、`BODY_SIZE` 14、`SECTION_SIZE` 17、`TITLE_SIZE` 24、`METRIC_SIZE` 28。选中时保持字重和列宽不变；比例字体截断使用字素安全的 `text_fit`。 |
| 控件密度与预设圆角 | `ControlSize` × `Density` 由 `control_metrics_for` 统一驱动；外圆角与同心内圆角由 `preset_surface_radius`、`preset_popup_radius`、`preset_control_radius`、`preset_inset_radius` 统一解析。 |
| 记录和卡片 | `ROW_HEIGHT` 40 作为单行最小高度，`CONTROL_INSET` 12 用于表头与各行，`surface` / `surface_style` 用于独立内容面。 |
| 浮层与桌面组合 | `overlay_backdrop` / `overlay_floating` / `glass_sheet` / `popup_surface_style` 统一真浮层表面；`resizable_split`、`resizable_multi_split`、`dock_area`、`drawer_sheet`、`data_table` / `data_table_pro` 与工作流组件在窄窗下自动切换紧凑布局。 |
| 多级导航 | 宿主传入 `SidebarGroup { current, expanded }`，由 `sidebar_group` 整行统一分发折叠/展开消息（`move toggle: Msg`），用 `sidebar_item` / `sidebar_item_rich`（`SidebarItemMeta`）与 `sidebar_section_label`（`SidebarSectionAction`）构建可换行项目或 AI-IDE 线程列表，展开箭头与缩进自动适配 RTL。 |
| 读数与状态 | `number` 使用等宽数字和右对齐。核验成功、待处理风险、冲突分别使用 `success`、`warning`、`danger`（及对应 `*_soft` 底色）并保留状态文字。 |

## 状态与场景索引

组件在绘制时读取调用方提供的状态，通过稳定 ID 和语义消息交互，组件包 `caps` 为空。宿主负责异步任务、授权、持久化和真实错误。Studio 只改变本地演示状态，不执行文件删除、模型调用或外部命令。

场景清单位于 `docs/patterns/*.json`（共 **34 类场景、120 种设计**）。`scripts/catalog.py` 校验唯一 ID、公开 API 存在性、示例文件与每类 3–5 种有明确使用条件或行为差异的设计，并生成 `docs/catalog.md`、`docs/catalog.json` 与 `gallery/catalog.blood`。
