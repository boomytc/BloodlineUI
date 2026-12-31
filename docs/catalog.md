# BloodlineUI 桌面端场景索引 (`bloodlineui.desktop`)

共 6 组、39 类场景、136 种设计。每一种设计可在桌面端 Studio（`./start.sh`）运行，或查看相应 API。

## Navigation

| 场景 | 设计 | API / 变体 | 适用时机 |
|---|---|---|---|
| Primary navigation | Compact rail | `bloodlineui.desktop.route_rail` | Keep frequent destinations beside your files. |
| Primary navigation | Destination index | `bloodlineui.desktop.route_index` | Show full destination names before opening a section. |
| Primary navigation | Mode header | `bloodlineui.desktop.mode_header` | Switch between reading, outline and properties for one document. |
| Panel layout | Folding sidebar | `bloodlineui.desktop.folding_sidebar` | Hide the folder index to make room for the files. |
| Panel layout | Context inspector | `bloodlineui.desktop.context_pane` | Review properties without leaving the document. |
| Panel layout | Record browser | `bloodlineui.desktop.record_browser` | Keep your place while reading different records. |
| Document layout | Open-file strip | `bloodlineui.desktop.document_strip` | Switch between short titles and close individual documents. |
| Document layout | Open-file index | `bloodlineui.desktop.document_index` | Keep long filenames visible beside the editor. |
| Document layout | Compare documents | `bloodlineui.desktop.comparison_workspace` | Choose a document independently in each pane. |
| Hierarchy and location | Location chain | `bloodlineui.desktop.location_chain` | Jump directly to a parent folder. |
| Hierarchy and location | Hierarchy index | `bloodlineui.desktop.hierarchy_index` | Expand folders without changing the selected item. |
| Hierarchy and location | Level browser | `bloodlineui.desktop.level_browser` | Move one level at a time and back up the same path. |
| Commands | Command header | `bloodlineui.desktop.command_header` | Keep frequent actions beside the review command. |
| Commands | Batch commands | `bloodlineui.desktop.batch_command_bar` | Select documents to reveal group actions. |
| Commands | More actions | `bloodlineui.desktop.expandable_commands` | Show occasional actions only when needed. |
| Workspace and overlays | Command palette | `bloodlineui.desktop.command_palette` | Search and run commands or jump to a section from the keyboard. |
| Workspace and overlays | Action menu | `bloodlineui.desktop.action_menu` | Keep secondary commands and toggles in an anchored menu. |
| Workspace and overlays | Resizable split | `bloodlineui.desktop.resizable_split` | Drag or nudge the divider to balance two working panes. |
| Workspace and overlays | Side sheet | `bloodlineui.desktop.drawer_sheet` | Open supplementary settings from any edge without leaving the canvas. |
| Workspace surfaces | Context menu | `bloodlineui.desktop.context_menu` | Open pointer-anchored actions in a blocking overlay with roving keyboard keys. |
| Workspace surfaces | Cascading submenu | `bloodlineui.desktop.cascading_submenu` | Branch grouped commands into a second-level panel with diagonal hover safety. |
| Workspace surfaces | Multi-pane split | `bloodlineui.desktop.resizable_multi_split` | Balance three or more panes horizontally or vertically with drag and arrow keys. |
| Workspace surfaces | Dock workspace | `bloodlineui.desktop.dock_area` | Organize tiled panes with switchable, closable, reorderable tabs and pane zoom. |

## Forms

