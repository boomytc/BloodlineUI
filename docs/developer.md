# BloodlineUI 开发者指南（三端：Desktop + Web + Native Mobile）

本文档面向希望**在独立 Blood 应用中消费组件库**的开发者，以及**参与本仓库三端开发、多宿主构建与全量验证**的贡献者。

## 仓库架构与包依赖图

```mermaid
flowchart TD
    Core["packages/core (bloodlineui.core)<br/>caps: [] · 纯令牌/330色对/状态机"]
    UIBase["packages/ui_base (bloodlineui.ui_base)<br/>caps: [] · Theme->ui.Style / 65图标 / FrostPolicy"]
    Desktop["packages/desktop (bloodlineui.desktop)<br/>caps: [] · 6组/39类/136设计"]
    Mobile["packages/mobile (bloodlineui.mobile)<br/>caps: [] · 6大类/26类/89设计 (iOS+Android, Phone+Tablet)"]
    WebRT["packages/web_runtime (+slots/http/dev/build)<br/>仓库内自实现 DOM/SSR/SSG/Islands 引擎"]
    Web["packages/web (bloodlineui.web)<br/>caps: [] · 3类别/21类/76设计 (T0/T1/T2)"]

    Core --> UIBase
    Core --> Desktop
    Core --> Mobile
    Core --> Web
    UIBase --> Desktop
    UIBase --> Mobile
    WebRT --> Web

    Desktop --> StudioD["apps/studio_desktop (studio)"]
    Mobile --> StudioM["apps/studio_mobile (caps: [] 共享库)"]
    StudioM --> StudioCLI["apps/studio_mobile/cli (macOS 无头 CLI)"]
    StudioM --> StudioIOS["apps/studio_mobile/ios_lib + ios/ (iOS Simulator)"]
    StudioM --> StudioAND["apps/studio_mobile/android_lib + android/ (NDK cdylib + JNI)"]
    Web --> StudioW["apps/studio_web (+wasm/build)"]
```

工作区共 **18 个 Blood 成员**（见 `workspace.blood`）：

```text
packages/core/                   bloodlineui.core      纯数据、主题令牌、WCAG 色板、度量、表单/表格/移动状态机（caps: []，native + wasm32 + ios + android）
packages/ui_base/                bloodlineui.ui_base   共享 Theme -> ui.Style 映射、FrostPolicy 玻璃光学、排版与 65 枚矢量图标（caps: []）
packages/desktop/                bloodlineui.desktop   原生桌面组件库（6 组 / 39 类 / 136 设计，caps: []，100% 向后兼容）
packages/mobile/                 bloodlineui.mobile    原生移动组件库（6 大类 / 26 类 / 89 设计，Phone+Tablet，iOS+Android，caps: []）
packages/web_runtime/            web_runtime{,.slots,.http,.dev,.build} + js/
                                                       仓库内自实现无依赖 Blood Web 运行时（MIT 归属见 packages/web_runtime/NOTICE）
packages/web/                    bloodlineui.web       语义 HTML + --bl-* CSS 变量与 21 类 / 76 项网页设计（caps: []，Tier 0/1/2）
apps/studio_desktop/             studio                原生桌面组件工作室（./start.sh）
apps/studio_mobile/              studio_mobile         纯 caps: [] 移动工作室共享库（89 场景 model/view/catalog/patterns）
apps/studio_mobile/cli/          studio_mobile.cli     macOS 无头移动预览与探针 CLI（./start_mobile.sh）
apps/studio_mobile/ios_lib/      studio_mobile.ios     iOS 静态库导出层（blood_ios_* C ABI，对接 ios/ BloodViewController 宿主）
apps/studio_mobile/ios/          -                     最小 iOS Simulator 宿主壳（AppDelegate/Info.plist/build_sim.sh）
apps/studio_mobile/android_lib/  studio_mobile.android Android arm64 cdylib 导出层（9 个 bl_mobile_* C ABI，对接 ui.android.Surface）
apps/studio_mobile/android/      -                     最小 Android Studio Kotlin/JNI 桥接模板（bloodlineui_jni.c + BloodlineMobile{Bridge,Activity}.kt）
apps/studio_web/                 studio_web{,.wasm,.build}
                                                       SSG + WASM Islands 网页组件工作室（./start_web.sh）
scripts/                         catalog / web_catalog / mobile_catalog / contrast / manifest / interactions* / verify* / web_qa
```

> 设计理念与组件规范见 [design.md](design.md)，最新三端实测结果与平台约束见 [verification.md](verification.md)。

## 工具链与缓存隔离

