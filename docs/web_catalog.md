# BloodlineUI 网页端场景索引 (`bloodlineui.web`)

共 3 大产品类别、21 类场景、76 种独立设计（Tier 0 零 JS：15 · Tier 1 `blood-tap`：19 · Tier 2 WASM Island：42）。

## App — Authenticated Web Apps & SaaS

| 场景 | 设计 | API | 层级 | 适用时机 |
|---|---|---|---|---|
| 响应式应用壳层 | 可折叠侧栏壳层 (Collapsible sidebar shell) | `bloodlineui.web.app_shell_sidebar` | Tier 1 (blood-tap / 0B WASM) | 吸顶顶栏 + 桌面可折叠侧栏 + 移动端抽屉导航（blood-tap 驱动）。 |
| 响应式应用壳层 | 顶部水平工作区壳层 (Horizontal workspace shell) | `bloodlineui.web.app_shell_topnav` | Tier 1 (blood-tap / 0B WASM) | 顶部主导航 + 工作区切换下拉 + 移动端菜单抽屉。 |
| 响应式应用壳层 | 双轨导航工作区 (Dual-rail workspace) | `bloodlineui.web.app_shell_workspace` | Tier 2 (WASM Island) | 窄图标导轨 + 上下文二级侧栏 + 实时视图切换状态。 |
| 响应式应用壳层 | 命令优先应用壳层 (Command-first shell) | `bloodlineui.web.app_shell_command` | Tier 2 (WASM Island) | 内置 Cmd/Ctrl+K 模糊命令面板与键盘快速跳转列表的应用框架。 |
| 账号与身份认证 | 账号登录与 OAuth SSO (Sign-in & OAuth SSO) | `bloodlineui.web.auth_signin` | Tier 2 (WASM Island) | 邮箱密码校验、密码显隐切换、OAuth 登录按钮与回跳地址提示。 |
| 账号与身份认证 | 多因素与一次性验证码校验 (MFA & OTP verification) | `bloodlineui.web.auth_mfa` | Tier 2 (WASM Island) | 6 位分段验证码输入、粘贴自动分发、重发倒计时与备用恢复码入口。 |
| 账号与身份认证 | 无密码魔法链接登录 (Passwordless magic link) | `bloodlineui.web.auth_magic_link` | Tier 2 (WASM Island) | 提交邮箱后切换至收件箱查收态，支持修改邮箱与重新发送。 |
| 账号与身份认证 | 活跃会话与设备安全 (Session & device security) | `bloodlineui.web.auth_sessions` | Tier 2 (WASM Island) | 设备会话列表，展示当前设备徽章、IP 与时间，支持单个或全部吊销。 |
| 数据表格与 URL 视图 | URL 同步分页表格 (URL-synced paginated table) | `bloodlineui.web.table_paginated` | Tier 2 (WASM Island) | 搜索、多列排序、每页条数切换与 URL 查询参数同步的分页栏。 |
| 数据表格与 URL 视图 | 分面筛选表格与批量操作条 (Faceted table & bulk bar) | `bloodlineui.web.table_filtered` | Tier 2 (WASM Island) | 预设视图标签、可移除筛选标签、三态全选与上下文批量操作条。 |
| 数据表格与 URL 视图 | 行内可展开详情表格 (Expandable detail table) | `bloodlineui.web.table_expandable` | Tier 2 (WASM Island) | 保持列对齐的行内展开详情面板，用于查看记录元数据与操作。 |
| 数据表格与 URL 视图 | 响应式表格转卡片 (Responsive table-to-cards) | `bloodlineui.web.table_responsive` | Tier 2 (WASM Island) | 桌面端整齐表格，窄屏自动重排为带字段标签的堆叠卡片。 |
| CRUD 表单与设置 | 侧滑抽屉创建表单 (Slide-over create form) | `bloodlineui.web.form_create_sheet` | Tier 2 (WASM Island) | 侧边抽屉新建表单，具备未保存草稿保护与行内服务端错误提示。 |
| CRUD 表单与设置 | 分组账号与工作区设置 (Sectioned account settings) | `bloodlineui.web.form_settings` | Tier 2 (WASM Island) | 分标签设置页（个人资料、通知、API 密钥与需输入名称确认的危险区）。 |
| CRUD 表单与设置 | 团队成员与 RBAC 角色管理 (Team & RBAC roles) | `bloodlineui.web.form_member_roles` | Tier 2 (WASM Island) | 成员邀请表单与角色选择器，明确展示待保存变更摘要。 |
| CRUD 表单与设置 | Webhook 端点配置器 (Structured endpoint builder) | `bloodlineui.web.form_webhooks` | Tier 2 (WASM Island) | 端点 URL、订阅事件勾选、掩码签名密钥复制与测试投递反馈。 |
| 通知与浮层 | 通知收件箱弹层 (Notification inbox popover) | `bloodlineui.web.notice_inbox` | Tier 2 (WASM Island) | 铃铛未读角标、全部/未读切换与逐条已读标记通知列表。 |
| 通知与浮层 | 带撤销能力的轻提示队列 (Toast stack with undo) | `bloodlineui.web.notice_toast_stack` | Tier 2 (WASM Island) | 限高角落提示队列、溢出计数徽章与行内撤销操作。 |
| 通知与浮层 | 可关闭系统公告条 (Dismissible system banner) | `bloodlineui.web.notice_system_banner` | Tier 1 (blood-tap / 0B WASM) | 顶部通栏公告与维护通知条，支持 blood-tap 一键关闭。 |
| 通知与浮层 | 单层危险确认对话框 (Single-layer confirm modal) | `bloodlineui.web.notice_confirm_modal` | Tier 2 (WASM Island) | 列出受影响对象的单层确认弹窗，支持危险操作按钮与精确文本确认。 |
| 空态、错误与状态流 | 首次使用空工作区 (First-use empty workspace) | `bloodlineui.web.state_empty_workspace` | Tier 0 (0B JS / 0B WASM) | 零 JS 空状态引导，给出单一明确主动作与次级导入入口。 |
| 空态、错误与状态流 | 错误与 404 恢复页 (Error / 404 recovery page) | `bloodlineui.web.state_error_page` | Tier 1 (blood-tap / 0B WASM) | 404/403/500 恢复布局，提供请求 ID 复制（blood-tap）与安全返回入口。 |
| 空态、错误与状态流 | 操作审计与动态时间线 (Activity & audit feed) | `bloodlineui.web.state_activity_feed` | Tier 2 (WASM Island) | 按时间序排列的审计动态流，含操作者头像、对象徽章与事件类型筛选。 |
| 新手引导与任务清单 | 初始化进度清单 (Setup progress checklist) | `bloodlineui.web.onboard_checklist` | Tier 2 (WASM Island) | 真实完成进度统计、可展开任务项与全部完成后的收起态。 |
| 新手引导与任务清单 | 多步骤初始化向导 (Multi-step onboarding) | `bloodlineui.web.onboard_wizard` | Tier 2 (WASM Island) | 三步式工作区创建向导，上一步/下一步切换完整保留草稿输入。 |
| 新手引导与任务清单 | 有限步骤上下文引导卡 (Finite contextual guide) | `bloodlineui.web.onboard_tour_card` | Tier 1 (blood-tap / 0B WASM) | 非阻塞式第 N/M 步引导卡片，每步均支持上一步、下一步与随时跳过。 |