| 场景 | 设计 | API / 变体 | 适用时机 |
|---|---|---|---|
| Entry | Quick creation | `bloodlineui.desktop.form_quick` | Create a project from its name. |
| Entry | Paired profile fields | `bloodlineui.desktop.form_pair` | Check both fields before saving the profile. |
| Entry | Sequential setup | `bloodlineui.desktop.form_wizard` | Keep earlier answers when moving between steps. |
| Entry | Review before commit | `bloodlineui.desktop.form_review` | Review the profile before confirming it. |
| Selection | Mode switch | `bloodlineui.desktop.form_segments` | Switch views of the same files. |
| Selection | Comparative options | `bloodlineui.desktop.form_option_list` | Compare how each sync option uses your network. |
| Selection | Independent selections | `bloodlineui.desktop.form_checklist` | Choose any combination of notification channels. |
| Selection | Available and included | `bloodlineui.desktop.form_transfer` | Move files between two lists. |
| Search | Inline live results | `bloodlineui.desktop.form_live_search` | Find a file by name or collection. |
| Search | Query with category | `bloodlineui.desktop.form_scoped_search` | Keep the query when switching file types. |
| Search | Progressive filters | `bloodlineui.desktop.form_advanced_search` | Apply several filters together and keep the previous results while editing. |
| Search | Recent and suggested terms | `bloodlineui.desktop.form_history_search` | Start with a recent search or type for suggestions. |
| Values and dates | Bounded quantity | `bloodlineui.desktop.form_stepper` | Adjust the number of copies within a fixed range. |
| Values and dates | Continuous scale and presets | `bloodlineui.desktop.form_slider_presets` | Drag to adjust zoom or choose an exact preset. |
| Values and dates | Ordered interval | `bloodlineui.desktop.form_interval` | Set start and end without crossing the other limit. |
| Values and dates | Date and time entry | `bloodlineui.desktop.form_schedule` | Check the date and local time before scheduling. |
| Preferences and access | Immediate preferences | `bloodlineui.desktop.form_preferences` | Apply personal settings immediately. |
| Preferences and access | Permission draft | `bloodlineui.desktop.form_permissions` | Save or discard permission changes together. |
| Preferences and access | Exclusive policy | `bloodlineui.desktop.form_policy` | Compare a new sync policy with the saved one. |
| Preferences and access | Guarded reset | `bloodlineui.desktop.form_guarded_setting` | Review what a reset removes before committing. |
| Structured inputs | Filterable select | `bloodlineui.desktop.form_combobox` | Pick one option from a longer list by typing to narrow it. |
| Structured inputs | Calendar picker | `bloodlineui.desktop.form_calendar` | Choose a civil date directly from a monthly grid. |
| Structured inputs | File & folder path picker | `bloodlineui.desktop.form_path_picker` | Pick a local file or directory via native open/save dialogs and reveal it in Finder. |
| Structured inputs | Shortcut recorder | `bloodlineui.desktop.form_shortcut` | Capture a keyboard shortcut with modifiers in place. |
| Rich inputs | Multiline editor | `bloodlineui.desktop.form_textarea` | Write multiline prose or code with line numbers, grapheme counts and validation. |
| Rich inputs | Numeric input | `bloodlineui.desktop.form_number_input` | Type or step bounded decimal values with tabular numerals and unit suffix. |
| Rich inputs | Multi-select tags | `bloodlineui.desktop.form_multi_combobox` | Filter and pick multiple labels rendered as removable chips inside the field. |
| Rich inputs | Date range and time | `bloodlineui.desktop.form_date_range · form_time_picker` | Choose an ordered civil date span alongside a 24-hour clock picker. |
| Rich inputs | Color picker | `bloodlineui.desktop.form_color_picker` | Adjust saturation, brightness, hue and hex code with live swatch preview. |

## Data