- 工作区在 `workspace.blood` 固定 Blood `0.0.30`。启动脚本（`start.sh`、`start_web.sh`、`start_mobile.sh`）按优先级查找可执行文件：`BLOOD=/absolute/path/blood` → `.blood/toolchains/0.0.30/blood` → `~/.local/share/blood-toolchains/0.0.30/blood`。
- 三个启动脚本均会自动清理外部 `BLOOD_TOOLCHAIN` / `BLOOD_STD_STORE` / `BLOOD_OBJ_CACHE` / `BLOOD_PKG_CACHE`，并将缓存和数据库隔离至 `${XDG_CACHE_HOME:-$HOME/.cache}/bloodlineui-{native,web}-0.0.30/`（不污染工作区；直接调用 `apps/studio_mobile/ios/build_sim.sh` 时默认隔离至 `/tmp/blood-db-ios-sim` 与 `bloodlineui-ios-sim-0.0.30/cache`）。
- 网页端 `wasm32-unknown-unknown` 编译依赖 `wasm-ld`（如 macOS 执行 `brew install lld`），`start_web.sh` 自动探测 `BLOOD_WASM_LD`、`PATH` 或 `/opt/homebrew/opt/lld/bin/wasm-ld`。
- 移动端真实 iOS Simulator 构建依赖 Xcode iPhoneSimulator SDK 与 `xcrun simctl`；Android `android-arm64` `cdylib` 编译与 JNI 检查依赖 Android NDK 27（通过 `ANDROID_NDK_HOME` 或默认 `$HOME/Library/Android/sdk/ndk/*` 自动定位）。
- 冷启动复现：将 `XDG_CACHE_HOME` 指向工作区外的全新绝对路径完成首次构建后，再设置 `BLOOD_OFFLINE=1` 复跑离线核验。

## 在独立应用中接入组件

主题、应用状态、路由、数据与 OS/网络副作用均由调用方持有；所有库组件在 `draw` 中保持纯无状态，`packages/core`、`packages/ui_base`、`packages/desktop`、`packages/mobile` 与 `packages/web` 的 `caps` 均为空。

### 1. 桌面端接入（`bloodlineui.core` + `bloodlineui.ui_base` + `bloodlineui.desktop`）

在空目录将对应示例保存为 `main.blood`，再使用 `scripts/manifest.py` 生成独立应用清单。默认生成指向当前 `HEAD` 的本地 `file://` Git URI，测试本地 URI 时需设置 `BLOOD_PKG_ALLOW_LOCAL=1`；推送至远端后附加 `--public` 生成 HTTPS URI 则无需该环境变量：

```sh
unset BLOOD_TOOLCHAIN BLOOD_STD_STORE BLOOD_OBJ_CACHE BLOOD_PKG_CACHE
export BLOOD=/absolute/path/to/0.0.30/blood
export BLOOD_PKG_ALLOW_LOCAL=1   # 仅本地 file:// URI 需要；使用 --public 时可省略
python3 /absolute/path/BloodlineUI/scripts/manifest.py sample > package.blood
state="$(mktemp -d)"
export BLOOD_DB="$state/store" BLOOD_CACHE_DIR="$state/cache"
"$BLOOD" pkg lock && "$BLOOD" check --frozen && "$BLOOD" build --frozen -o demo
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

### 2. 原生移动端接入（`bloodlineui.core` + `bloodlineui.ui_base` + `bloodlineui.mobile`）

使用 `scripts/manifest.py --mobile`（或 `--target mobile`）生成原生移动端独立应用清单。示例通过 `ui.app` 在桌面窗口预览手机布局。两个原生清单都只对官方 `ui` 授权 `blood_ui_live_relayout_cb`。

```sh
unset BLOOD_TOOLCHAIN BLOOD_STD_STORE BLOOD_OBJ_CACHE BLOOD_PKG_CACHE
export BLOOD=/absolute/path/to/0.0.30/blood
export BLOOD_PKG_ALLOW_LOCAL=1   # 仅本地 file:// URI 需要；使用 --public 时可省略
python3 /absolute/path/BloodlineUI/scripts/manifest.py mobile_app --mobile > package.blood
state="$(mktemp -d)"
export BLOOD_DB="$state/store" BLOOD_CACHE_DIR="$state/cache"
"$BLOOD" pkg lock && "$BLOOD" check --frozen && "$BLOOD" build --frozen -o demo
```

```blood
namespace mobile_app

@derive(Copy)
priv enum Msg { Tap }

@derive(Copy)
priv struct Model { count: u64 = 0u64 }

