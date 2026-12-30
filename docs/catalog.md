# BloodlineUI 场景索引

共 34 类场景、120 种设计。每一种设计可在原生 Studio 运行，或查看相应 API。

## Navigation

| 场景 | 设计 | API / 变体 | 适用时机 |
|---|---|---|---|
| Primary navigation | Compact rail | `bloodlineui.route_rail` | Keep frequent destinations beside your files. |
| Primary navigation | Destination index | `bloodlineui.route_index` | Show full destination names before opening a section. |
| Primary navigation | Mode header | `bloodlineui.mode_header` | Switch between reading, outline and properties for one document. |
| Panel layout | Folding sidebar | `bloodlineui.folding_sidebar` | Hide the folder index to make room for the files. |
| Panel layout | Context inspector | `bloodlineui.context_pane` | Review properties without leaving the document. |
| Panel layout | Record browser | `bloodlineui.record_browser` | Keep your place while reading different records. |
| Document layout | Open-file strip | `bloodlineui.document_strip` | Switch between short titles and close individual documents. |
| Document layout | Open-file index | `bloodlineui.document_index` | Keep long filenames visible beside the editor. |
| Document layout | Compare documents | `bloodlineui.comparison_workspace` | Choose a document independently in each pane. |
| Hierarchy and location | Location chain | `bloodlineui.location_chain` | Jump directly to a parent folder. |
| Hierarchy and location | Hierarchy index | `bloodlineui.hierarchy_index` | Expand folders without changing the selected item. |
| Hierarchy and location | Level browser | `bloodlineui.level_browser` | Move one level at a time and back up the same path. |
| Commands | Command header | `bloodlineui.command_header` | Keep frequent actions beside the review command. |
| Commands | Batch commands | `bloodlineui.batch_command_bar` | Select documents to reveal group actions. |
| Commands | More actions | `bloodlineui.expandable_commands` | Show occasional actions only when needed. |
| Workspace and overlays | Command palette | `bloodlineui.command_palette` | Search and run commands or jump to a section from the keyboard. |
| Workspace and overlays | Action menu | `bloodlineui.action_menu` | Keep secondary commands and toggles in an anchored menu. |
| Workspace and overlays | Resizable split | `bloodlineui.resizable_split` | Drag or nudge the divider to balance two working panes. |
| Workspace and overlays | Side sheet | `bloodlineui.drawer_sheet` | Open supplementary settings from any edge without leaving the canvas. |
| Workspace surfaces | Context menu | `bloodlineui.context_menu` | Open pointer-anchored actions in a blocking overlay with roving keyboard keys. |
| Workspace surfaces | Cascading submenu | `bloodlineui.cascading_submenu` | Branch grouped commands into a second-level panel with diagonal hover safety. |
| Workspace surfaces | Multi-pane split | `bloodlineui.resizable_multi_split` | Balance three or more panes horizontally or vertically with drag and arrow keys. |
| Workspace surfaces | Dock workspace | `bloodlineui.dock_area` | Organize tiled panes with switchable, closable, reorderable tabs and pane zoom. |

## Forms