| 场景 | 设计 | API / 变体 | 适用时机 |
|---|---|---|---|
| Records | Reading rows | `bloodlineui.desktop.records · RecordLayout.Readable` | Scan filenames and their collections. |
| Records | Aligned columns | `bloodlineui.desktop.records · RecordLayout.Columns` | Sort by date while keeping the selected file. |
| Records | Grouped records | `bloodlineui.desktop.records · RecordLayout.Sections` | Find recent files by date group. |
| Asset browsing | File grid | `bloodlineui.desktop.assets · AssetLayout.Tiles` | Browse files by format and name. |
| Asset browsing | Search result rows | `bloodlineui.desktop.assets · AssetLayout.Matches` | Search by filename or collection. |
| Asset browsing | Selected item strip | `bloodlineui.desktop.assets · AssetLayout.Strip` | Step through files without losing your place. |
| Details and preview | Property sheet | `bloodlineui.desktop.details · DetailLayout.Facts` | Read the properties of one file. |
| Details and preview | Expandable properties | `bloodlineui.desktop.details · DetailLayout.Expand` | Open a property for more detail. |
| Details and preview | Preview and details | `bloodlineui.desktop.details · DetailLayout.Preview` | Read the findings or appendix alongside file properties. |
| Comparison | Attribute matrix | `bloodlineui.desktop.compare · CompareLayout.Attributes` | Compare storage options by attribute. |
| Comparison | Score bars | `bloodlineui.desktop.compare · CompareLayout.Scores` | Compare exact scores on a common scale. |
| Comparison | Option details | `bloodlineui.desktop.compare · CompareLayout.Choices` | Inspect the selected option in detail. |
| History and charts | Measured bars | `bloodlineui.desktop.history · HistoryLayout.Bars` | Compare daily file counts from zero. |
| History and charts | Trend line | `bloodlineui.desktop.history · HistoryLayout.Trend` | Select a point to inspect the change that day. |
| History and charts | Event history | `bloodlineui.desktop.history · HistoryLayout.Events` | Trace the people and events behind each change. |
| Tables and disclosure | Sortable data table | `bloodlineui.desktop.data_table` | Sort columns, select rows in bulk, and scan status badges. |
| Tables and disclosure | Disclosure sections | `bloodlineui.desktop.accordion_list` | Expand one or several unbounded reference sections in single or multi mode. |
| Tables and disclosure | People and presence | `bloodlineui.desktop.member_list` | Scan contributors with initials avatars, roles, and status. |
| Large collections | Full-depth table | `bloodlineui.desktop.data_table_pro` | Search, filter chips, toggle or resize columns, expand rows and run bulk actions. |
| Large collections | Virtualized list & tree | `bloodlineui.desktop.virtual_list · virtual_tree` | Window hundreds of rows or tree nodes with sticky section headers and roving keys. |
| Large collections | Sortable list | `bloodlineui.desktop.sortable_list` | Reorder prioritized steps via drag handles, drop indicators or keyboard fallbacks. |
| Large collections | Interactive chart | `bloodlineui.desktop.chart_view` | Compare multi-series trends with budgeted area fills, crosshair and hover tooltip. |

## Feedback

| 场景 | 设计 | API / 变体 | 适用时机 |
|---|---|---|---|
| Task status | Completed file count | `bloodlineui.desktop.task_counter` | Show completed files when the total is known. |
| Task status | Response wait | `bloodlineui.desktop.request_wait` | Let people stop waiting for a device. |
| Task status | Ordered task steps | `bloodlineui.desktop.task_steps` | Track completion by stage. |
| Task status | Background task tray | `bloodlineui.desktop.task_tray` | Inspect background exports without leaving the file list. |
| Empty and failure | First-use workspace | `bloodlineui.desktop.empty_start` | Offer the first meaningful action in an empty workspace. |
| Empty and failure | Filter returned nothing | `bloodlineui.desktop.no_matches` | Clear a filter that hides all files. |
| Empty and failure | Recover while retaining data | `bloodlineui.desktop.refresh_recovery` | Keep the last file list usable after a failed refresh. |
| Empty and failure | Offline workspace | `bloodlineui.desktop.connection_strip` | Browse downloaded files while offline. |
| Notification and undo | Quiet acknowledgement | `bloodlineui.desktop.acknowledgement` | Confirm a save without interrupting work. |
| Notification and undo | Reversible operation | `bloodlineui.desktop.reversal_strip` | Undo an archive action while it can still be reversed. |
| Notification and undo | Action required | `bloodlineui.desktop.action_needed` | Explain what blocks the next step and how to fix it. |
| Notification and undo | Notification history | `bloodlineui.desktop.event_history` | Select a notification to see its context. |
| Confirmation and recovery | Local confirmation | `bloodlineui.desktop.quick_decision` | Confirm a reversible interruption in place. |
| Confirmation and recovery | Affected items review | `bloodlineui.desktop.impact_review` | List the files that will be permanently deleted. |
| Confirmation and recovery | Exact typed approval | `bloodlineui.desktop.phrase_gate` | Require an exact phrase before resetting the workspace. |
| Confirmation and recovery | Resolve recoverable versions | `bloodlineui.desktop.version_resolution` | Compare a saved version with a recovered draft. |
| On-demand information | Adjacent help | `bloodlineui.desktop.local_help` | Explain a choice next to the control. |
| On-demand information | Technical detail | `bloodlineui.desktop.details_toggle` | Reveal diagnostic details on request. |
| On-demand information | Responsive inspector | `bloodlineui.desktop.context_inspector` | Inspect a file while keeping its controls in reach. |
| Layered notices | Toast stack | `bloodlineui.desktop.toast_stack` | Stack non-blocking notices with inline recovery actions. |
| Layered notices | HUD bezel | `bloodlineui.desktop.hud_bezel` | Confirm a shortcut, zoom, or hardware state change with a non-blocking desktop HUD bezel. |
| Layered notices | Popover and dialog | `bloodlineui.desktop.popover_panel` | Choose an anchored popover for quick edits or a single dialog for a decision. |
| Base primitives | Selection controls | `bloodlineui.desktop.checkbox · switch · radio_group` | Combine tri-state checkboxes, toggle switches and roving radio groups. |
| Base primitives | Sliders and segments | `bloodlineui.desktop.slider · range_slider · segmented_control` | Adjust continuous values, ordered ranges and single-silhouette segment switches. |
| Base primitives | Banners, tags and cards | `bloodlineui.desktop.alert_banner · tag · link · card · empty_state` | Compose semantic alert banners, removable tags, links, structured cards and empty states. |
| Base primitives | Tooltips and anchored toasts | `bloodlineui.desktop.tooltip_box · hover_card · toast_stack` | Layer non-blocking tooltips, hover cards and corner-anchored toasts with overflow badges. |

