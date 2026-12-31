# BloodlineUI 原生移动端场景索引 (`bloodlineui.mobile`)

共 6 大类、26 类场景、89 种差异化设计（支持手机 Phone：80 · 支持平板/折叠屏 Tablet：85 · 全量覆盖 iOS + Android）。

## Navigation — Mobile Navigation & Shell

| 场景 | 设计 | API | 形态 | 适用时机 |
|---|---|---|---|---|
| 底部标签栏 | 标准底部标签栏 (Standard bottom tab bar) | `bloodlineui.mobile.tab_bar_standard` | Phone | 贴合底部安全区的全宽标签栏，提供图标与短标签及 >=44pt/48dp 触控热区。 |
| 底部标签栏 | 悬浮玻璃胶囊标签栏 (Floating glass pill tab bar) | `bloodlineui.mobile.tab_bar_glass_pill` | Phone / Tablet | 悬浮于滚动内容之上的胶囊标签坞，采用移动端 QUAD_GLASS 光学并在 AAA 下降级为实体面。 |
| 底部标签栏 | 带徽标计数标签栏 (Badged destination tab bar) | `bloodlineui.mobile.tab_bar_badged` | Phone | 为各导航目的地附加未读数字徽标与状态红点，同时保持图标基线稳定不偏移。 |
| 底部标签栏 | 居中创作按钮标签栏 (Center-action creation tab bar) | `bloodlineui.mobile.tab_bar_center_action` | Phone | 四项主导航分列两侧、中央嵌入高对比主创作按钮，适用于拍摄、发布或扫码入口。 |
| 顶部导航与大标题 | 平台自适应顶栏 (Adaptive top navigation bar) | `bloodlineui.mobile.top_nav_standard` | Phone / Tablet | 自动适配平台标题对齐（iOS 居中 / Android 起始对齐）、返回槽位与右侧快捷操作。 |
| 顶部导航与大标题 | 可折叠大标题顶栏 (Collapsible large title header) | `bloodlineui.mobile.top_nav_large_title` | Phone / Tablet | 首屏展示大字号分区标题，随列表下滚平滑收拢为紧凑吸顶导航栏。 |
| 顶部导航与大标题 | 集成搜索框顶栏 (Search-integrated navigation bar) | `bloodlineui.mobile.top_nav_search` | Phone / Tablet | 在顶栏内置触控搜索框、清除按钮与筛选入口，适合高频检索型主页面。 |
| 顶部导航与大标题 | 分段视图切换顶栏 (Segmented scope header) | `bloodlineui.mobile.top_nav_segmented` | Phone / Tablet | 顶栏内置触控分段切换胶囊，用于在同一页面内即时切换并列视图模式。 |
| 推入导航栈与返回 | 层级推入导航栈 (Hierarchical push stack) | `bloodlineui.mobile.nav_stack_push` | Phone / Tablet | 基于 NavStackState 驱动的多级推入与逐级返回栈，提供深度指示与一键回根页。 |
| 推入导航栈与返回 | 左缘侧滑交互返回 (Interactive edge swipe-back) | `bloodlineui.mobile.nav_stack_swipe_back` | Phone / Tablet | iOS 风格边缘侧滑返回，实时露出下层页面并依据拖动进度决定提交返回或回弹。 |
| 推入导航栈与返回 | 预测性返回缩放预览 (Predictive back preview card) | `bloodlineui.mobile.nav_stack_predictive_back` | Phone / Tablet | Android 预测性返回手势预览，随进度将当前页平滑缩放至 0.90 倍并展示边缘返回指示。 |
| 推入导航栈与返回 | 独立子流程导航栈 (Scoped modal flow stack) | `bloodlineui.mobile.nav_stack_nested_flow` | Phone / Tablet | 独立于主标签页的多步子流程导航栈，支持步进推进、取消确认与完成后退出。 |
| 顶部滑动页签 | 下划线指示滑动页签 (Underline indicator tabs) | `bloodlineui.mobile.top_tabs_underline` | Phone / Tablet | 带强调色底部滑块指示的横向分类页签条，适用于多频道内容快速切换。 |
| 顶部滑动页签 | 胶囊式分段页签条 (Scrollable pill tabs) | `bloodlineui.mobile.top_tabs_pills` | Phone / Tablet | 高对比度胶囊按钮组成的横向切换条，适合拇指单手切换子频道或时间范围。 |
| 顶部滑动页签 | 图文双层频道页签条 (Icon-and-label category strip) | `bloodlineui.mobile.top_tabs_icon_strip` | Phone / Tablet | 上图标下文字的双层横向频道条，便于出行、电商与媒体类目一眼识别。 |

