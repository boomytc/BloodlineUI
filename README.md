# BloodlineUI

An independent native design system for Blood desktop apps. 34 interaction scenarios, 120 purpose-built designs, 4 unified visual style presets (including Apple Liquid Glass), light/dark and WCAG AAA high-contrast palettes, density/RTL/reduced-motion controls, bilingual (`en`/`zh`) copy, and a native interactive component studio. MIT licensed.

BloodlineUI 是面向桌面应用的原创 Blood 原生设计系统。使用 Blood 0.0.26 官方标准 UI API 构建，不依赖 WebView、前端框架或第三方组件库。

## 启动组件工作室 / Run the studio

Prerequisites: [Blood 0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26), Python 3 and native UI build tools for the platform. The verified host is macOS arm64.

```sh
git clone https://github.com/boomytc/BloodlineUI.git
cd BloodlineUI
./start.sh
./start.sh --list-scenes
mkdir -p artifacts
./start.sh --scene pattern:feedback-counter --dark --snap artifacts/counter.png
./start.sh --scene pattern:nav-dock-area --style glass --lang zh --density compact
./start.sh --scene pattern:data-table-pro --high-contrast --rtl --reduced-motion
```

常用 CLI 标志：
- `--style <standard|glass|editorial|elevated>`：切换四套全局视觉风格预设（支持 `liquid-glass` / `liquidglass` 别名）
- `--dark` / `--high-contrast`：深色外观与 WCAG AAA 高对比度（启用高对比度时自动降级为实体面）
- `--density <compact|default|comfortable>`：全局控件密度
- `--rtl` / `--reduced-motion` / `--lang <en|zh>`：从右到左布局、减少动态效果、界面语言
- `--scene <slug>` / `--list-scenes` / `--width <pt>` / `--height <pt>` / `--snap <path.png>`：直达设计、列出全部 120 个场景或离线 Metal 截图

启动脚本和示例清单都从 `workspace.blood` 读取版本。按发布页的 SHA-256 校验后，将完整工具链解压到 `.blood/toolchains/0.0.26/` 或 `~/.local/share/blood-toolchains/0.0.26/`。脚本优先使用显式指定的 `BLOOD=/absolute/path/blood`，其次查找项目目录，再查找用户目录。两个启动入口均在构建前执行 `blood pkg fetch`，按各自的锁文件获取并核验依赖。首次运行需要访问 GitHub 或已准备好的依赖缓存。

`./start.sh` 和 `./scripts/before.sh` 均隔离外部工具链、标准库、包缓存、对象缓存和数据库覆盖。Studio 在 `${XDG_CACHE_HOME:-$HOME/.cache}/bloodlineui-native-0.0.26/` 下分别使用 `cache` 和 `store`。历史对照使用 0.0.24 专属包缓存和临时构建目录。要验证冷启动，可将 `XDG_CACHE_HOME` 指向工作区外的全新绝对路径，首次启动后再用 `BLOOD_OFFLINE=1` 复跑。

主题、示例状态、数据与回调由调用方持有。组件不自行进行文件、模型、网络或终端操作。这些能力由宿主应用明确接线。

## 同一场景对照

在包含本地提交 `464f64e` 的仓库中，依次运行以下命令。旧版仍需 Blood 0.0.24，可用 `BLOOD_BEFORE=/absolute/path/to/0.0.24/blood` 单独指定。关闭旧版后即可打开新版。也可以给两条命令传入相同的 `--width 640` 或 `--dark`。

```sh
./scripts/before.sh --scene pattern:data-record-columns
./start.sh --scene pattern:data-record-columns
```

旧版通过 `git archive` 从本地提交构建，临时源码和构建缓存随进程退出清理。新版在 960 点起显示固定侧栏，点击大类进入目录，点击右侧同心内嵌箭头独立展开或收起；也可按 `Cmd+K` 或点击搜索入口打开快速跳转命令面板，按中英文名称或分组直达任意设计。当前分组收起后，点击高亮父项可重新显示当前示例。可切换到 `pattern:data-history-trend` 选取折线上的一天，或到 `pattern:flow-active-queue` 取消、重试并核验输出名。[布局与复验记录](docs/grid.md)

## 使用组件

`packages/kit`（包名 `bloodlineui`）是可独立消费的 Git 包，`gallery`（包名 `studio`）是组件工作室，并非运行时依赖。组件包提供：