## Workflows

| 场景 | 设计 | API / 变体 | 适用时机 |
|---|---|---|---|
| Media and timeline | Clip sequence | `bloodlineui.desktop.workflow · FlowDesign.Timeline` | Jump to a clip and inspect its timing or frame number. |
| Media and timeline | Asset shelf | `bloodlineui.desktop.workflow · FlowDesign.AssetShelf` | Find local media by name or scene and keep a shortlist across searches. |
| Media and timeline | Paired comparison | `bloodlineui.desktop.workflow · FlowDesign.Comparison` | Compare two positions in sync or hold one frame for reference. |
| Queue and batch | Queue monitor | `bloodlineui.desktop.workflow · FlowDesign.Queue` | Check output names one at a time. Cancel or retry an individual file. |
| Queue and batch | Batch planning | `bloodlineui.desktop.workflow · FlowDesign.BatchSelection` | Select sources and build an output list for a video or audio preset. |
| Queue and batch | Batch summary | `bloodlineui.desktop.workflow · FlowDesign.BatchStatus` | Inspect a batch by status and retry conflicting names. |
| AI collaboration | Conversation | `bloodlineui.desktop.workflow · FlowDesign.Dialogue` | Ask about duration, audio or credits in the sample notes. |
| AI collaboration | Task review | `bloodlineui.desktop.workflow · FlowDesign.TaskReview` | Review the source and destination before approving a local draft. |
| AI collaboration | Instruction builder | `bloodlineui.desktop.workflow · FlowDesign.Brief` | Combine a goal, selected sources and limits into a reusable brief. |
| Code and logs | Run history | `bloodlineui.desktop.workflow · FlowDesign.Terminal` | Try ls, help or inspect in the sample console. Reuse a previous command. |
| Code and logs | Event log | `bloodlineui.desktop.workflow · FlowDesign.LogStream` | Filter open issues, inspect a conflict and retry with a safe name. |
| Code and logs | Change review | `bloodlineui.desktop.workflow · FlowDesign.ChangeReview` | Compare changed lines and apply only the files you select. |
| Documents and files | Import verification | `bloodlineui.desktop.workflow · FlowDesign.ImportList` | Import supported files into a temporary library and undo a selection. |
| Documents and files | Export form | `bloodlineui.desktop.workflow · FlowDesign.ExportForm` | Choose a format and handle name conflicts before adding an export. |
| Documents and files | Outline editor | `bloodlineui.desktop.workflow · FlowDesign.OutlineEditor` | Edit several sections independently and save one at a time. |
| Workspace chrome | Diff viewer | `bloodlineui.desktop.diff_viewer` | Inspect unified or side-by-side code hunks with jump navigation and collapse controls. |
| Workspace chrome | Structured notes | `bloodlineui.desktop.rich_notes` | Read Markdown headings, callouts, lists, fenced code blocks and pipe tables beside an outline. |
| Workspace chrome | Workspace chrome | `bloodlineui.desktop.workflow · FlowDesign.WorkspaceBar` | Switch view modes with a toggle group and monitor live status below. |