| 场景 | 设计 | API / 变体 | 适用时机 |
|---|---|---|---|
| Entry | Quick creation | `bloodlineui.form_quick` | Create a project from its name. |
| Entry | Paired profile fields | `bloodlineui.form_pair` | Check both fields before saving the profile. |
| Entry | Sequential setup | `bloodlineui.form_wizard` | Keep earlier answers when moving between steps. |
| Entry | Review before commit | `bloodlineui.form_review` | Review the profile before confirming it. |
| Selection | Mode switch | `bloodlineui.form_segments` | Switch views of the same files. |
| Selection | Comparative options | `bloodlineui.form_option_list` | Compare how each sync option uses your network. |
| Selection | Independent selections | `bloodlineui.form_checklist` | Choose any combination of notification channels. |
| Selection | Available and included | `bloodlineui.form_transfer` | Move files between two lists. |
| Search | Inline live results | `bloodlineui.form_live_search` | Find a file by name or collection. |
| Search | Query with category | `bloodlineui.form_scoped_search` | Keep the query when switching file types. |
| Search | Progressive filters | `bloodlineui.form_advanced_search` | Apply several filters together and keep the previous results while editing. |
| Search | Recent and suggested terms | `bloodlineui.form_history_search` | Start with a recent search or type for suggestions. |
| Values and dates | Bounded quantity | `bloodlineui.form_stepper` | Adjust the number of copies within a fixed range. |
| Values and dates | Continuous scale and presets | `bloodlineui.form_slider_presets` | Drag to adjust zoom or choose an exact preset. |
| Values and dates | Ordered interval | `bloodlineui.form_interval` | Set start and end without crossing the other limit. |
| Values and dates | Date and time entry | `bloodlineui.form_schedule` | Check the date and local time before scheduling. |
| Preferences and access | Immediate preferences | `bloodlineui.form_preferences` | Apply personal settings immediately. |
| Preferences and access | Permission draft | `bloodlineui.form_permissions` | Save or discard permission changes together. |
| Preferences and access | Exclusive policy | `bloodlineui.form_policy` | Compare a new sync policy with the saved one. |
| Preferences and access | Guarded reset | `bloodlineui.form_guarded_setting` | Review what a reset removes before committing. |
| Structured inputs | Filterable select | `bloodlineui.form_combobox` | Pick one option from a longer list by typing to narrow it. |
| Structured inputs | Calendar picker | `bloodlineui.form_calendar` | Choose a civil date directly from a monthly grid. |
| Structured inputs | Verification code | `bloodlineui.form_otp` | Enter or paste a fixed-length one-time security code. |
| Structured inputs | Shortcut recorder | `bloodlineui.form_shortcut` | Capture a keyboard shortcut with modifiers in place. |
| Rich inputs | Multiline editor | `bloodlineui.form_textarea` | Write multiline prose or code with line numbers, grapheme counts and validation. |
| Rich inputs | Numeric input | `bloodlineui.form_number_input` | Type or step bounded decimal values with tabular numerals and unit suffix. |
| Rich inputs | Multi-select tags | `bloodlineui.form_multi_combobox` | Filter and pick multiple labels rendered as removable chips inside the field. |
| Rich inputs | Date range and time | `bloodlineui.form_date_range · form_time_picker` | Choose an ordered civil date span alongside a 24-hour clock picker. |
| Rich inputs | Color picker | `bloodlineui.form_color_picker` | Adjust saturation, brightness, hue and hex code with live swatch preview. |

## Data

