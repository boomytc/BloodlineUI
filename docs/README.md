# BloodlineUI 文档总索引

本仓库文档按目标受众严格分层，避免普通用户、开发者与 AI Agent 的信息混杂，同时将过往版本流水归档至 `docs/archive/`。

## 面向普通用户 / 评估者

| 文档 | 说明 | 维护方式 |
|---|---|---|
| [../README.md](../README.md) | 项目简介、一键启动桌面 / 移动 / 网页组件工作室与角色导航 | 手写 |
| [catalog.md](catalog.md) | 桌面端组件目录（6 组 / 39 类 / 136 项设计） | `scripts/catalog.py` 自动生成 |
| [mobile_catalog.md](mobile_catalog.md) | 移动端组件目录（iOS / Android，手机与平板/折叠屏，6 类别 / 26 族 / 89 项设计） | `scripts/mobile_catalog.py` 自动生成 |
| [web_catalog.md](web_catalog.md) | 网页端组件目录（3 类别 / 21 族 / 76 项设计，含 Tier 0/1/2） | `scripts/web_catalog.py` 自动生成 |

## 面向开发者（接入方与贡献者）

| 文档 | 说明 | 维护方式 |
|---|---|---|
| [developer.md](developer.md) | 仓库架构、工具链与缓存隔离、桌面/移动/网页独立应用集成示例、全量三端验证命令 | 手写 |
| [design.md](design.md) | 三端职责划分、统一 `Theme`/`MobileEnv`/`StylePreset`/AAA/RTL 映射、Liquid Glass 与 Islands 纪律 | 手写 |
| [verification.md](verification.md) | Blood 0.0.30 迁移与 0.0.26 三端基线实测数据、平台验证边界与上游约束 | 手写 |
| [../packages/web_runtime/NOTICE](../packages/web_runtime/NOTICE) | 自实现网页运行时对 MIT 许可 `anomalyco/blood-web` 的归属与来源 SHA 声明 | 手写 |

## 面向 AI Agent / 自动化工具

| 文档 | 说明 | 维护方式 |
|---|---|---|
| [../AGENTS.md](../AGENTS.md) | 强制规则：包边界、原创与依赖守则、组件约束、验证闸门与 Git 政策 | 手写 |
| [llms.txt](llms.txt) | 机器可读索引：架构摘要、`core`/`ui_base`/`desktop`/`mobile`/`web` 全量公开 API 与命令速查 | 手写（同步于源码与目录） |
| [catalog.json](catalog.json) · [patterns/](patterns/) | 桌面端结构化场景清单真源（供 `scripts/catalog.py` 与 `scripts/verify.py` 消费） | `patterns/*.json` 手写，`catalog.json` 生成 |
| [mobile_catalog.json](mobile_catalog.json) · [mobile_patterns/](mobile_patterns/) | 移动端结构化场景清单真源（供 `scripts/mobile_catalog.py` 与 `scripts/verify_mobile.py` 消费） | `mobile_patterns/*.json` 手写，`mobile_catalog.json` 生成 |
| [web_catalog.json](web_catalog.json) | 网页端结构化场景清单真源（供 `scripts/web_catalog.py` 与 `scripts/web_qa/verify_web.mjs` 消费） | 手写 |

## 历史归档（只读参考）

| 文档 | 说明 |
|---|---|
| [archive/acceptance-history.md](archive/acceptance-history.md) | 2026-12-27 至 2026-12-30 过往阶段验收记录与 Blood 0.0.24 / 0.0.25 / 0.0.26 升级对比 |
| [archive/grid-0.0.24.md](archive/grid-0.0.24.md) | Blood 0.0.24 基线（`464f64e` vs `afaa4ad`）布局对照说明与 `./scripts/before.sh` 复现步骤（配图见 `archive/grid/`） |