## Content — Marketing, Editorial & Docs

| 场景 | 设计 | API | 层级 | 适用时机 |
|---|---|---|---|---|
| 站点顶栏与导航 | 吸顶透明站点顶栏 (Sticky site header) | `bloodlineui.web.site_header_sticky` | Tier 0 (0B JS / 0B WASM) | 支持毛玻璃光学与高对比回退的吸顶站点顶栏，含品牌、主链与主动作。 |
| 站点顶栏与导航 | 分类多栏大菜单 (Categorized mega-menu) | `bloodlineui.web.site_header_megamenu` | Tier 1 (blood-tap / 0B WASM) | 多栏产品与资源弹层菜单，blood-tap 切换展开并支持 Escape 关闭。 |
| 站点顶栏与导航 | 移动端响应式抽屉导航 (Responsive mobile drawer) | `bloodlineui.web.site_header_mobile` | Tier 1 (blood-tap / 0B WASM) | 窄屏汉堡按钮展开无障碍全高抽屉菜单，零 WASM 体积。 |
| 首屏与转化行动条 | 居中编辑式首屏 (Centered editorial hero) | `bloodlineui.web.hero_centered` | Tier 0 (0B JS / 0B WASM) | 眉标公告、大号主标题、精炼副文案与主次行动按钮，纯静态零 JS。 |
| 首屏与转化行动条 | 双栏首屏与视觉预览 (Split hero with signup) | `bloodlineui.web.hero_split` | Tier 1 (blood-tap / 0B WASM) | 左文案与快速入口、右视觉预览框架，移动端自动纵向折行。 |
| 首屏与转化行动条 | 版本发布与安装命令首屏 (Release & install hero) | `bloodlineui.web.hero_release` | Tier 1 (blood-tap / 0B WASM) | 版本徽章、CLI 安装命令一键复制（blood-tap）与文档入口。 |
| 首屏与转化行动条 | 底部行动号召横带 (Conversion CTA band) | `bloodlineui.web.cta_band` | Tier 0 (0B JS / 0B WASM) | 高对比页面底部转化带，明确下一步操作与范围说明。 |
| 特性网格与便当布局 | 三栏结构化特性网格 (Structured feature grid) | `bloodlineui.web.features_grid` | Tier 0 (0B JS / 0B WASM) | 三栏响应式特性卡片网格，统一图标、标题与精炼说明。 |
| 特性网格与便当布局 | 非对称便当格布局 (Asymmetric bento grid) | `bloodlineui.web.features_bento` | Tier 0 (0B JS / 0B WASM) | CSS Grid 跨栏亮点卡与关键指标组合，移动端流畅回退单列。 |
| 特性网格与便当布局 | 图文交替展示行 (Alternating showcase rows) | `bloodlineui.web.features_alternating` | Tier 0 (0B JS / 0B WASM) | 左右交替的视觉与说明分节，辅以易扫读的核验要点列表。 |
| 定价与方案对比 | 阶梯定价与按月/按年切换 (Tiered pricing + billing switch) | `bloodlineui.web.pricing_tiers` | Tier 1 (blood-tap / 0B WASM) | blood-tap 切换月付/年付计费周期，同步展示三档清晰方案。 |
| 定价与方案对比 | 方案能力对比矩阵 (Plan comparison matrix) | `bloodlineui.web.pricing_matrix` | Tier 0 (0B JS / 0B WASM) | 语义化表格与吸顶表头，逐项对比各档方案额度与能力。 |
| 定价与方案对比 | 交互式用量与费用估算器 (Usage estimator) | `bloodlineui.web.pricing_calculator` | Tier 2 (WASM Island) | 席位与用量滑块实时计算透明分项月度与年度费用。 |
| 定价与方案对比 | 自助版与企业定制双卡对比 (Self-serve vs enterprise) | `bloodlineui.web.pricing_enterprise` | Tier 0 (0B JS / 0B WASM) | 聚焦双卡布局，将标准自助方案与安全合规/SLA 定制清单并排对照。 |
| 常见问题与客户证言 | 无障碍 FAQ 手风琴 (Accessible FAQ accordion) | `bloodlineui.web.faq_accordion` | Tier 1 (blood-tap / 0B WASM) | 具备 aria-expanded 语义的问答展开折叠列表（blood-tap 驱动）。 |
| 常见问题与客户证言 | 可检索分类帮助中心 FAQ (Filterable help FAQ) | `bloodlineui.web.faq_searchable` | Tier 2 (WASM Island) | 分类胶囊与实时关键词搜索过滤帮助条目，无匹配时提供一键重置。 |
| 常见问题与客户证言 | 客户案例与量化证言网格 (Customer proof grid) | `bloodlineui.web.testimonials_grid` | Tier 0 (0B JS / 0B WASM) | 引述卡片附作者头像、职位归属与具体量化成果指标。 |
| 技术文档布局 | 三栏技术文档与目录定位 (3-column docs + TOC spy) | `bloodlineui.web.docs_layout` | Tier 1 (blood-tap / 0B WASM) | 左侧目录树、68ch 舒适正文与右侧吸顶本页导航。 |
| 技术文档布局 | 语义化文档提示块 (Semantic doc callouts) | `bloodlineui.web.docs_callouts` | Tier 0 (0B JS / 0B WASM) | 说明/技巧/警告/危险四类文档提示块，采用逻辑起始边框与语义图标。 |
| 技术文档布局 | 多标签代码块与一键复制 (Tabbed code block + copy) | `bloodlineui.web.docs_code_block` | Tier 1 (blood-tap / 0B WASM) | 多语言/包管理器标签切换、等宽代码块与带成功反馈的复制按钮。 |
| 技术文档布局 | 上下篇跳转与文档反馈 (Prev/Next & doc feedback) | `bloodlineui.web.docs_pager` | Tier 1 (blood-tap / 0B WASM) | 上一篇/下一篇文档卡片与轻量级“是否有帮助”反馈控件。 |
| 博客与长文排版 | 长文排版正文 (Longform article prose) | `bloodlineui.web.article_prose` | Tier 0 (0B JS / 0B WASM) | 68ch 阅读节奏，完整涵盖导语、多级标题、引用、图注与脚注。 |
| 博客与长文排版 | 阅读进度与链接分享条 (Reading progress & share) | `bloodlineui.web.article_reading_bar` | Tier 1 (blood-tap / 0B WASM) | 吸顶阅读进度提示、预计阅读时长与一键复制文章链接。 |
| 博客与长文排版 | 编辑精选文章索引 (Editorial post index) | `bloodlineui.web.article_index` | Tier 1 (blood-tap / 0B WASM) | 头条精选文章与带主题标签切换的响应式文章列表网格。 |
| 博客与长文排版 | 作者署名卡与延伸阅读 (Author card & related) | `bloodlineui.web.article_author_footer` | Tier 0 (0B JS / 0B WASM) | 作者头像简介、语义化发布/更新时间与相关延伸阅读列表。 |
| 站点页脚 | 多栏站点地图页脚 (Multi-column sitemap footer) | `bloodlineui.web.footer_columns` | Tier 0 (0B JS / 0B WASM) | 多栏链接导航、品牌标识、法律条款与语言/主题入口。 |
| 站点页脚 | 带邮件订阅表单的页脚 (Newsletter footer) | `bloodlineui.web.footer_newsletter` | Tier 2 (WASM Island) | 站点地图页脚集成邮箱格式校验订阅表单与明确订阅确认态。 |
| 站点页脚 | 紧凑单行法律页脚 (Compact legal footer) | `bloodlineui.web.footer_minimal` | Tier 0 (0B JS / 0B WASM) | 适用于专注型应用与文档站的单行版权、服务状态与法律链接。 |