| 场景 | 设计 | API / 变体 | 适用时机 |
|---|---|---|---|
| Records | Reading rows | `bloodlineui.records · RecordLayout.Readable` | Scan filenames and their collections. |
| Records | Aligned columns | `bloodlineui.records · RecordLayout.Columns` | Sort by date while keeping the selected file. |
| Records | Grouped records | `bloodlineui.records · RecordLayout.Sections` | Find recent files by date group. |
| Asset browsing | File grid | `bloodlineui.assets · AssetLayout.Tiles` | Browse files by format and name. |
| Asset browsing | Search result rows | `bloodlineui.assets · AssetLayout.Matches` | Search by filename or collection. |
| Asset browsing | Selected item strip | `bloodlineui.assets · AssetLayout.Strip` | Step through files without losing your place. |
| Details and preview | Property sheet | `bloodlineui.details · DetailLayout.Facts` | Read the properties of one file. |
| Details and preview | Expandable properties | `bloodlineui.details · DetailLayout.Expand` | Open a property for more detail. |
| Details and preview | Preview and details | `bloodlineui.details · DetailLayout.Preview` | Read the findings or appendix alongside file properties. |
| Comparison | Attribute matrix | `bloodlineui.compare · CompareLayout.Attributes` | Compare storage options by attribute. |
| Comparison | Score bars | `bloodlineui.compare · CompareLayout.Scores` | Compare exact scores on a common scale. |
| Comparison | Option details | `bloodlineui.compare · CompareLayout.Choices` | Inspect the selected option in detail. |
| History and charts | Measured bars | `bloodlineui.history · HistoryLayout.Bars` | Compare daily file counts from zero. |
| History and charts | Trend line | `bloodlineui.history · HistoryLayout.Trend` | Select a point to inspect the change that day. |
| History and charts | Event history | `bloodlineui.history · HistoryLayout.Events` | Trace the people and events behind each change. |
| Tables and disclosure | Sortable data table | `bloodlineui.data_table` | Sort columns, select rows in bulk, and scan status badges. |
| Tables and disclosure | Paged collection | `bloodlineui.pagination` | Step across a large collection with stable page windows. |
| Tables and disclosure | Disclosure sections | `bloodlineui.accordion_list` | Expand one or several unbounded reference sections in single or multi mode. |
| Tables and disclosure | People and presence | `bloodlineui.member_list` | Scan contributors with initials avatars, roles, and status. |
| Large collections | Full-depth table | `bloodlineui.data_table_pro` | Search, filter chips, toggle or resize columns, expand rows and run bulk actions. |
| Large collections | Virtualized list & tree | `bloodlineui.virtual_list · virtual_tree` | Window hundreds of rows or tree nodes with sticky section headers and roving keys. |
| Large collections | Sortable list | `bloodlineui.sortable_list` | Reorder prioritized steps via drag handles, drop indicators or keyboard fallbacks. |
| Large collections | Interactive chart | `bloodlineui.chart_view` | Compare multi-series trends with budgeted area fills, crosshair and hover tooltip. |

## Feedback

| 场景 | 设计 | API / 变体 | 适用时机 |
|---|---|---|---|
| Task status | Completed file count | `bloodlineui.task_counter` | Show completed files when the total is known. |
| Task status | Response wait | `bloodlineui.request_wait` | Let people stop waiting for a device. |
| Task status | Ordered task steps | `bloodlineui.task_steps` | Track completion by stage. |
| Task status | Background task tray | `bloodlineui.task_tray` | Inspect background exports without leaving the file list. |
| Empty and failure | First-use workspace | `bloodlineui.empty_start` | Offer the first meaningful action in an empty workspace. |
| Empty and failure | Filter returned nothing | `bloodlineui.no_matches` | Clear a filter that hides all files. |
| Empty and failure | Recover while retaining data | `bloodlineui.refresh_recovery` | Keep the last file list usable after a failed refresh. |
| Empty and failure | Offline workspace | `bloodlineui.connection_strip` | Browse downloaded files while offline. |
| Notification and undo | Quiet acknowledgement | `bloodlineui.acknowledgement` | Confirm a save without interrupting work. |
| Notification and undo | Reversible operation | `bloodlineui.reversal_strip` | Undo an archive action while it can still be reversed. |
| Notification and undo | Action required | `bloodlineui.action_needed` | Explain what blocks the next step and how to fix it. |
| Notification and undo | Notification history | `bloodlineui.event_history` | Select a notification to see its context. |
| Confirmation and recovery | Local confirmation | `bloodlineui.quick_decision` | Confirm a reversible interruption in place. |
| Confirmation and recovery | Affected items review | `bloodlineui.impact_review` | List the files that will be permanently deleted. |
| Confirmation and recovery | Exact typed approval | `bloodlineui.phrase_gate` | Require an exact phrase before resetting the workspace. |
| Confirmation and recovery | Resolve recoverable versions | `bloodlineui.version_resolution` | Compare a saved version with a recovered draft. |
| On-demand information | Adjacent help | `bloodlineui.local_help` | Explain a choice next to the control. |
| On-demand information | Technical detail | `bloodlineui.details_toggle` | Reveal diagnostic details on request. |
| On-demand information | Finite guidance | `bloodlineui.walkthrough` | Offer a short guide with a way out at each step. |
| On-demand information | Responsive inspector | `bloodlineui.context_inspector` | Inspect a file while keeping its controls in reach. |
| Layered notices | Toast stack | `bloodlineui.toast_stack` | Stack non-blocking notices with inline recovery actions. |
| Layered notices | Loading skeleton | `bloodlineui.loading_skeleton` | Hold the real layout shape while content loads. |
| Layered notices | Popover and dialog | `bloodlineui.popover_panel` | Choose an anchored popover for quick edits or a single dialog for a decision. |
| Base primitives | Selection controls | `bloodlineui.checkbox · switch · radio_group` | Combine tri-state checkboxes, toggle switches and roving radio groups. |
| Base primitives | Sliders and segments | `bloodlineui.slider · range_slider · segmented_control` | Adjust continuous values, ordered ranges and single-silhouette segment switches. |
| Base primitives | Banners, tags and cards | `bloodlineui.alert_banner · tag · link · card · empty_state` | Compose semantic alert banners, removable tags, links, structured cards and empty states. |
| Base primitives | Tooltips and anchored toasts | `bloodlineui.tooltip_box · hover_card · toast_stack` | Layer non-blocking tooltips, hover cards and corner-anchored toasts with overflow badges. |

