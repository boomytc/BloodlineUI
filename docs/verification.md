# 三端验收基线与版本迁移（Desktop + Web + Native Mobile）

当前工具链为 Blood `0.0.30`。以下区分本次迁移实测与此前 Blood `0.0.26` 三端拆分架构的完整基线，未重测项目不冒充本次结果。过往版本流水与早期升级记录已归档至 [archive/acceptance-history.md](archive/acceptance-history.md) 与 [archive/grid-0.0.24.md](archive/grid-0.0.24.md)。

## Blood 0.0.30 迁移（2027-01-01）

- 官方工具链 macOS arm64 压缩包 SHA-256：`302e8fa1c7cdf15822870f8c4577eb7fd1f4796f06beedba6f545f2ac55007ed`；22 项上游锁定依赖均指向 `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309`。Apple Clang 21 / Homebrew Clang 23 满足 0.0.30 要求。
- 从空缓存拉取官方依赖，离线重建的 `package.lock` 与仓库版本逐字节一致。工作区 Grant 限定 `.Blood` 来源，原生包沿 UI 依赖链转发 FFI，仅官方 `ui` 获得重排回调权限。纯 core / web 组件保持零 FFI。
- `web_runtime.dev` 在回环 HTTP 代理内提供 `tls.Disabled`。用临时 HTTP 子服务验证了真实 Blood supervisor 的健康检查、状态、查询参数转发和 SIGTERM 退出。未验证完整热重载编译流程。
- Worker 在 Wasm trap 后停止调用该实例，保留首次错误，新请求创建新实例。浏览器清除共享实例缓存，卸载相关孤岛，允许再次启动。使用 clang 编译的零导入 Wasm 样本验证原始及压缩版本的 trap 路径，另用 JS 导出桩覆盖共享实例、流式关闭及取消。未对 Blood 运行时做全量故障注入。
- 三端 `--build-only`、显式入口 `blood check --frozen` 和工作区 `blood test --engine native --frozen` 通过，原生用例 271/271。全工作区 `blood lint --frozen` 退出码 0，既有公开接口 `web_runtime.dev.Context.request_rebuild` 触发一条 `bool_param_flag` 建议，保留签名以兼容消费者。
- 桌面交互 120/120、Metal 截图 313/313。实时窗口根据主题更新动效偏好。通过 `ui.Scene` 注入带刻度和精细滚动事件，检查 VList 的精确偏移及边界回零。未实测物理鼠标或触控板。
- macOS 移动端无头交互 52/52、截图 104/104。iOS Simulator 构建导出 4 个 ABI 符号，在 iPhone 18 Pro Max 和 iPad Pro 11-inch (M5) 使用临时应用 ID 启动并截图。Android NDK 27.3 arm64 动态库（1,855,704 字节）导出 9/9 个 C ABI 符号。JNI C11 生成头文件和回退声明两种编译均通过，未验证 Android 真机或 AVD。
- Web 覆盖 154 条路由、22 项交互、四风格/AAA/OS/RTL/ZH/390px 矩阵和 12 张 Chromium 截图。JS 三套测试分别通过 19/19、8/8、5/5 组。三个组件目录校验及 330 组 WCAG 色对检查通过。
- 将开发指南中的三个完整示例保存为独立应用，使用本地临时 Git 快照分别执行 `pkg lock`、冻结检查、lint 和构建，另执行 Web SSR 示例。每个应用使用独立缓存，预置已验证的官方 Git 镜像。

## 0.0.26 完整基线（历史数据）

### 实测环境

- **宿主机**：macOS arm64
- **工具链**：Blood `0.0.26`（`.blood/toolchains/0.0.26/`）、Xcode `iPhoneSimulator` SDK & `xcrun simctl`（iPhone 18 Pro Max + iPad Pro 11-inch M5 模拟器）、Android NDK `27.3.13750724`（`aarch64-linux-android28-clang` / `llvm-nm`）、Homebrew `lld 23.1.8`（`wasm-ld`）、Bun、Node.js v22、Playwright Chromium `161.0.8219.4`
- **三端工作区范围（18 个 Blood 成员）**：
  - `packages/core`（`bloodlineui.core`，`caps: []`，原生桌面 + iOS + Android + `wasm32`）
  - `packages/ui_base`（`bloodlineui.ui_base`，`caps: []`，共享 `Theme -> ui.Style`、`FrostPolicy` 光学与 65 枚矢量图标）
  - `packages/desktop`（`bloodlineui.desktop`，6 组 / 39 类 / 136 项原生桌面设计）与 `apps/studio_desktop`
  - `packages/mobile`（`bloodlineui.mobile`，6 大类 / 26 类 / 89 项原生移动设计，覆盖 Phone + Tablet 与 iOS + Android）与 `apps/studio_mobile`（纯 `caps: []` 共享库 + `cli` + `ios_lib`/`ios` + `android_lib`/`android`）
  - `packages/web_runtime`（5 个 Blood 包 + 零依赖 JS 运行时，MIT 归属见 [../packages/web_runtime/NOTICE](../packages/web_runtime/NOTICE)）
  - `packages/web`（`bloodlineui.web`，3 类别 / 21 类 / 76 项网页设计，T0=15 / T1=19 / T2=42，含响应式移动 Web）与 `apps/studio_web`（154 个 SSG 路由 + 42 个零导入 WASM 孤岛）

### 实测结果基线