## Forms — Touch Forms, Controls & IME

| 场景 | 设计 | API | 形态 | 适用时机 |
|---|---|---|---|---|
| 基础触控控件 | 触控开关与即时切换 (Touch switches & toggles) | `bloodlineui.mobile.touch_controls_switches` | Phone / Tablet | 整行可点击的开关设置项，满足 >=44pt/48dp 触控热区、平台开关形态与整行按压反馈。 |
| 基础触控控件 | 单选与多选触控清单 (Touch radios & checklists) | `bloodlineui.mobile.touch_controls_radios` | Phone / Tablet | 宽行距单选卡片与多选复选框列表，避免拇指操作误触并提供清晰选中态。 |
| 基础触控控件 | 连续与分段触控滑块 (Continuous & stepped sliders) | `bloodlineui.mobile.touch_controls_sliders` | Phone / Tablet | 加粗滑轨与大尺寸拇指手柄，配实时数值显示及快捷刻度点选，适合音量与亮度调节。 |
| 基础触控控件 | 可选与可移除标签胶囊 (Selectable & removable chips) | `bloodlineui.mobile.touch_controls_chips` | Phone / Tablet | 支持自动换行的多选偏好胶囊与可移除标签组，选中态带勾选图标与独立删除热区。 |
| 分组表单与校验 | 内嵌分组移动表单 (Inset grouped mobile form) | `bloodlineui.mobile.mobile_form_grouped` | Phone / Tablet | 按主题分组的圆角卡片表单，配备分区标题、清晰标签与底部主提交按钮。 |
| 分组表单与校验 | 即时行内校验表单 (Live inline validation form) | `bloodlineui.mobile.mobile_form_inline_errors` | Phone / Tablet | 实时校验字段并展示行内错误说明、顶部摘要提示与图标状态，不单纯依赖颜色区分。 |
| 分组表单与校验 | 分步引导表单向导 (Multi-step onboarding wizard) | `bloodlineui.mobile.mobile_form_wizard_steps` | Phone / Tablet | 带顶部进度条与底部上一步/下一步拇指按钮的分步表单，降低长表单单屏认知负担。 |
| 分组表单与校验 | 个人资料与头像编辑 (Profile & avatar editor form) | `bloodlineui.mobile.mobile_form_profile_edit` | Phone / Tablet | 组合头像更换区、简介字数计数、可见性开关与未保存变更提醒的账号资料表单。 |
| IME 底部输入栏 | 键盘联动聊天输入栏 (IME-docked chat composer) | `bloodlineui.mobile.ime_bar_chat` | Phone / Tablet | 随 MobileEnv.ime_bottom 自动顶起的聊天输入条，含附件按钮、文本槽与发送按钮。 |
| IME 底部输入栏 | 带回复上下文评论栏 (Reply-context comment bar) | `bloodlineui.mobile.ime_bar_comment` | Phone / Tablet | 贴合软键盘顶部的评论输入栏，展示正在回复对象提示条、@提及快捷项与字数限制。 |
| IME 底部输入栏 | 快捷速记键盘工具坞 (Quick-capture note dock) | `bloodlineui.mobile.ime_bar_quick_note` | Phone / Tablet | 附着于软键盘上方的速记工具栏，单手可点选清单、标签与优先级胶囊。 |
| IME 底部输入栏 | 6 位短信验证码大格输入 (6-digit OTP verification pad) | `bloodlineui.mobile.ime_bar_otp_code` | Phone / Tablet | 六个大尺寸验证码方格，带当前焦点高亮、自动填充提示与重发倒计时。 |
| 选择器与步进器 | 滚轮与日历日期选择 (Date wheel & month picker) | `bloodlineui.mobile.picker_wheel_date` | Phone / Tablet | 基于核心日历算法的触控年月日选择器，支持闰年校验与一键回到今天。 |
| 选择器与步进器 | 预约时段网格选择 (Appointment time-slot grid) | `bloodlineui.mobile.picker_time_slots` | Phone / Tablet | 按上午、下午、晚间分组的三列触控时段网格，明确区分可选、已选与已满状态。 |
| 选择器与步进器 | 数量与人数触控步进器 (Quantity & guest steppers) | `bloodlineui.mobile.picker_stepper_cart` | Phone / Tablet | 大热区加减步进控件，严格约束上下限并联动汇总金额，适合购物车与同行人数选择。 |
| 选择器与步进器 | 主题色卡触控选择器 (Accessible swatch & accent picker) | `bloodlineui.mobile.picker_color_swatches` | Phone / Tablet | 触控友好色块网格，配选中外环、十六进制色值与实时对比度达标徽标。 |
| 移动搜索与筛选 | 历史记录与联想搜索页 (Recent & suggested search) | `bloodlineui.mobile.mobile_search_suggestions` | Phone / Tablet | 移动全屏搜索页，内置取消返回、可清空搜索历史与即时联想词建议行。 |
| 移动搜索与筛选 | 搜索栏与横向筛选胶囊 (Search bar with filter chips) | `bloodlineui.mobile.mobile_search_filter_chips` | Phone / Tablet | 搜索框下方紧接横向排序与条件筛选胶囊条，展示已启用条件数并支持一键重置。 |
| 移动搜索与筛选 | 分范围搜索结果切换 (Scoped search result tabs) | `bloodlineui.mobile.mobile_search_scoped_results` | Phone / Tablet | 按全部、联系人、文件与消息分范围过滤搜索结果，展示命中计数与直达条目。 |

