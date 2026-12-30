# BloodlineUI

An independent dual-client design system written in Blood 0.0.26 for **native Desktop** (`bloodlineui.desktop` — 6 groups, 39 interaction families, 136 native designs) and **Web** (`bloodlineui.web` — 3 product categories, 21 families, 76 web designs across 3-tier Islands), sharing a zero-dependency pure core (`bloodlineui.core`) with 4 unified visual style presets (including Apple Liquid Glass), 10 WCAG-verified AA/AAA palettes (320 contrast pairs), density/RTL/reduced-motion controls, and bilingual (`en`/`zh`) copy. MIT licensed.

BloodlineUI 是面向桌面端与网页端的原创 Blood 双端设计系统：桌面端基于 Blood 0.0.26 官方标准 `ui` 原生 API 构建（零 WebView），网页端基于仓库内自实现的 `web_runtime`（DOM + CSS / SSR / SSG / 三层 Islands WASM 运行时）构建，零外部 UI 框架依赖。

## 仓库架构 / Workspace Architecture

```
packages/core/         bloodlineui.core      纯数据、主题令牌、WCAG 色板、度量、漫游焦点与校验（caps: [], native + wasm32）
packages/desktop/      bloodlineui.desktop   原生桌面 ui.View 原语与 39 类 / 136 项桌面设计（含桌面专属菜单/窗口/偏好/IO/检查器）
packages/web_runtime/  web_runtime{,.slots,.http,.dev,.build} + js/
                                             自实现无依赖 Blood Web 运行时（MIT 署名参考 anomalyco/blood-web）
packages/web/          bloodlineui.web       语义 HTML + --bl-* CSS 变量与 21 类 / 76 项网页设计（Tier 0/1/2）
apps/studio_desktop/   studio                原生桌面组件工作室（./start.sh）
apps/studio_web/       studio_web{,.wasm,.build}
                                             SSG + WASM Islands 网页版组件工作室（./start_web.sh）
scripts/               catalog / web_catalog / contrast / interactions / verify / web_qa (Playwright 仅开发期验收)
```

## 启动桌面工作室 / Run Desktop Studio

Prerequisites: [Blood 0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26), Python 3 and native UI build tools for the platform. The verified host is macOS arm64.

```sh
git clone https://github.com/boomytc/BloodlineUI.git
cd BloodlineUI
./start.sh
./start.sh --list-scenes
mkdir -p artifacts
./start.sh --scene pattern:desk-menubar --dark --snap artifacts/menubar.png
./start.sh --scene pattern:nav-dock-area --style glass --lang zh --density compact
./start.sh --scene pattern:data-table-pro --high-contrast --rtl --reduced-motion
```

常用 CLI 标志：
- `--style <standard|glass|editorial|elevated>`：切换四套全局视觉风格预设（支持 `liquid-glass` / `liquidglass` 别名）
- `--dark` / `--high-contrast`：深色外观与 WCAG AAA 高对比度（启用高对比度时自动降级为实体面）
- `--density <compact|default|comfortable>`：全局控件密度
- `--rtl` / `--reduced-motion` / `--lang <en|zh>`：从右到左布局、减少动态效果、界面语言
- `--scene <slug>` / `--list-scenes` / `--width <pt>` / `--height <pt>` / `--snap <path.png>`：直达设计、列出全部 136 个桌面场景或离线 Metal 截图

## 启动网页工作室 / Run Web Studio

Prerequisites: Blood 0.0.26, `wasm-ld` (e.g. `brew install lld` on macOS, auto-detected via `BLOOD_WASM_LD` or `/opt/homebrew/opt/lld/bin/wasm-ld`), and Node.js / Bun for local static serving (`serve.mjs`).

```sh
./start_web.sh                 # 构建 42-island studio-web.wasm + 154 个 SSG 路由并在本地预览
./start_web.sh --build-only    # 仅输出静态站点至 apps/studio_web/dist/
./start_web.sh --port 4173     # 指定本地预览端口
```

网页工作室按真实产品场景组织为 3 大类别（App/SaaS、Content/Marketing/Docs、Commerce/Consumer），支持实时切换 `Style`、`Theme`（Auto/Light/Dark）、`Contrast`（Auto/Normal/AAA）、`Density`、`RTL`、`Motion`、`EN/中文` 与 `Mobile/Tablet/Desktop` 视口预览。独立的 `/preview/<route_slug>/` 路由严格按分层交付脚本：Tier 0（15 项，0B JS / 0B WASM）、Tier 1（19 项，`blood-tap.min.js` 1.4 KB / 0B WASM）、Tier 2（42 项，`blood-boot.min.js` + 零导入 `studio-web.wasm`）。

启动脚本均从 `workspace.blood` 读取 Blood 版本，优先使用显式 `BLOOD=/absolute/path/blood`，其次查找 `.blood/toolchains/0.0.26/blood`，再查找 `~/.local/share/blood-toolchains/0.0.26/blood`，并将缓存与 store 隔离于 `${XDG_CACHE_HOME:-$HOME/.cache}/bloodlineui-{native,web}-0.0.26/`（桌面与网页分开隔离，不污染工作区）。

## 同一场景对照（桌面历史基线）

在包含本地提交 `464f64e` 的仓库中，可用 `./scripts/before.sh` 与 `./start.sh` 对比历史 0.0.24 基线（`BLOOD_BEFORE=/absolute/path/to/0.0.24/blood`）：

```sh
./scripts/before.sh --scene pattern:data-record-columns
./start.sh --scene pattern:data-record-columns
```

## 使用组件