priv fn draw(s: Model, mut v: ui.View<Msg>) {
    let t = bloodlineui.core.theme_styled(false, .LiquidGlass)
    let env = bloodlineui.core.mobile_env(.Ios, bloodlineui.core.iphone_portrait())
    bloodlineui.mobile.mobile_page(mut v, "root", t, env) { mut v =>
        bloodlineui.mobile.mobile_card_surface(mut v, "card", t, env) { mut v =>
            bloodlineui.mobile.mobile_heading(mut v, "h", "Taps: ${s.count}", t, env)
            bloodlineui.mobile.touch_button(mut v, "btn", "Increment", t, env,
                bloodlineui.mobile.TouchButtonSpec { kind: .Primary, full: true }, .Tap)
        }
    }
}

priv fn on(mut s: Model, move _msg: Msg, mut _cmds: ui.Cmds<Msg>) {
    s.count += 1u64
}

pub fn main() -> u8 {
    provide { ui.WindowHost } { ui.app.run("Mobile preview", 390.0, 844.0, Model {}, draw, on) }
}
```

### 3. 网页端接入（`bloodlineui.core` + `bloodlineui.web` + `web_runtime`）

使用 `scripts/manifest.py --web`（或 `--target web`）生成网页端独立应用清单：

```sh
unset BLOOD_TOOLCHAIN BLOOD_STD_STORE BLOOD_OBJ_CACHE BLOOD_PKG_CACHE
export BLOOD=/absolute/path/to/0.0.30/blood
export BLOOD_PKG_ALLOW_LOCAL=1   # 仅本地 file:// URI 需要；使用 --public 时可省略
python3 /absolute/path/BloodlineUI/scripts/manifest.py site --web > package.blood
state="$(mktemp -d)"
export BLOOD_DB="$state/store" BLOOD_CACHE_DIR="$state/cache"
"$BLOOD" pkg lock && "$BLOOD" check --frozen && "$BLOOD" build --frozen -o demo
```

```blood
namespace site

pub fn render_header<M: std.Storable>(mut v: web_runtime.View<M>) {
    let t = bloodlineui.core.theme_styled(false, .LiquidGlass, .En)
    bloodlineui.web.site_header_sticky(t, bloodlineui.web.SiteHeaderStickyProps {
        brand: "Bloodline",
        cta_href: "#get-started"
    }, mut v)
}