## Workflows

| 场景 | 设计 | API / 变体 | 适用时机 |
|---|---|---|---|
| Media and timeline | Clip sequence | `bloodlineui.workflow · FlowDesign.Timeline` | Jump to a clip and inspect its timing or frame number. |
| Media and timeline | Asset shelf | `bloodlineui.workflow · FlowDesign.AssetShelf` | Find local media by name or scene and keep a shortlist across searches. |
| Media and timeline | Paired comparison | `bloodlineui.workflow · FlowDesign.Comparison` | Compare two positions in sync or hold one frame for reference. |
| Queue and batch | Queue monitor | `bloodlineui.workflow · FlowDesign.Queue` | Check output names one at a time. Cancel or retry an individual file. |
| Queue and batch | Batch planning | `bloodlineui.workflow · FlowDesign.BatchSelection` | Select sources and build an output list for a video or audio preset. |
| Queue and batch | Batch summary | `bloodlineui.workflow · FlowDesign.BatchStatus` | Inspect a batch by status and retry conflicting names. |
| AI collaboration | Conversation | `bloodlineui.workflow · FlowDesign.Dialogue` | Ask about duration, audio or credits in the sample notes. |
| AI collaboration | Task review | `bloodlineui.workflow · FlowDesign.TaskReview` | Review the source and destination before approving a local draft. |
| AI collaboration | Instruction builder | `bloodlineui.workflow · FlowDesign.Brief` | Combine a goal, selected sources and limits into a reusable brief. |
| Code and logs | Run history | `bloodlineui.workflow · FlowDesign.Terminal` | Try ls, help or inspect in the sample console. Reuse a previous command. |
| Code and logs | Event log | `bloodlineui.workflow · FlowDesign.LogStream` | Filter open issues, inspect a conflict and retry with a safe name. |
| Code and logs | Change review | `bloodlineui.workflow · FlowDesign.ChangeReview` | Compare changed lines and apply only the files you select. |
| Documents and files | Import verification | `bloodlineui.workflow · FlowDesign.ImportList` | Import supported files into a temporary library and undo a selection. |
| Documents and files | Export form | `bloodlineui.workflow · FlowDesign.ExportForm` | Choose a format and handle name conflicts before adding an export. |
| Documents and files | Outline editor | `bloodlineui.workflow · FlowDesign.OutlineEditor` | Edit several sections independently and save one at a time. |
| Workspace chrome | Diff viewer | `bloodlineui.diff_viewer` | Inspect unified or side-by-side code hunks with jump navigation and collapse controls. |
| Workspace chrome | Structured notes | `bloodlineui.rich_notes` | Read Markdown headings, callouts, lists, fenced code blocks and pipe tables beside an outline. |
| Workspace chrome | Workspace chrome | `bloodlineui.workflow · FlowDesign.WorkspaceBar` | Switch view modes with a toggle group and monitor live status below. |
