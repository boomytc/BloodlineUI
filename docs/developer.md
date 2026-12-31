# BloodlineUI 开发者指南

本文档面向希望**在独立 Blood 应用中消费组件库**的开发者，以及**参与本仓库开发与验证**的贡献者。

## 仓库架构

```
packages/core/         bloodlineui.core      纯数据、主题令牌、WCAG 色板、度量、漫游焦点与校验（caps: []，native + wasm32）
packages/desktop/      bloodlineui.desktop   原生桌面 ui.View 原语与 39 类 / 136 项桌面设计（caps: []，无状态 draw）
packages/web_runtime/  web_runtime{,.slots,.http,.dev,.build} + js/
                                             仓库内自实现无依赖 Blood Web 运行时（MIT 归属见 packages/web_runtime/NOTICE）
packages/web/          bloodlineui.web       语义 HTML + --bl-* CSS 变量与 21 类 / 76 项网页设计（caps: []，Tier 0/1/2）
apps/studio_desktop/   studio                原生桌面组件工作室（./start.sh，非库运行时依赖）
apps/studio_web/       studio_web{,.wasm,.build}
                                             SSG + WASM Islands 网页组件工作室（./start_web.sh，非库运行时依赖）
scripts/               catalog / web_catalog / contrast / manifest / interactions / verify / web_qa（Playwright 仅开发期）
```

> 设计理念与组件规范见 [design.md](design.md)，最新实测结果与平台约束见 [verification.md](verification.md)。

## 工具链与缓存隔离

- 工作区在 `workspace.blood` 固定 Blood `0.0.26`。桌面与网页启动脚本按优先级查找可执行文件：`BLOOD=/absolute/path/blood` → `.blood/toolchains/0.0.26/blood` → `~/.local/share/blood-toolchains/0.0.26/blood`。
- `start.sh` 与 `start_web.sh` 会自动清理外部 `BLOOD_TOOLCHAIN` / `BLOOD_STD_STORE` / `BLOOD_OBJ_CACHE` / `BLOOD_PKG_CACHE`，并将缓存和数据库隔离至 `${XDG_CACHE_HOME:-$HOME/.cache}/bloodlineui-{native,web}-0.0.26/`（不污染工作区）。
- 网页端 `wasm32-unknown-unknown` 编译依赖 `wasm-ld`（如 macOS 执行 `brew install lld`），`start_web.sh` 自动探测 `BLOOD_WASM_LD`、`PATH` 或 `/opt/homebrew/opt/lld/bin/wasm-ld`。
- 冷启动复现：将 `XDG_CACHE_HOME` 指向工作区外的全新绝对路径完成首次构建后，再设置 `BLOOD_OFFLINE=1` 复跑离线核验。

## 在独立应用中接入组件

主题、应用状态、路由、数据与 OS/网络副作用均由调用方持有；所有库组件在 `draw` 中保持纯无状态，`packages/core`、`packages/desktop` 与 `packages/web` 的 `caps` 均为空。

### 1. 桌面端接入（`bloodlineui.core` + `bloodlineui.desktop`）

使用 `scripts/manifest.py` 生成独立应用清单。默认生成指向当前 `HEAD` 的本地 `file://` Git URI，测试本地 URI 时需设置 `BLOOD_PKG_ALLOW_LOCAL=1`；推送至远端后附加 `--public` 生成 HTTPS URI 则无需该环境变量：

```sh
unset BLOOD_TOOLCHAIN BLOOD_STD_STORE BLOOD_OBJ_CACHE BLOOD_PKG_CACHE
export BLOOD=/absolute/path/to/0.0.26/blood
export BLOOD_PKG_ALLOW_LOCAL=1   # 仅本地 file:// URI 需要；使用 --public 时可省略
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

### 2. 网页端接入（`bloodlineui.core` + `bloodlineui.web` + `web_runtime`）

使用 `scripts/manifest.py --web`（或 `--target web`）生成网页端独立应用清单：

```sh
unset BLOOD_TOOLCHAIN BLOOD_STD_STORE BLOOD_OBJ_CACHE BLOOD_PKG_CACHE
export BLOOD=/absolute/path/to/0.0.26/blood
export BLOOD_PKG_ALLOW_LOCAL=1   # 仅本地 file:// URI 需要；使用 --public 时可省略
python3 /absolute/path/BloodlineUI/scripts/manifest.py site --web > package.blood
state="$(mktemp -d)"
export BLOOD_DB="$state/store" BLOOD_CACHE_DIR="$state/cache"
"$BLOOD" pkg lock && "$BLOOD" check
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
```

样式表通过 `bloodlineui.web.bloodline_stylesheet()` 确定性生成，直接以 `bloodlineui.core` 的 10 套色板（330 组 WCAG 色对）与 4 套风格预设为唯一真源，自动响应 `prefers-color-scheme`、`prefers-contrast`、`prefers-reduced-motion` 与 `prefers-reduced-transparency`，并全量采用 CSS 逻辑属性支持 RTL。

## 仓库全量验证命令

在仓库根目录使用固定 Blood 0.0.26（配合隔离 `BLOOD_CACHE_DIR` / `BLOOD_DB`）运行：

```sh
# 1. 双端目录一致性与 WCAG 对比度真源核验
python3 scripts/catalog.py --check                # 桌面端：6 组 / 39 类 / 136 项设计
python3 scripts/web_catalog.py --check            # 网页端：3 类别 / 21 族 / 76 项设计（T0=15, T1=19, T2=42）
python3 scripts/contrast.py                       # 10 套调色板 × 33 组 = 330 组 WCAG 色对

# 2. 全工作区静态检查、零告警 lint 与原生无头单测（12 个工作区成员）
blood check
blood lint                                        # ok: 0 lint findings
blood test --engine native                        # 244 / 244 passed

# 3. 桌面端原生 Metal 构建、交互探针与离屏截图
./start.sh --build-only                           # build/bloodlineui-studio
python3 scripts/interactions.py                   # 120 / 120 原生交互探针
python3 scripts/verify.py                         # 313 / 313 无头 Metal PNG 截图

# 4. 网页端 JS 运行时单测、SSG + WASM 构建与 Playwright 实机浏览器验收
bun packages/web_runtime/js/test-v4.mjs           # 18 / 18 组
bun packages/web_runtime/js/test-worker.mjs       # 4 / 4 组（.js + .min.js）
bun packages/web_runtime/js/test.mjs
./start_web.sh --build-only                       # 42-island studio-web.wasm + 154 个 SSG 路由
node scripts/web_qa/verify_web.mjs                # 154 路由、22 活体探针、4 风格/AAA/OS/RTL/ZH/390px 矩阵与 12 张 PNG
```

## 历史基线对照（可选）

如需与早期 Blood 0.0.24 桌面布局基线（本地提交 `464f64e`）并排对照，可使用 `./scripts/before.sh`（配合 `BLOOD_BEFORE=/path/to/0.0.24/blood`），具体步骤与截图归档见 [archive/grid-0.0.24.md](archive/grid-0.0.24.md)。