pub fn main() -> u8 {
    let html = web_runtime.render_html { v => render_header(mut v) }
    if html.contains("Bloodline") { 0u8 } else { 1u8 }
}
```

样式表通过 `bloodlineui.web.bloodline_stylesheet()` 确定性生成，直接以 `bloodlineui.core` 的 10 套色板（330 组 WCAG 色对）与 4 套风格预设为唯一真源，自动响应 `prefers-color-scheme`、`prefers-contrast`、`prefers-reduced-motion` 与 `prefers-reduced-transparency`，并全量采用 CSS 逻辑属性支持 RTL。

## 移动端多宿主构建与运行

`apps/studio_mobile` 采用**共享纯库 + 多宿主薄壳**架构，同一套 89 场景代码可分别以三种方式构建运行：

1. **macOS 无头移动预览与探针 CLI（`studio_mobile.cli`）**：
   ```sh
   ./start_mobile.sh --build-only                                    # 构建 build/bloodlineui-studio-mobile
   ./start_mobile.sh --list-scenes                                   # 列出全部 89 个移动场景 slug
   ./start_mobile.sh --scene mobile:col-list-swipe-actions --platform ios --device iphone --style glass --snap out.png
   ./start_mobile.sh --scene mobile:tab-three-column --platform android --device ipad-landscape --dark --lang zh --snap tab.png
   ```
2. **真实 iOS Simulator（`studio_mobile.ios` + `apps/studio_mobile/ios/`）**：
   - `apps/studio_mobile/ios_lib/ios_entry.blood` 基于 `ui.ios.Surface<studio_mobile.Msg>` 导出 `BloodViewController.m` 所需的 4 个符号（`blood_ios_open`、`blood_ios_close`、`blood_ios_event`、`blood_ios_snapshot`），解析 `BLOODLINE_{SCENE,STYLE,DARK,LANG,HC,RTL,REDUCED_MOTION,DENSITY,IME}` 启动参数并在 `EV_RESIZE` 动态更新 Phone / Tablet 形态。
   - 一键编译 `ios-sim-arm64` 静态库并打包 `BloodlineMobileStudio.app` 启动至当前模拟器：
     ```sh
     ./start_mobile.sh --ios-sim
     # 或仅构建 .app 包：
     ./apps/studio_mobile/ios/build_sim.sh
     ```
3. **Android NDK `android-arm64` `cdylib` + Kotlin/JNI 桥接模板（`studio_mobile.android` + `apps/studio_mobile/android/`）**：
   - `apps/studio_mobile/android_lib/android_entry.blood` 基于 `ui.android.Surface<studio_mobile.Msg>` 导出 9 个 C ABI 符号（`bl_mobile_create`、`bl_mobile_destroy`、`bl_mobile_resize`、`bl_mobile_set_edges`、`bl_mobile_route_event`、`bl_mobile_frame`、`bl_mobile_requests`、`bl_mobile_set_scene`、`bl_mobile_set_theme`），将 `Edges`、`EV_BACK`（`BACK_START`/`PROGRESS`/`COMMIT`/`CANCEL`）、`EV_PINCH`、`EV_TEXT_SCALE` 与 `EV_IME` 接入核心状态机。
   - 一键产出 `build/android/libbloodlineui_mobile.so` 与 `--emit-header` 生成的 `build/android/bloodlineui_mobile_android.h`，Android Studio 接入方式见 [../apps/studio_mobile/android/README.md](../apps/studio_mobile/android/README.md)：
     ```sh
     ./start_mobile.sh --android-lib
     ```

## 仓库全量三端验证命令

在仓库根目录使用固定 Blood 0.0.30（配合隔离 `BLOOD_CACHE_DIR` / `BLOOD_DB`）运行。[验收记录](verification.md)列出实测范围。各目标独立解析依赖，需显式检查每个入口。

```sh
# 1. 三端目录一致性与 WCAG 对比度真源核验
python3 scripts/catalog.py --check                # 桌面端：6 组 / 39 类 / 136 项设计
python3 scripts/web_catalog.py --check            # 网页端：3 类别 / 21 类 / 76 项设计（T0=15, T1=19, T2=42）
python3 scripts/mobile_catalog.py --check         # 移动端：6 大类 / 26 类 / 89 项设计（Phone=80, Tablet=85）
python3 scripts/contrast.py                       # 10 套调色板 × 33 组 = 330 组 WCAG 色对

# 2. 全工作区静态检查、零告警 lint 与原生无头单测（18 个工作区成员）
blood pkg fetch                                  # 首次按锁文件获取包和来源凭据
blood check --frozen apps/studio_desktop apps/studio_mobile/cli apps/studio_mobile/ios_lib apps/studio_mobile/android_lib apps/studio_web/wasm apps/studio_web/build packages/web_runtime/dev packages/web_runtime/slots
blood lint --frozen                               # 既有 request_rebuild 布尔参数建议
blood test --engine native --frozen               # 271 / 271 passed

# 3. 桌面端原生 Metal 构建、交互探针与离屏截图
./start.sh --build-only                           # build/bloodlineui-studio
python3 scripts/interactions.py                   # 120 / 120 原生交互探针
python3 scripts/verify.py                         # 313 / 313 无头 Metal PNG 截图

# 4. 网页端 JS 运行时单测、SSG + WASM 构建与 Playwright 实机浏览器验收
bun packages/web_runtime/js/test-v4.mjs           # 19 / 19 组
bun packages/web_runtime/js/test-worker.mjs       # 8 / 8 组（.js + .min.js）
bun packages/web_runtime/js/test.mjs              # 5 / 5 组
./start_web.sh --build-only                       # 42-island studio-web.wasm + 154 个 SSG 路由
node scripts/web_qa/verify_web.mjs                # 154 路由、22 活体探针、4 风格/AAA/OS/RTL/ZH/390px 矩阵与 12 张 PNG

# 5. 原生移动端三轨验收（macOS 无头矩阵 + 真实 iOS Simulator + Android NDK cdylib/JNI）
./start_mobile.sh --build-only                    # build/bloodlineui-studio-mobile
python3 scripts/interactions_mobile.py            # 52 / 52 移动端交互探针
python3 scripts/verify_mobile.py --all            # 104 张无头矩阵 PNG + iPhone/iPad 模拟器实机截图 + Android arm64 ELF & JNI 编译校验
```

## 历史基线对照（可选）

如需与早期 Blood 0.0.24 桌面布局基线（本地提交 `464f64e`）并排对照，可使用 `./scripts/before.sh`（配合 `BLOOD_BEFORE=/path/to/0.0.24/blood`），具体步骤与截图归档见 [archive/grid-0.0.24.md](archive/grid-0.0.24.md)。