## Commerce — Catalog, Checkout, Booking & Community

| 场景 | 设计 | API | 层级 | 适用时机 |
|---|---|---|---|---|
| 商品目录与分面筛选 | 商品目录网格 (Product catalog grid) | `bloodlineui.web.catalog_grid` | Tier 2 (WASM Island) | 响应式商品卡片，展示规格色块、评分、库存徽章与快速加购反馈。 |
| 商品目录与分面筛选 | 分面筛选侧栏 (Faceted filter sidebar) | `bloodlineui.web.catalog_facets` | Tier 2 (WASM Island) | 类目多选、价格区间、评分筛选、仅看有货开关、已选标签与一键清空。 |
| 商品目录与分面筛选 | 排序与视图切换工具栏 (Sort & view toolbar) | `bloodlineui.web.catalog_sort_bar` | Tier 2 (WASM Island) | 实时匹配商品数、排序菜单与网格/列表视图切换控制。 |
| 商品目录与分面筛选 | 商品规格参数对比表 (Product spec compare) | `bloodlineui.web.catalog_compare` | Tier 2 (WASM Island) | 固定 2–4 款商品进行对齐参数对比，支持“仅看差异项”开关。 |
| 商品详情页 | 商品图库与缩略图切换 (Media gallery & thumbs) | `bloodlineui.web.pdp_gallery` | Tier 1 (blood-tap / 0B WASM) | 主图展示区、可选缩略图条与 blood-tap 零 WASM 快速切换。 |
| 商品详情页 | SKU 规格与尺码选择器 (Variant & size selector) | `bloodlineui.web.pdp_variants` | Tier 2 (WASM Island) | 材质色块与尺码选择，支持缺货/低库存提示并联动更新 SKU 与价格。 |
| 商品详情页 | 吸顶购买操作盒 (Sticky purchase box) | `bloodlineui.web.pdp_buybox` | Tier 2 (WASM Island) | 价格展示、受限数量步进器、实时加购反馈与配送退换政策说明。 |
| 商品详情页 | 分标签商品参数与售后说明 (Tabbed product specs) | `bloodlineui.web.pdp_specs_tabs` | Tier 1 (blood-tap / 0B WASM) | blood-tap 标签页切换技术规格、尺寸明细、物流与保养说明。 |
| 购物车与金额汇总 | 侧滑购物车抽屉 (Slide-over cart drawer) | `bloodlineui.web.cart_drawer` | Tier 2 (WASM Island) | 侧边抽屉购物车，支持数量调整、移除撤销、实时小计与去结算入口。 |
| 购物车与金额汇总 | 全页购物车与优惠码 (Full-page cart & promo) | `bloodlineui.web.cart_page` | Tier 2 (WASM Island) | 双栏购物车布局、免邮进度条、优惠码校验与稍后购买清单。 |
| 购物车与金额汇总 | 顶栏迷你购物车弹层 (Header mini-cart popover) | `bloodlineui.web.cart_mini_popover` | Tier 2 (WASM Island) | 顶栏购物袋数量角标展开近期加购预览与快速查看购物车入口。 |
| 结账与订单确认 | 多步骤结账流程框架 (Multi-step checkout frame) | `bloodlineui.web.checkout_stepper` | Tier 2 (WASM Island) | 四步结账进度指示与已完成步骤摘要折叠，支持随时跳转修改。 |
| 结账与订单确认 | 收货地址与配送方式选择 (Address & delivery options) | `bloodlineui.web.checkout_shipping` | Tier 2 (WASM Island) | 收货地址校验表单与配送时效单选卡，实时重算订单总额。 |
| 结账与订单确认 | 支付方式与账单地址 (Payment method & billing) | `bloodlineui.web.checkout_payment` | Tier 2 (WASM Island) | 银行卡/快捷支付/对公账单切换、账单地址同收货开关与字段级校验。 |
| 结账与订单确认 | 订单回执与明细单 (Order receipt summary) | `bloodlineui.web.checkout_receipt` | Tier 1 (blood-tap / 0B WASM) | 下单后商品与金额明细、订单号一键复制（blood-tap）及物流追踪入口。 |
| 预约日程与评价 | 入住日期区间与房态日历 (Date-range availability) | `bloodlineui.web.booking_date_range` | Tier 2 (WASM Island) | 基于核心日历逻辑的月历选区，禁用不可订日期并实时计算总价。 |
| 预约日程与评价 | 时段预约与人数选择 (Time-slot & guest picker) | `bloodlineui.web.booking_time_slots` | Tier 2 (WASM Island) | 早中晚时段胶囊、明确时区标注、人数步进器与时段锁定确认。 |
| 预约日程与评价 | 评分分布直方图与筛选 (Rating histogram & filter) | `bloodlineui.web.reviews_summary` | Tier 2 (WASM Island) | 可点击筛选的五星至一星分布条、仅看已购认证开关与排序控制。 |
| 预约日程与评价 | 用户评价卡片与有用投票 (Review cards & helpfulness) | `bloodlineui.web.reviews_list` | Tier 2 (WASM Island) | 展示星级、规格标签、有用投票切换与商家回复的评价卡片列表。 |
| 社区动态与评论串 | 社区动态流 (Community post stream) | `bloodlineui.web.social_feed` | Tier 2 (WASM Island) | 结构化动态卡片，含作者信息、附件预览、点赞表态与收藏切换。 |
| 社区动态与评论串 | 嵌套评论讨论串 (Nested comment thread) | `bloodlineui.web.social_thread` | Tier 2 (WASM Island) | 逻辑缩进层级回复、分支折叠、行内回复触发与永久链接复制。 |
| 社区动态与评论串 | 评论与发帖编辑器 (Comment & post composer) | `bloodlineui.web.social_composer` | Tier 2 (WASM Island) | 多行输入、实时字数预算提示、附件标签与发布/取消操作栏。 |
