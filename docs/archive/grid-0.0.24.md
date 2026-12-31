# Studio 布局对照与本机验收（Blood 0.0.24 历史归档）

> 本文档为只读历史归档，记录 Blood 0.0.24 时期（`464f64e` vs `afaa4ad`）的桌面布局对照验收。当前双端验收基线见 [../verification.md](../verification.md)。

原始布局验收使用 macOS 和 Blood 0.0.24，基线 `464f64e`，新版代码 `afaa4ad`。保留 25 类场景、85 个设计及原有场景 ID。新增的导航和数字基础控件不单独计入设计数。下表保留原始布局归档。Blood 0.0.25 的三张改后截图与归档逐字节一致。当前 0.0.26 的文字边缘有像素差异，详见[历史升级复验](acceptance-history.md)。

## 同一场景，1200 × 800

| 观察点 | 改前 | 改后 |
|---|---|---|
| 记录表 | [原始截图](grid/records-before.png) | [改后归档](grid/records-after.png) |
| 趋势图，深色 | [原始截图](grid/trend-dark-before.png) | [改后归档](grid/trend-dark-after.png) |
| 输出名核验队列 | [原始截图](grid/flow-active-queue-before.png) | [改后归档](grid/flow-active-queue-after.png) |

![记录列表与工具条](grid/records-after.png)

- **记录表**　改前标题从约 x=110 起，表格从 x=28 起。改后标题、首个变体文字、提示、排序按钮和表格的左边缘均在 x=285。选中文件详情与排序同行，文件名只显示一次。1× 截图在 x=470 处首行选中色的起点从 y=338 移到 y=255，提前 83 点。
- **导航**　960 点起固定 256 点侧栏，另留 1 点分隔线。1200 点窗的示例净宽为 887 点。窄窗回到顶栏，侧栏不占用阅读空间。低于 480 点净宽时，记录的集合名移到文件名下方，工具条详情移到下一行。分组和示例区域分别滚动。
- **读数**　日期、分数和比较读数使用右对齐的等宽列。趋势图通过点击折线区域或日期行更新选中点、日期、事件和主数字。队列用同一份已核验数据生成主数字和进度，取消和冲突都不算完成。
- **层级**　树节点的折叠与选择独立，收起父级后仍保留所选文档的详情。统一同级行高、卡片圆角和控件间距，次要说明用可读的前景色。详见[设计与交互准则](../design.md)。

## 复现

从仓库根目录运行，需在本地 Git 历史中保留基线提交。去掉 `--snap` 可交互试用，关闭一个窗口后再打开另一个。旧版使用临时源码快照与独立构建缓存，不切换当前分支。可分别用 `BLOOD_BEFORE` 和 `BLOOD` 指定 0.0.24 和 0.0.26 的可执行文件。

```sh
mkdir -p artifacts/grid
./scripts/before.sh --scene pattern:data-record-columns --snap artifacts/grid/old.png
./start.sh --scene pattern:data-record-columns --snap artifacts/grid/new.png
./start.sh --scene pattern:data-history-trend --dark --snap artifacts/grid/trend.png
./start.sh --scene pattern:flow-active-queue --width 380 --snap artifacts/grid/queue.png

python3 scripts/contrast.py
python3 scripts/interactions.py --output artifacts/grid/interactions
python3 scripts/verify.py --output artifacts/grid/verification
```

## 原始布局验收范围（Blood 0.0.24）

- 本机 `blood check`、`blood lint`（零提示）、`blood test --guard`（16/16）和 `./start.sh` 构建通过。几何断言检查 380、640、959、960、1200、1440 点宽度下的内容宽度与表头、数值列位置。键盘断言覆盖展开、折叠、焦点及草稿保留。另测 1200 点宽窗口中的 320、680 点窄栏，核对正负值共用零点、零值无填充和读数不越界。
- 197/197 张原生离屏 PNG 通过尺寸、文件完整性与渲染返回值检查，包括 85 个设计的两种外观、两张目录和 25 张 640 点宽代表图。另抽查 380 点窄窗、959 与 960 点断点两侧、1440 点深色批量页。只对代表性界面做了人工视觉检查。分别从基线与新版代码重建记录表、深色趋势图和核验队列，6 张 PNG 均与上表对应的文件逐字节一致。
- 34/34 个原生场景输入探针通过，包括换肤与重选保留草稿、选中文档后折叠、排序与筛选、空结果与清除、等待取消、失败重试、队列与批量冲突重试和危险确认。guard 另检查了重试后进度仍为 1/4，逐项核验后依次到达 2/4、3/4 与 4/4。输入通过 `ui.Scene` 注入。默认入口启动后，桌面工具未能绑定独立可执行文件，前台物理键鼠、真实 IME 和 VoiceOver 未验收。
- 52 组静态前景与背景配色中，浅色最低 4.70∶1，深色最低 5.46∶1。未覆盖所有交互过渡色或系统辅助功能设置。
- 独立应用以本地 Git URI 固定 `afaa4ad`，使用隔离包缓存和 README 示例。12 个依赖核验、`pkg lock`、`load`、`check`、`lint`、构建通过。未测试 Windows、Linux、远端消费、签名或安装包。
