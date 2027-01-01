# BloodlineUI

An independent tri-client design system written in Blood 0.0.30 for **native Desktop** (`bloodlineui.desktop` — 6 groups, 39 families, 136 native designs), **native Mobile iOS/Android** (`bloodlineui.mobile` — Phone & Tablet/Foldable, 6 categories, 26 families, 89 native touch designs), and **Web** (`bloodlineui.web` — 3 product categories, 21 families, 76 designs across 3-tier Islands), sharing a zero-dependency pure core (`bloodlineui.core`) and native UI base (`bloodlineui.ui_base`) with 4 unified visual style presets (including Apple Liquid Glass), 10 WCAG-verified AA/AAA palettes (330 contrast pairs), density/RTL/reduced-motion controls, and bilingual (`en`/`zh`) copy. MIT licensed.

BloodlineUI 是面向桌面端、原生移动端（iOS / Android，覆盖手机与平板/折叠屏）与网页端的原创 Blood 三端设计系统：桌面端与移动端基于 Blood 0.0.30 官方标准 `ui` 原生 API 构建（零 WebView），网页端基于仓库内自实现的 `web_runtime`（DOM + CSS / SSR / SSG / 三层 Islands WASM）构建，零外部 UI 框架依赖。

## 快速体验 / Quick Preview

### 桌面端组件工作室 / Desktop Studio

前置环境：[Blood 0.0.30](https://github.com/anomalyco/blood/releases/tag/v0.0.30)、Python 3 与本机原生 UI 编译工具（当前实测平台：macOS arm64）。

```sh
git clone https://github.com/boomytc/BloodlineUI.git
cd BloodlineUI
./start.sh
```

常用预览参数：

```sh
./start.sh --list-scenes
./start.sh --scene pattern:nav-dock-area --style glass --lang zh --density compact
./start.sh --scene pattern:data-table-pro --dark --high-contrast --rtl --reduced-motion
./start.sh --scene pattern:desk-menubar --dark --snap artifacts/menubar.png
```

- `--style <standard|glass|editorial|elevated>`：切换 4 套全局风格预设（`liquid-glass` / `liquidglass` 为 `glass` 别名）
- `--dark` / `--high-contrast`：深色外观与 WCAG AAA 高对比度（开启高对比度时自动降级为实体面）
- `--density <compact|default|comfortable>` / `--rtl` / `--reduced-motion` / `--lang <en|zh>`：密度、从右到左、减少动效与中英文切换
- `--scene <slug>` / `--width <pt>` / `--height <pt>` / `--snap <path.png>`：直达任意设计、指定尺寸或离线 Metal 截图

### 移动端组件工作室 / Mobile Studio (iOS & Android)

前置环境：Blood 0.0.30 与 Python 3；启动真机/模拟器壳还需 Xcode iOS Simulator（`--ios-sim`）或 Android NDK 27.3（`--android-lib`）。

```sh
./start_mobile.sh                  # 本机交互预览（支持 iPhone / Android / iPad / Foldable 视口切换）
./start_mobile.sh --ios-sim        # 编译并在已启动的 iOS Simulator 安装运行原生 Metal 壳
./start_mobile.sh --android-lib    # 交叉编译 android-arm64 原生动态库与 C 头文件
```

常用预览参数：

```sh
./start_mobile.sh --list-scenes
./start_mobile.sh --platform ios --device iphone --scene mobile:nav-tab-bar-glass-pill --style glass --lang zh
./start_mobile.sh --platform android --device ipad-landscape --scene mobile:tab-three-column --dark
./start_mobile.sh --platform ios --device iphone --scene mobile:form-ime-chat --ime --snap artifacts/mobile-chat.png
```

- `--platform <ios|android>` / `--device <iphone|android|ipad|ipad-landscape|foldable>`：切换平台语义（44pt / 48dp 触控热区、标题对齐、手势返回）与手机/平板/折叠屏视口
- `--ime`：模拟软键盘弹起与安全区避让；同样支持 `--style`、`--dark`、`--high-contrast`、`--density`、`--rtl`、`--reduced-motion`、`--lang`、`--width <pt>`、`--height <pt>` 与 `--snap`

### 网页端组件工作室 / Web Studio

前置环境：Blood 0.0.30、`wasm-ld`（如 macOS 执行 `brew install lld`）与 Bun（开发者运行 Playwright 浏览器回归验收还需 Node.js）。

```sh
./start_web.sh                 # 构建静态站点与 WASM 孤岛并在本地预览
./start_web.sh --dev           # 开发模式预览
./start_web.sh --port 4173     # 指定本地预览端口
```

网页工作室按 **App/SaaS**、**Content/Marketing/Docs**、**Commerce/Consumer** 三类产品场景组织，顶部工具栏支持实时切换 `Style`、`Theme`（Auto/Light/Dark）、`Contrast`（Auto/AA/AAA）、`Density`、`Motion`（Auto/Full/Reduced）、`RTL`、`EN/中文` 与多端视口。每个设计的独立预览页 `/preview/<route_slug>/` 严格按三层交付脚本（Tier 0 零 JS：15 项 · Tier 1 `blood-tap` ~2.0 KB gz：19 项 · Tier 2 WASM 孤岛：42 项）。

## 文档导航 / Documentation by Audience

> 按你的角色直达对应文档；完整目录见 [docs/README.md](docs/README.md)。

| 受众 | 文档 | 内容说明 |
|---|---|---|
| **普通用户 / 评估者** | 本页（`README.md`） | 项目概览、一键启动桌面 / 移动 / 网页组件工作室 |
| **普通用户 / 评估者** | [桌面端组件目录](docs/catalog.md) · [移动端组件目录](docs/mobile_catalog.md) · [网页端组件目录](docs/web_catalog.md) | 浏览全部 136 项桌面、89 项移动与 76 项网页设计的用途、分层与 API |
| **开发者（接入与贡献）** | [开发者指南](docs/developer.md) | 仓库架构、独立应用集成（`manifest.py` 与桌面/移动/网页代码范例）、缓存隔离与全量验证命令 |
| **开发者（架构与设计）** | [设计与交互准则](docs/design.md) | 三端职责边界、统一主题轴与 `StylePreset`/AAA/RTL 映射、Liquid Glass 与 Islands 纪律 |
| **开发者（质量与边界）** | [当前验收基线](docs/verification.md) | Blood 0.0.30 迁移验证与既有三端基线、验证覆盖范围与平台约束 |
| **AI Agent / LLM** | [AGENTS.md](AGENTS.md) | 强制架构边界、原创与依赖红线、组件规范、验证与 Git 纪律 |
| **AI Agent / LLM** | [llms.txt](docs/llms.txt) | 低熵机器可读索引：包边界、`core`/`ui_base`/`desktop`/`mobile`/`web` 全量公开 API 与验证命令 |
| **历史归档** | [docs/archive/](docs/archive/acceptance-history.md) | 过往阶段验收流水与 Blood 0.0.24 布局对照截图归档（只读参考） |

## 许可与平台说明

Blood 仍处于早期阶段；桌面端在 macOS arm64 原生渲染及无头场景实测，移动端在 macOS 无头渲染、真实 iOS Simulator（iPhone / iPad Metal）及 Android NDK `android-arm64` 原生动态库/JNI 编译链路实测，网页端在真实 Chromium 浏览器与 `wasm32-unknown-unknown` 上实测。源代码以 [MIT 许可](LICENSE)公开；[packages/web_runtime/NOTICE](packages/web_runtime/NOTICE) 记录网页运行时对 MIT 许可 `anomalyco/blood-web` 的归属声明，其余依赖保留各自许可。