## Collections — Lists, Cards & Media

| 场景 | 设计 | API | 形态 | 适用时机 |
|---|---|---|---|---|
| 分组设置与列表 | 内嵌圆角分组设置列表 (Inset grouped settings list) | `bloodlineui.mobile.list_inset_grouped` | Phone / Tablet | 带分区标题、行间细分割线、右侧当前值与跳转箭头的圆角内嵌设置列表。 |
| 分组设置与列表 | 图标与元数据详情行 (Rich icon & metadata rows) | `bloodlineui.mobile.list_icon_metadata` | Phone / Tablet | 组合着色图标徽章、主副文案层级、状态标签与时间戳的复合信息列表行。 |
| 分组设置与列表 | 可折叠分组手风琴列表 (Collapsible section accordion) | `bloodlineui.mobile.list_expandable_sections` | Phone / Tablet | 点击大热区表头即可就地展开或收起子条目，适合 FAQ、权限分组与账单明细。 |
| 分组设置与列表 | 字母索引通讯录列表 (Section-indexed directory list) | `bloodlineui.mobile.list_indexed_contacts` | Phone / Tablet | 按首字母分组的头像联系人列表，右侧附快速字母跳转索引条便于单手定位。 |
| 滑动操作与多选 | 双向滑动操作列表行 (Leading & trailing swipe row) | `bloodlineui.mobile.list_swipe_actions` | Phone / Tablet | 基于 SwipeActionState 驱动的双向滑动行，右滑置顶/标已读、左滑标星/静音并支持自动回弹。 |
| 滑动操作与多选 | 左滑归档与删除操作 (Archive & destructive swipe) | `bloodlineui.mobile.list_swipe_archive_delete` | Phone / Tablet | 收件箱风格左滑操作抽屉，并排提供归档与危险态删除按钮并衔接撤销回调。 |
| 滑动操作与多选 | 多选编辑与底部批量条 (Multi-select batch edit mode) | `bloodlineui.mobile.list_multi_select_toolbar` | Phone / Tablet | 进入编辑模式后显示行首勾选圆圈、顶部已选计数与底部批量移动/分享/删除栏。 |
| 滑动操作与多选 | 触控拖拽排序列表 (Touch reorderable queue) | `bloodlineui.mobile.list_reorder_handles` | Phone / Tablet | 带独立排序手柄与上移/下移热区的优先级列表，底层复用 core reorder_vec 保持顺序稳定。 |
| 下拉刷新与分页流 | 下拉刷新动态流 (Pull-to-refresh activity feed) | `bloodlineui.mobile.feed_pull_refresh` | Phone / Tablet | 由 PullRefreshState 驱动的下拉刷新指示器，清晰呈现下拉进度、松手即刷与刷新加载态。 |
| 下拉刷新与分页流 | 分页加载与触底提示流 (Paginated load-more stream) | `bloodlineui.mobile.feed_load_more` | Phone / Tablet | 底部在加载更多按钮、行内加载中状态与已加载全部结束标记间清晰切换。 |
| 下拉刷新与分页流 | 吸顶日期分组时间流 (Timeline with sticky day headers) | `bloodlineui.mobile.feed_sticky_headers` | Phone / Tablet | 按日期分组吸顶展示的时间线内容流，附每组条目计数与快速组间切换。 |
| 卡片流与轮播 | 露边横向滑动卡片轮播 (Peeking horizontal carousel) | `bloodlineui.mobile.cards_horizontal_carousel` | Phone / Tablet | 右侧露出下一张卡片边缘以提示可横滑的卡片轮播，配页码指示点与收藏按钮。 |
| 卡片流与轮播 | 自适应双列/三列卡片网格 (Adaptive 2/3-column card grid) | `bloodlineui.mobile.cards_two_column_grid` | Phone / Tablet | 手机双列、平板自动扩展为三/四列的商品与内容卡片网格，保持统一封面比例与价格元数据。 |
| 卡片流与轮播 | 焦点头图与推荐卡片 (Editorial featured hero card) | `bloodlineui.mobile.cards_featured_hero` | Phone / Tablet | 顶部焦点大图卡片配高对比遮罩标题，下方衔接次级推荐故事卡片列表。 |
| 媒体画廊与缩放 | 方格相册与多选网格 (Square photo & album grid) | `bloodlineui.mobile.gallery_photo_grid` | Phone / Tablet | 紧凑方格缩略图相册，支持勾选序号徽章、视频时长标记以及手机/平板自适应列数。 |
| 媒体画廊与缩放 | 捏合缩放媒体预览器 (Pinch-to-zoom media viewer) | `bloodlineui.mobile.gallery_pinch_viewer` | Phone / Tablet | 由 PinchZoomState 驱动的全屏媒体查看器，支持缩放倍率 HUD、双击放大还原与底部操作条。 |
| 媒体画廊与缩放 | 竖屏短视频播放视图 (Vertical video reel player) | `bloodlineui.mobile.gallery_video_reel` | Phone | 全屏竖版视频播放壳层，右侧布局点赞/评论/分享拇指操作列，底部含进度条与静音切换。 |

