# BloodlineUI

An independent native design system for Blood desktop apps. 30 interaction scenarios, 103 purpose-built designs, light and dark appearance, and a native interactive component studio. MIT licensed.

BloodlineUI 是面向桌面应用的原创 Blood 原生设计系统。使用 Blood 0.0.26 官方标准 UI API 构建，不依赖 WebView、前端框架或第三方组件库。

## 启动组件工作室 / Run the studio

Prerequisites: [Blood 0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26), Python 3 and native UI build tools for the platform. The verified host is macOS.

```sh
git clone https://github.com/boomytc/BloodlineUI.git
cd BloodlineUI
./start.sh
./start.sh --list-scenes
mkdir -p artifacts
./start.sh --scene pattern:feedback-counter --dark --snap artifacts/counter.png
```

启动脚本和示例清单都从 `workspace.blood` 读取版本。按发布页的 SHA-256 校验后，将完整工具链解压到 `.blood/toolchains/0.0.26/` 或 `~/.local/share/blood-toolchains/0.0.26/`。脚本优先使用显式指定的 `BLOOD=/absolute/path/blood`，其次查找项目目录，再查找用户目录。两个启动入口均在构建前执行 `blood pkg fetch`，按各自的锁文件获取并核验依赖。首次运行需要访问 GitHub 或已准备好的依赖缓存。

`./start.sh` 和 `./scripts/before.sh` 均隔离外部工具链、标准库、包缓存、对象缓存和数据库覆盖。Studio 在 `${XDG_CACHE_HOME:-$HOME/.cache}/bloodlineui-native-0.0.26/` 下分别使用 `cache` 和 `store`。历史对照使用 0.0.24 专属包缓存和临时构建目录。要验证冷启动，可将 `XDG_CACHE_HOME` 指向工作区外的全新绝对路径，首次启动后再用 `BLOOD_OFFLINE=1` 复跑。

主题、示例状态、数据与回调由调用方持有。组件不自行进行文件、模型、网络或终端操作。这些能力由宿主应用明确接线。

## 同一场景对照

在包含本地提交 `464f64e` 的仓库中，依次运行以下命令。旧版仍需 Blood 0.0.24，可用 `BLOOD_BEFORE=/absolute/path/to/0.0.24/blood` 单独指定。关闭旧版后即可打开新版。也可以给两条命令传入相同的 `--width 640` 或 `--dark`。

```sh
./scripts/before.sh --scene pattern:data-record-columns
./start.sh --scene pattern:data-record-columns
```

旧版通过 `git archive` 从本地提交构建，临时源码和构建缓存随进程退出清理。新版在 960 点起显示固定侧栏，点击大类进入目录，点击右侧箭头独立展开或收起；也可按 `Cmd+K` 或点击搜索入口打开快速跳转命令面板，按名称或分组直达任意设计。当前分组收起后，点击高亮父项可重新显示当前示例。可切换到 `pattern:data-history-trend` 选取折线上的一天，或到 `pattern:flow-active-queue` 取消、重试并核验输出名。[布局与复验记录](docs/grid.md)

## 使用组件

`packages/kit` 是可独立消费的 Git 包，`gallery` 是组件工作室，并非运行时依赖。组件包提供基础令牌（`Theme` 语义软底色、`ControlSize` 统一尺寸阶梯、`popup_surface_style`）、原生矢量图标（`IconGlyph`、`icon`、`icon_button`）、桌面基础件（`badge`、`kbd`、`avatar`、`avatar_group`、`spinner`、`skeleton`、`toggle_group`、`status_line`）以及覆盖导航与弹层、表单与结构化输入、数据表格与折叠、分层反馈及专业工作流的 30 类场景组件。参照各公开函数、目录及画廊效果选择合适的组件组合，通过场景语义选择不同交互设计，而不是靠装饰风格决定。

部分组合输入与交互回调的泛型组件（如 `form_advanced_search`、`command_palette`、`form_combobox`、`data_table`、`pagination` 等）要求调用方消息类型满足 `std.Storable`（按签名需要可含 `std.Clone`）。组件包的 `caps` 为空，Studio 只声明 `.Env` 和 `.Stdio`，原生窗口由 `ui.WindowHost` 提供。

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
    let t = bloodlineui.theme(false)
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

- [组件场景目录](docs/catalog.md)（[JSON](docs/catalog.json)）
- [设计与交互准则](docs/design.md)
- [本地验收记录](docs/acceptance.md)

Blood 仍处于早期阶段；本库首先在 macOS 原生渲染及独立调用场景验证，其他平台不作未经实测的承诺。源代码以 MIT 许可公开；依赖保留各自许可。