| 验证项 | 实测结果 |
|---|---|
| `python3 scripts/catalog.py --check` | 通过（桌面端 **6 组、39 类场景、136 种设计**） |
| `python3 scripts/web_catalog.py --check` | 通过（网页端 **3 类别、21 类场景、76 种设计**，T0=15 / T1=19 / T2=42） |
| `python3 scripts/mobile_catalog.py --check` | 通过（原生移动端 **6 大类、26 类场景、89 种设计**，`phone=80`、`tablet=85`，全量匹配 `packages/mobile` 与 `apps/studio_mobile/catalog.blood`） |
| `python3 scripts/contrast.py` | **10 套调色板 × 33 组 = 330 组** WCAG AA/AAA 色对全通过（真源 `packages/core/theme.blood`） |
| `blood pkg fetch --offline` | 通过（22 个已锁定依赖，含 `ui.android`，离线可复现） |
| `blood check` & `blood lint` | 全工作区 **18 个成员** `ok: check` & **0 lint findings** |
| `blood test --engine native` | **271 / 271** 通过（`core` 15、`ui_base` 3、`desktop` 106、`mobile` 9、`studio` 18、`studio_mobile` 2、`studio_mobile.ios` 2、`studio_mobile.android` 1、`web` 13、`studio_web` 3、`web_runtime*` 99；0 失败） |
| 桌面原生构建、探针与 Metal 截图 | `./start.sh --build-only` 通过；`scripts/interactions.py` **120 / 120**；`scripts/verify.py` **313 / 313** 张有效 Metal PNG（零回归） |
| 网页 JS 运行时单测（`bun`） | `test-v4.mjs` **18 / 18**、`test-worker.mjs` **4 / 4**（`.js` + `.min.js`）、`test.mjs` **5 / 5** 全部通过 |
| 网页构建、`--dev` 与 Playwright 实机验收 | `./start_web.sh --build-only`（154 路由 + 零导入 `studio-web.wasm`）；`scripts/web_qa/verify_web.mjs` **154 / 154** 路由零报错与严格分层预算、**22 / 22** 活体探针、四风格/AAA/OS/RTL/ZH/390px 零溢出矩阵全绿、12 张 Chromium PNG 目视复核 |
| 移动端轨道 A：macOS 无头构建、探针与全矩阵 | `./start_mobile.sh --build-only` 通过；`scripts/interactions_mobile.py` **52 / 52** 触控/手势/IME/返回/平板分栏探针全量真实像素变化通过；`scripts/verify_mobile.py --headless` **104 / 104** 张非空白 PNG（全 89 场景 + 壳层 + 4 风格/AAA/RTL/ZH/IME/折叠屏矩阵，目视抽查无裁切与空白） |
| 移动端轨道 B：真实 iOS Simulator 闭环 | `scripts/verify_mobile.py --ios-sim` 编译 `studio_mobile.ios`（`ios-sim-arm64` 静态库 + 4/4 `blood_ios_*` 符号）并打包 `BloodlineMobileStudio.app`，在 **iPhone 18 Pro Max** 与 **iPad Pro 11-inch (M5)** 模拟器实机安装启动且存活（`2 / 2` 实机 Metal PNG 目视核验通过） |
| 移动端轨道 C：Android NDK `android-arm64` 构建与 JNI 校验 | `scripts/verify_mobile.py --android-build` 编译 `build/android/libbloodlineui_mobile.so`（AArch64 ELF 动态库）+ `build/android/bloodlineui_mobile_android.h`（**9 / 9** `bl_mobile_*` 动态符号导出），并通过 Android NDK 27.3 `aarch64-linux-android28-clang -c -Wall -Wextra -Werror` 双分支（生成头文件 + `#else` 回退声明）严格编译校验 `apps/studio_mobile/android/jni/bloodlineui_jni.c` |
| 独立外部清单消费（`/tmp` 隔离目录） | `scripts/manifest.py` 桌面、`--web` 与 `--mobile`（分别声明 5 / 3 / 5 项直接依赖，其中 `--mobile` 锁定解析共 14 项传递依赖）在 `BLOOD_PKG_ALLOW_LOCAL=1` 下均通过 `blood pkg lock && blood check && blood lint`（0 findings） |

### 验证边界与上游约束

- **尚未覆盖环境**：
  - 物理真机 iPhone / iPad、物理 Android 设备与 Android AVD 模拟器实机运行（当前 iOS 已跑通 iPhone/iPad Simulator 实机 Metal 渲染，Android 已跑通 NDK 27.3 `android-arm64` `cdylib` + C ABI 头文件 + JNI 编译校验，暂未建 AVD）；
  - 真实前台物理键鼠与多指触控硬件输入、系统实时 IME 候选窗、VoiceOver/TalkBack/NVDA 读屏、Linux/Windows 宿主机实测、签名分发包，以及推送远端后的 `--public` HTTPS 拉取。
- **Blood 0.0.26 平台约束**：
  - 原生浮层提供 2 层 z-order（常规层与 `overlay: true`），三端组件严格执行单层模态不嵌套；
  - 实时背景模糊 `frost` 为 macOS 专属且受每帧 `MAX_FROSTED = 8` 硬件槽位上限约束：桌面端仅在瞬态真浮层启用 `frost`，原生移动端通过 `bloodlineui.ui_base` 强制 `allow_frost = false` / `FrostPolicy.Disable` 并全程采用无预算上限的 `QUAD_GLASS`，AAA 高对比度自动降级为不透明实体面；
  - 桌面端 `ui.CAP_FILE_DROP` 仍处于保留位，且 `ui.desktop` 暂无原生系统托盘（`NSStatusItem`）API（桌面组件已诚实基于 `open_files` / `clipboard_read_files` / `FloatingPanel` / `register_hotkey` 建模）。
