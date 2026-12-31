# 当前双端验收基线

本文档记录当前主线（Blood `0.0.26` 双端拆分与全量审计闭环后）的实测基线与验证边界。过往版本流水与早期升级记录已归档至 [archive/acceptance-history.md](archive/acceptance-history.md) 与 [archive/grid-0.0.24.md](archive/grid-0.0.24.md)。

## 实测环境

- **宿主机**：macOS arm64
- **工具链**：Blood `0.0.26`（`.blood/toolchains/0.0.26/`）、Homebrew `lld 23.1.8`（`wasm-ld`）、Bun、Node.js v22、Playwright Chromium `161.0.8219.4`
- **双端范围**：
  - `packages/core`（`bloodlineui.core`，`caps: []`，原生 + `wasm32`）
  - `packages/desktop`（`bloodlineui.desktop`，6 组 / 39 类 / 136 项原生桌面设计）与 `apps/studio_desktop`
  - `packages/web_runtime`（5 个 Blood 包 + 零依赖 JS 运行时，MIT 归属见 [../packages/web_runtime/NOTICE](../packages/web_runtime/NOTICE)）
  - `packages/web`（`bloodlineui.web`，3 类别 / 21 族 / 76 项网页设计，T0=15 / T1=19 / T2=42）与 `apps/studio_web`（154 个 SSG 路由 + 42 个零导入 WASM 孤岛）

## 实测结果基线

| 验证项 | 实测结果 |
|---|---|
| `python3 scripts/catalog.py --check` | 通过（桌面端 **6 组、39 类场景、136 种设计**） |
| `python3 scripts/web_catalog.py --check` | 通过（网页端 **3 类别、21 类场景、76 种设计**，T0=15 / T1=19 / T2=42） |
| `python3 scripts/contrast.py` | **10 套调色板 × 33 组 = 330 组** WCAG AA/AAA 色对全通过（真源 `packages/core/theme.blood`） |
| `blood pkg fetch --offline` | 通过（21 个已锁定依赖，离线可复现） |
| `blood check` & `blood lint` | 全工作区 12 个成员 `ok: check` & **0 lint findings** |
| `blood test --engine native` | **244 / 244** 通过（`core` 7、`desktop` 104、`studio` 18、`web` 13、`studio_web` 3、`web_runtime*` 99；0 失败） |
| 桌面原生构建、探针与 Metal 截图 | `./start.sh --build-only` 通过；`scripts/interactions.py` **120 / 120**；`scripts/verify.py` **313 / 313** 张有效 Metal PNG（目视抽查关键新场景无偏移/裁切） |
| 网页 JS 运行时单测（`bun`） | `test-v4.mjs` **18 / 18**、`test-worker.mjs` **4 / 4**（`.js` + `.min.js`）、`test.mjs` **5 / 5** 全部通过 |
| 网页构建、`--dev` 与 Playwright 实机验收 | `./start_web.sh --build-only`（154 路由 + 零导入 `studio-web.wasm` ~384 KB gz）；`./start_web.sh --dev` HTTP 200 冒烟；`scripts/web_qa/verify_web.mjs` **154 / 154** 路由零报错与严格分层预算、**22 / 22** 活体探针、四风格/AAA/OS/RTL/ZH/390px 零溢出矩阵全绿、12 张 Chromium PNG 目视复核 |
| 独立外部清单消费（`/tmp` 隔离目录） | `scripts/manifest.py` 桌面（13 依赖）与 `--web`（4 依赖）在 `BLOOD_PKG_ALLOW_LOCAL=1` 下均通过 `blood pkg lock && blood check && blood lint` |

## 验证边界与上游约束

- **尚未覆盖环境**：真实前台物理键鼠输入、系统实时 IME 候选窗、VoiceOver/NVDA 读屏、Linux/Windows 宿主机实测、签名分发包，以及推送远端后的 `--public` HTTPS 拉取。
- **Blood 0.0.26 桌面端上游约束**：
  - 原生浮层提供 2 层 z-order（常规层与 `overlay: true`），不支持任意多层嵌套堆叠；
  - 实时背景模糊 `frost` 为 macOS 专属且受每帧 `MAX_FROSTED = 8` 硬件槽位上限约束（本库仅在瞬态真浮层启用 `frost`，常规玻璃面使用无预算上限的 `QUAD_GLASS`）；
  - `ui.CAP_FILE_DROP` 仍处于保留位，且 `ui.desktop` 暂无原生系统托盘（`NSStatusItem`）API（桌面组件已诚实基于 `open_files` / `clipboard_read_files` / `FloatingPanel` / `register_hotkey` 建模）。