## Overlays — Gestures, Sheets & System Feedback

| 场景 | 设计 | API | 形态 | 适用时机 |
|---|---|---|---|---|
| 多档位底部抽屉 | 三档位可拖拽底部抽屉 (Peek / Half / Full detent sheet) | `bloodlineui.mobile.sheet_detent_half_full` | Phone / Tablet | 由 SheetDetentState 驱动的 Peek/Half/Full 三档底部抽屉，配顶栏拖柄与档位切换。 |
| 多档位底部抽屉 | 可滚动内容底部抽屉 (Scrollable content bottom sheet) | `bloodlineui.mobile.sheet_detent_scrollable` | Phone / Tablet | 顶部固定标题栏、中部独立滚动列表区与底部安全区主按钮组成的长内容抽屉。 |
| 多档位底部抽屉 | 多维筛选条件抽屉 (Faceted filter bottom sheet) | `bloodlineui.mobile.sheet_detent_filter` | Phone / Tablet | 收纳排序、区间滑块与标签筛选的底部抽屉，底部应用按钮实时显示匹配结果数。 |
| 多档位底部抽屉 | 快捷分享与联系人抽屉 (Quick share & contact sheet) | `bloodlineui.mobile.sheet_detent_share` | Phone / Tablet | 组合链接预览卡片、横向常用联系人头像与复制/导出快捷行的系统级分享抽屉。 |
| 操作表与系统弹窗 | 平台自适应底部操作表 (Platform-adaptive action sheet) | `bloodlineui.mobile.action_sheet_ios_android` | Phone / Tablet | iOS 端呈现分离取消卡操作表，Android 端呈现带行首图标的 Material 底部动作列表。 |
| 操作表与系统弹窗 | 危险操作确认弹窗 (Destructive confirmation alert) | `bloodlineui.mobile.alert_confirm_destructive` | Phone / Tablet | 单层居中弹窗明确说明不可逆操作后果，清晰区分安全取消与危险确认按钮。 |
| 操作表与系统弹窗 | 系统权限前置说明弹窗 (Pre-permission rationale dialog) | `bloodlineui.mobile.alert_permission_prompt` | Phone / Tablet | 在触发系统权限前解释相机、定位或通知用途，提供仅本次、使用时允许与暂不开启选项。 |
| 操作表与系统弹窗 | 生物识别验证浮层 (Biometric verification prompt) | `bloodlineui.mobile.alert_biometric_prompt` | Phone / Tablet | 面容/指纹身份核验浮层，向宿主回传认证意图并提供密码回退与重试反馈。 |
| 非阻塞提示与横幅 | 可撤销底部轻提示条 (Actionable undo snackbar) | `bloodlineui.mobile.snackbar_undo` | Phone / Tablet | 停靠在底栏或安全区上方的非阻塞提示条，内置高对比撤销按钮与可选关闭按钮。 |
| 非阻塞提示与横幅 | 离线与待同步状态横幅 (Persistent offline sync banner) | `bloodlineui.mobile.banner_offline_sync` | Phone / Tablet | 顶部常驻非模态横幅，显示离线待同步条数并提供手动重试入口，不打断浏览。 |
| 非阻塞提示与横幅 | 顶部胶囊状态轻浮窗 (Compact top status pill HUD) | `bloodlineui.mobile.toast_pill_hud` | Phone / Tablet | 位于状态栏安全区下方的胶囊式瞬时提示（已复制、已收藏、已静音），不遮挡主内容。 |
| 空态骨架与恢复 | 带行动引导的空状态页 (Actionable empty state card) | `bloodlineui.mobile.mobile_empty_cta` | Phone / Tablet | 居中图标徽章配简明说明、主创建按钮与次要导入入口，消除空白页迷茫感。 |
| 空态骨架与恢复 | 结构化列表骨架屏 (Structured feed skeleton) | `bloodlineui.mobile.mobile_skeleton_feed` | Phone / Tablet | 严格匹配真实卡片骨架占位并遵循减少动效偏好，避免内容加载完成时布局跳动。 |
| 空态骨架与恢复 | 网络异常与重试恢复页 (Network failure recovery view) | `bloodlineui.mobile.mobile_error_retry` | Phone / Tablet | 如实呈现错误码与上次同步时间，提供大热区重试按钮与查看本地缓存入口。 |