## Desktop

| 场景 | 设计 | API / 变体 | 适用时机 |
|---|---|---|---|
| Application menus & chrome | Application menu bar | `bloodlineui.desktop.app_menu_bar` | Navigate top-level application menus directly from Blood's ui.MenuNode hierarchy with KeyChord hints. |
| Application menus & chrome | Unified titlebar & proxy | `bloodlineui.desktop.unified_titlebar` | Align traffic-light clearance with Toolbar.Unified, display document dirty state and path popover, and anchor window actions. |
| Application menus & chrome | Contextual tool strip | `bloodlineui.desktop.command_ribbon` | Group domain tools into icon+label clusters with KeyChord hints and responsive overflow collapse. |
| Application menus & chrome | Shortcut map & hotkeys | `bloodlineui.desktop.shortcut_sheet` | Search categorized shortcuts and inspect or toggle global hotkeys with conflict indicators. |
| Window & workspace management | Multi-window switcher | `bloodlineui.desktop.window_switcher` | Inspect open Standard, FloatingPanel, and OverlayHud windows, focus or hide them, or merge to native tabs. |
| Window & workspace management | Floating inspector palette | `bloodlineui.desktop.floating_palette` | Keep an auxiliary tool palette above documents without stealing keyboard focus. |
| Window & workspace management | Accessory status popover | `bloodlineui.desktop.accessory_popover` | Present live daemon status, quick toggles, and recent activity in a compact FloatingPanel/OverlayHud companion. |
| Window & workspace management | Display, scale & privacy | `bloodlineui.desktop.display_controls` | Control per-window UI zoom scale, screen-share privacy hiding, window level, and app quit policy. |
| Native preferences window | Categorized sidebar settings | `bloodlineui.desktop.preferences_sidebar` | Search and edit multi-category desktop settings with immediate vs. restart-required indicators. |
| Native preferences window | Icon-tabbed preferences | `bloodlineui.desktop.preferences_toolbar` | Switch across 3–5 focused utility preference panes with keyboard-roving icon tabs. |
| Native preferences window | Keychain credential vault | `bloodlineui.desktop.credential_vault` | Manage OS keychain entries with explicit reveal, rotate, delete, and CredentialError states. |
| Native file & clipboard I/O | File intake & staging | `bloodlineui.desktop.file_intake_zone` | Stage local files via native open panels or clipboard paste with extension checks and Reveal in Finder. |
| Native file & clipboard I/O | Export destination sheet | `bloodlineui.desktop.export_destination_sheet` | Configure filename, format, overwrite policy, and native Save destination with post-export reveal and copy. |
| Native file & clipboard I/O | Rich clipboard bridge | `bloodlineui.desktop.clipboard_tray` | Inspect live text, file-list, or PNG clipboard payloads before pasting or writing back. |
| Native file & clipboard I/O | Recent documents launcher | `bloodlineui.desktop.recent_documents` | Browse pinned and recent local workspaces with middle-truncated paths, missing-file badges, and Reveal in Finder. |
| Inspector & system bridge | Multi-section property inspector | `bloodlineui.desktop.property_inspector` | Inspect selected objects across Layout, Style, and Behavior tabs with collapsible groups and Mixed multi-select states. |
| Inspector & system bridge | Scrubbable transform matrix | `bloodlineui.desktop.transform_matrix` | Adjust paired geometry parameters (X/Y, W/H, Rotation, Opacity) via horizontal drag-scrubbing and aspect lock. |
| Inspector & system bridge | OS notification & dock badge | `bloodlineui.desktop.os_notification_bridge` | Dispatch, click-route, and dismiss native OS notifications while managing the Dock badge label. |