主题、应用状态、路由、数据与副作用由调用方持有；所有组件在 `draw` 中保持纯无状态，`packages/core`、`packages/desktop`、`packages/web` 的 `caps` 均为空。

### 1. 桌面端（`bloodlineui.core` + `bloodlineui.desktop`）

使用 `scripts/manifest.py` 生成独立应用清单（默认指向本地 Git URI 与当前 `HEAD`；已推送后可加 `--public`）：

```sh
unset BLOOD_TOOLCHAIN BLOOD_STD_STORE BLOOD_OBJ_CACHE BLOOD_PKG_CACHE
export BLOOD=/absolute/path/to/0.0.26/blood
python3 /absolute/path/BloodlineUI/scripts/manifest.py sample > package.blood
state="$(mktemp -d)"
export BLOOD_DB="$state/store" BLOOD_CACHE_DIR="$state/cache"
"$BLOOD" pkg lock && "$BLOOD" check && "$BLOOD" build -o demo
```

```blood
namespace sample

@derive(Copy)
priv enum Msg { Save }

@derive(Copy)
priv struct Model { saved: bool = false }

priv fn draw(s: Model, mut v: ui.View<Msg>) {
    let t = bloodlineui.core.theme_styled(false, .Standard)
    v.col("editor", ui.Box { pad: ui.Insets.all(24.0), gap: 12.0 }) { mut v =>
        bloodlineui.desktop.heading(mut v, "title", "Document", t, 24.0)
        bloodlineui.desktop.action_pair(mut v, "save", ["Save draft", "Saved"], s.saved,
            t, bloodlineui.desktop.Action { kind: .Primary, disabled: s.saved }, .Save)
    }
}

priv fn on(mut s: Model, move _msg: Msg, mut _cmds: ui.Cmds<Msg>) {
    s.saved = true
}

pub fn main() -> u8 {
    provide { ui.WindowHost } { ui.app.run("Sample", 540.0, 360.0, Model {}, draw, on) }
}
```

### 2. 网页端（`bloodlineui.core` + `bloodlineui.web` + `web_runtime`）

```blood
namespace site

pub fn render_header<M: std.Storable>(mut v: web_runtime.View<M>) {
    let t = bloodlineui.core.theme_styled(false, .LiquidGlass, .En)
    bloodlineui.web.site_header_sticky(t, bloodlineui.web.SiteHeaderStickyProps {
        brand: "Bloodline",
        cta_href: "#get-started"
    }, mut v)
}
```

样式表通过 `bloodlineui.web.bloodline_stylesheet()` 确定性生成，直接以 `bloodlineui.core` 的 10 套色板（320 组 WCAG 色对）与 4 套风格预设为唯一真源，自动响应 `prefers-color-scheme`、`prefers-contrast`、`prefers-reduced-motion` 与 `prefers-reduced-transparency`，并全量采用 CSS 逻辑属性支持 RTL。

## 验证命令 / Verification

在 macOS arm64、Blood 0.0.26 与 Playwright Chromium 上实测基线：

```sh
# 1. 目录与色彩对比度核验（双端共享真源）
python3 scripts/catalog.py --check                # Desktop: 39 scenarios, 136 distinct designs
python3 scripts/web_catalog.py --check            # Web: 3 categories, 21 families, 76 designs (T0=15, T1=19, T2=42)
python3 scripts/contrast.py                       # 10 palettes × 32 pairs = 320 WCAG pairs pass

# 2. Blood 静态检查与原生无头单元测试
blood check
blood lint packages/core packages/desktop packages/web apps/studio_desktop apps/studio_web apps/studio_web/wasm apps/studio_web/build
blood test bloodlineui.core                       # 6 passed, 0 failed
blood test bloodlineui.desktop                    # 105 passed, 0 failed
blood test studio                                 # 18 passed, 0 failed
blood test bloodlineui.web --engine native        # 8 passed, 0 failed
blood test studio_web --engine native             # 3 passed, 0 failed
blood test web_runtime web_runtime.slots web_runtime.http web_runtime.dev web_runtime.build --engine native  # 99 passed, 0 failed

# 3. 桌面端原生 Metal 构建、交互探针与截图核验
./start.sh --build-only                           # build/bloodlineui-studio
python3 scripts/interactions.py                   # 120 / 120 native interaction probes pass
python3 scripts/verify.py                         # 313 / 313 headless Metal PNG captures pass

# 4. 网页端 JS 运行时单测、SSG+WASM 构建与 Playwright 实机浏览器验收
bun packages/web_runtime/js/test-v4.mjs           # 16 / 16 groups pass
bun packages/web_runtime/js/test-worker.mjs       # 4 / 4 groups (.js + .min.js) pass
bun packages/web_runtime/js/test.mjs
./start_web.sh --build-only                       # 42-island studio-web.wasm + 154 SSG routes
node scripts/web_qa/verify_web.mjs                # 77 routes, 16 live probes, 4-preset/AAA/OS/RTL/ZH/390px matrix
```

## 文档索引

- [桌面端场景目录](docs/catalog.md)（[JSON](docs/catalog.json)）
- [网页端场景目录](docs/web_catalog.md)（[JSON](docs/web_catalog.json)）
- [设计与交互准则](docs/design.md)
- [本地验收记录](docs/acceptance.md)
- [机器可读索引（llms.txt）](docs/llms.txt)
- [Web 运行时 MIT 归属声明](packages/web_runtime/NOTICE)

Blood 仍处于早期阶段；桌面端在 macOS arm64 原生渲染及无头场景实测，网页端在真实 Chromium 浏览器与 `wasm32-unknown-unknown` 上实测。源代码以 MIT 许可公开；依赖保留各自许可。