## Workflows — End-to-End Mobile Flows

| 场景 | 设计 | API | 形态 | 适用时机 |
|---|---|---|---|---|
| 即时通讯对话 | 即时通讯消息对话流 (Direct messaging thread) | `bloodlineui.mobile.workflow_chat_thread` | Phone / Tablet | 双向气泡消息流配已读回执、表情回应胶囊以及随软键盘顶起的底部发送栏。 |
| 即时通讯对话 | 可筛选会话收件箱 (Filterable conversation inbox) | `bloodlineui.mobile.workflow_chat_inbox` | Phone / Tablet | 融合置顶会话、未读筛选胶囊、头像在线点与左滑免打扰/归档的对话列表。 |
| 即时通讯对话 | 聊天附件与语音面板 (Attachment & voice tray) | `bloodlineui.mobile.workflow_chat_attachments` | Phone / Tablet | 底部可展开的多媒体面板，在拇指可达区集中提供相机、相册、文件、定位与语音发送。 |
| 社交信息流 | 图文社交信息流 (Media-rich social feed) | `bloodlineui.mobile.workflow_social_stream` | Phone / Tablet | 作者头栏、正文、配图框与点赞/评论/收藏/分享触控互动栏组成的社交动态流。 |
| 社交信息流 | 帖子详情与嵌套评论 (Post detail & threaded replies) | `bloodlineui.mobile.workflow_social_post_detail` | Phone / Tablet | 完整帖子正文衔接评论排序、嵌套回复卡片与底部固定评论输入条。 |
| 社交信息流 | 移动端动态发布器 (Mobile post composer) | `bloodlineui.mobile.workflow_social_composer` | Phone / Tablet | 聚焦创作界面，含可见范围胶囊、配图预览缩略条、话题标签与发布按钮校验。 |
| 地图行程与预订 | 地图画布与三档地点抽屉 (Map canvas with detent sheet) | `bloodlineui.mobile.workflow_map_sheet` | Phone / Tablet | 地图表面叠加悬浮搜索胶囊、定位按钮与支持三档高度切换的地点详情抽屉。 |
| 地图行程与预订 | 实时行程与中转时间线 (Transit & itinerary timeline) | `bloodlineui.mobile.workflow_trip_itinerary` | Phone / Tablet | 分段展示预计到达时间、站台/登机口信息、换乘提醒与行程分享入口的路线时间线。 |
| 地图行程与预订 | 预约与房型确认页 (Service & room booking review) | `bloodlineui.mobile.workflow_booking_confirm` | Phone / Tablet | 汇总日期时段、人数步进、退改规则说明与底部固定确认预订栏的完整预约页。 |
| 移动收银与钱包 | 快捷收银台确认抽屉 (Express biometric checkout sheet) | `bloodlineui.mobile.workflow_checkout_sheet` | Phone / Tablet | 底部收银抽屉清晰列出收货地址、支付卡、费用明细及生物识别确认支付按钮。 |
| 移动收银与钱包 | 钱包卡包与最近交易 (Stacked payment cards & passes) | `bloodlineui.mobile.workflow_wallet_cards` | Phone / Tablet | 可切换的银行卡/通行证卡堆，配默认卡切换、余额胶囊与分类交易流水列表。 |
| 移动收银与钱包 | 实时履约与配送追踪 (Live delivery & order tracker) | `bloodlineui.mobile.workflow_order_tracking` | Phone / Tablet | 分段履约进度条配合骑手联系按钮、账单明细展开与快捷客服入口。 |