- **基础令牌与风格体系**（`foundation.blood`）：64 字节 `Copy` `Theme`、4 套拥有独立 WCAG AA 调色板与光学语义的 `StylePreset`（`Standard` / `LiquidGlass` / `Editorial` / `Elevated`，含 `page_backdrop_style` 与支持 `borderless: true` 的 `field_style_sized`）、`theme_high_contrast`（WCAG AAA 自动降级实体面，10 套色板 / 320 组色对全检）、`Density`、`RTL`、`MotionPref`、`Locale`、`ControlSize` 尺寸阶梯、产品级 Apple 液态玻璃原语（`glass_surface`、`glass_bar`、`glass_pill`、`glass_sheet`、`ActionStyle.Glass`、`window_glass_knobs`）与真浮层容器（`overlay_backdrop`、`overlay_floating`、`overlay_surface_unfrosted_style`、`overlay_glass_shadow_style`）。
- **矢量图标与主题化基础原语**（`primitives.blood`、`sidebar.blood`）：46 种画布原生矢量 `IconGlyph`、`system_icon`、`media_image`、`icon_button`、`checkbox`、`switch`、`radio_group`、`slider`、`range_slider`、`segmented_control`、`toggle_group`、`badge`、`tag`、`kbd`、`link`、`alert_banner`、`card`、`empty_state`、`tooltip_box`、`hover_card`、`avatar` / `avatar_group`、`spinner`、`skeleton`、`status_line` / `status_line_quiet` 与 `sidebar_group` / `sidebar_item` / `sidebar_item_rich` / `sidebar_section_label`。
- **无头状态机与几何辅助**（`roving.blood`）：键盘漫游（1D/RTL/2D 网格）、子菜单对角悬停安全三角、通知溢出计数与无位宽限制 ID 集合操作。
- **34 类场景、120 种设计**：覆盖导航与真弹层（`navigation.blood`，含四向抽屉、带 `context_menu_height` 的右键菜单、级联子菜单、支持 `.Move` 连续实时拖拽的多栏分栏、单外框细线 `dock_area` 与无边框搜索 `command_palette`）、表单与富输入（`forms.blood`，含多行编辑器、数值输入、多选标签下拉、日期区间/时间与 HSV 拾色器）、数据与原生 `v.list` 虚拟化（`data.blood`，含 `data_table_pro`、`virtual_list` / `virtual_table` / `virtual_tree`、`sortable_list`、`chart_view`）、分层反馈（`feedback.blood`）以及独立强类型工作流组件（`workflows.blood`，含 `diff_viewer` / `diff_viewer_review`、`rich_notes`、`workspace_bar`、`dialogue_stream`、`log_stream`、`terminal_console`）。

部分组合输入与交互回调的泛型组件（如 `form_advanced_search`、`command_palette`、`form_combobox`、`data_table`、`data_table_pro`、`virtual_list`、`dock_area` 等）要求调用方消息类型满足 `std.Storable`（按签名需要可含 `std.Clone`）。组件包的 `caps` 为空，Studio 只声明 `.Env` 和 `.Stdio`，原生窗口由 `ui.WindowHost` 提供。

先将下方示例保存为独立应用目录中的 `main.blood`。在该目录中指定 Blood 0.0.26 编译器并构建应用。

```sh
unset BLOOD_TOOLCHAIN BLOOD_STD_STORE BLOOD_OBJ_CACHE BLOOD_PKG_CACHE
export BLOOD=/absolute/path/to/0.0.26/blood
python3 /absolute/path/BloodlineUI/scripts/manifest.py sample > package.blood
state="$(mktemp -d)"
export BLOOD_DB="$state/store" BLOOD_CACHE_DIR="$state/cache"
"$BLOOD" pkg lock
"$BLOOD" load .
"$BLOOD" check
"$BLOOD" lint
"$BLOOD" build -o demo
```

默认使用本地 Git URI 和当前 `HEAD`，不包含未提交的改动。只在确认该提交已推送后，才为 `manifest.py` 添加 `--public` 来使用 GitHub 来源。

```blood
namespace sample

@derive(Copy)
priv enum Msg { Save }

@derive(Copy)
priv struct Model { saved: bool = false }

priv fn draw(s: Model, mut v: ui.View<Msg>) {
    let t = bloodlineui.theme_styled(false, .Standard)
    v.col("editor", ui.Box { pad: ui.Insets.all(24.0), gap: 12.0 }) { mut v =>
        bloodlineui.heading(mut v, "title", "Document", t, 24.0)
        bloodlineui.action_pair(mut v, "save", ["Save draft", "Saved"], s.saved,
            t, bloodlineui.Action { kind: .Primary, disabled: s.saved }, .Save)
    }
}

priv fn on(mut s: Model, move _msg: Msg, mut _cmds: ui.Cmds<Msg>) {
    s.saved = true
}

pub fn main() -> u8 {
    provide { ui.WindowHost } { ui.app.run("Sample", 540.0, 360.0, Model {}, draw, on) }
}
```

## 验证命令 / Verification

在 macOS arm64、Blood 0.0.26 上当前实测基线：

```sh
python3 scripts/catalog.py --check          # 34 scenarios, 120 distinct designs
python3 scripts/contrast.py                 # 10 palettes × 32 pairs = 320 WCAG pairs pass
blood lint packages/kit gallery             # 0 lint findings
blood test bloodlineui && blood test studio # 104 + 18 = 122 headless tests pass
./start.sh --build-only                     # build/bloodlineui-studio
python3 scripts/interactions.py             # 103 / 103 native interaction probes pass
python3 scripts/verify.py                   # 276 / 276 headless Metal PNG captures pass
```

## 文档索引

- [组件场景目录](docs/catalog.md)（[JSON](docs/catalog.json)）
- [设计与交互准则](docs/design.md)
- [本地验收记录](docs/acceptance.md)
- [机器可读索引（llms.txt）](docs/llms.txt)

Blood 仍处于早期阶段；本库首先在 macOS arm64 原生渲染及无头场景验证，其他平台及前台系统服务不作未经实测的承诺。源代码以 MIT 许可公开；依赖保留各自许可。