## Tablet — Tablet & Foldable Adaptive Layouts

| 场景 | 设计 | API | 形态 | 适用时机 |
|---|---|---|---|---|
| 侧边导航轨 | 紧凑侧边导航轨 (Compact tablet navigation rail) | `bloodlineui.mobile.tablet_nav_rail` | Tablet | 在平板与展开折叠屏上替代底栏的侧边竖向图标轨（>=72pt 宽），顶部预留主创作按钮。 |
| 侧边导航轨 | 可展开文字导航侧轨 (Expandable navigation drawer rail) | `bloodlineui.mobile.tablet_nav_rail_extended` | Tablet | 支持在紧凑图标态与完整文字标签态间切换的平板导航轨，充分利用横屏宽度。 |
| 侧边导航轨 | 平板顶部悬浮胶囊导航栏 (iPadOS-style top floating pill bar) | `bloodlineui.mobile.tablet_floating_tab_bar` | Tablet | 位于平板顶部的居中悬浮胶囊切换栏，支持一键展开为侧栏以兼顾沉浸阅读。 |
| 两栏主从布局 | 自适应主从两栏浏览 (Adaptive master-detail split) | `bloodlineui.mobile.tablet_master_detail` | Phone / Tablet | 由 compute_tablet_split 驱动的主从两栏，在手机端自动降级为单栏推入浏览。 |
| 两栏主从布局 | 两栏收件箱与阅读面板 (Split inbox & reader pane) | `bloodlineui.mobile.tablet_mail_split` | Tablet | 左侧消息列表与右侧完整正文阅读面板并列展示，顶栏内置回复、归档与标星动作。 |
| 两栏主从布局 | 平板双栏系统设置页 (Two-column tablet settings) | `bloodlineui.mobile.tablet_settings_split` | Tablet | 左侧设置类目索引与右侧分组表单卡片同步呈现，切换分类无需频繁往返。 |
| 三栏与工作区 | 横屏三栏协作工作区 (Three-column landscape workspace) | `bloodlineui.mobile.tablet_three_column` | Tablet | 横屏展开侧栏、列表与详情三栏，竖屏自动按 TabletSplitSpec 优雅退化为两栏。 |
| 三栏与工作区 | 带可开关检查器的文档画布 (Document canvas with toggleable inspector) | `bloodlineui.mobile.tablet_inspector_split` | Tablet | 主文档视图右侧配可折叠属性检查器面板，便于在平板上就地调整参数而不遮挡画布。 |
| 三栏与工作区 | 悬浮工具条创作画布 (Floating tool palette canvas) | `bloodlineui.mobile.tablet_canvas_toolbar` | Tablet | 全画幅平板画布配悬浮工具坞、缩放指示与撤销/重做胶囊，适合标注与创意编辑。 |
| 浮层弹窗与折叠双态 | 平板居中表单卡片浮层 (Adaptive centered form sheet) | `bloodlineui.mobile.tablet_centered_sheet` | Phone / Tablet | 在平板宽屏上将手机底部抽屉自动转为限宽居中卡片浮层，避免过度拉伸。 |
| 浮层弹窗与折叠双态 | 控件锚定平板气泡浮层 (Source-anchored tablet popover) | `bloodlineui.mobile.tablet_anchored_popover` | Tablet | 贴近触发按钮弹出的紧凑气泡浮层，保留周围上下文视野并支持点击外部关闭。 |
| 浮层弹窗与折叠双态 | 折叠屏展开态折痕避让双屏 (Foldable unfolded hinge-aware split) | `bloodlineui.mobile.foldable_hinge_split` | Phone / Tablet | 针对折叠屏展开态设计的书本分屏布局，将内容与控制区分置于中央折痕两侧避让。 |
