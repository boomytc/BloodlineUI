#!/usr/bin/env python3
"""Drive native UI input events and assert actual state transitions."""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[1]
live = "root/body/content/live"
sidebar = "root/sidebar/groups"
tree = f"{live}/workspace/index/tree"
draft = f"{live}/forms/quick/name/input"
flow = f"{live}/workflow-stage/professional-flow"
cases = [
    ("sidebar-directory-expand", "", "--click", f"{sidebar}/navigation/header", (),
     r"scene= group=0 expanded=true"),
    ("sidebar-directory-switch-expand", "", "--click", f"{sidebar}/forms/header", (),
     r"scene= group=1 expanded=true"),
    ("sidebar-brand-directory", "pattern:form-quick", "--click", "root/sidebar/brand", (),
     r"scene= group=1"),
    ("sidebar-reveal", "pattern:form-quick", "--click", f"{sidebar}/forms/header",
     ("--then", f"{sidebar}/forms/header"), r"scene=pattern:form-quick group=1 expanded=true"),
    ("queue-conflict", "pattern:flow-active-queue", "--click", f"{flow}/job-1/entry/handle",
     ("--width", "380", "--then", f"{flow}/transport"), r"flag4=true flag8=true"),
    ("batch-conflict", "pattern:flow-batch-status", "--click", f"{flow}/job-0/entry/handle",
     ("--dark", "--then", f"{flow}/transport"), r"flag4=true flag8=true"),
    ("sidebar-navigate", "pattern:form-quick", "--click", f"{sidebar}/data/header",
     ("--then", f"{sidebar}/data/items/pattern:data-record-readable"), r"scene=pattern:data-record-readable group=2 expanded=true"),
    ("sidebar-fold", "pattern:form-quick", "--activate", draft,
     ("--input", "Studio", "--then", f"{sidebar}/forms/header"), r"text=Studio .*scene=pattern:form-quick group=1 expanded=false"),
    ("sidebar-reselect", "pattern:form-quick", "--activate", draft,
     ("--input", "Studio", "--then", f"{sidebar}/forms/items/pattern:form-quick"), r"text=Studio .*scene=pattern:form-quick"),
    ("appearance", "pattern:form-quick", "--activate", draft,
     ("--input", "Studio", "--then", "root/sidebar/footer/appearance"), r"text=Studio .*dark=true"),
    ("tree-fold", "pattern:nav-tree", "--click", f"{tree}/notes/select",
     ("--then", f"{tree}/work/disclosure"), r"choice=2 .*flag1=true"),
    ("batch-select", "pattern:nav-selection-bar", "--click", f"{live}/a",
     ("--then", f"{live}/selection/commands/all"), r"flag0=true flag1=true"),
    ("chart-point", "pattern:data-history-trend", "--click", f"{live}/history/plot", ("--dark",), r"choice=2"),
    ("chart-row", "pattern:data-history-trend", "--click", f"{live}/history/#3", ("--width", "640"), r"choice=3"),
    ("sort-selection", "pattern:data-record-columns", "--click", f"{live}/records/#8",
     ("--then", f"{live}/order/sort"), r"choice=8 .*flag0=true"),
    ("filter-selection", "pattern:data-record-columns", "--click", f"{live}/records/#12",
     ("--then", f"{live}/order/recent"), r"choice=12 .*flag1=true"),
    ("no-results", "pattern:data-asset-matches", "--activate", f"{live}/search/query", ("--input", "zzz"), r"text=zzz"),
    ("clear-filter", "pattern:feedback-no-results", "--click", f"{live}/feedback/filtered/query/clear", (), r"flag0=true"),
    ("retry", "pattern:feedback-refresh", "--click", f"{live}/feedback/recovery/failure/retry", ("--dark",), r"choice=1"),
    ("stop-waiting", "pattern:feedback-await", "--click", f"{live}/feedback/wait/stop", ("--width", "380"), r"choice=2"),
    ("navigate", "pattern:nav-rail", "--click", f"{live}/workspace/rail/recent", (), r"choice=1"),
    ("stepper", "pattern:form-stepper", "--activate", f"{live}/forms/quantity/stepper/increase", (), r"choice=1"),
    ("text", "pattern:form-quick", "--activate", f"{live}/forms/quick/name/input", ("--input", "Studio Demo"), r"text=Studio Demo"),
    ("choice", "pattern:form-rich-choice", "--activate", f"{live}/forms/choices/any/choose", (), r"choice=1"),
    ("record", "pattern:data-record-columns", "--click", f"{live}/records/#1", (), r"choice=1"),
    ("count", "pattern:feedback-counter", "--activate", f"{live}/feedback/step", (), r"choice=1"),
    ("undo", "pattern:feedback-reversal", "--activate", f"{live}/feedback/archive/actions/undo", (), r"choice=1"),
    ("gate-refuses-empty", "pattern:feedback-phrase-gate", "--click", f"{live}/feedback/gate/actions/confirm", (), r"choice=0"),
    ("gate-accepts-exact", "pattern:feedback-phrase-gate", "--activate", f"{live}/feedback/gate/phrase", ("--input", "RESET", "--then", f"{live}/feedback/gate/actions/confirm"), r"choice=2.*text=RESET"),
    ("review-refuses-no-decision", "pattern:flow-task-review", "--activate", f"{live}/workflow-stage/professional-flow/confirm", (), r"secondary=0 last= text="),
    ("review-approve-draft", "pattern:flow-task-review", "--activate", f"{live}/workflow-stage/professional-flow/options/option-2", ("--then", f"{live}/workflow-stage/professional-flow/confirm"), r"secondary=3 last=Local draft"),
    ("queue-cancel-retry", "pattern:flow-active-queue", "--activate", f"{live}/workflow-stage/professional-flow/job-0/entry/handle", ("--then", f"{live}/workflow-stage/professional-flow/job-0/entry/handle"), r"flag0=false"),
    ("queue-cancel", "pattern:flow-active-queue", "--activate", f"{live}/workflow-stage/professional-flow/job-0/entry/handle", (), r"flag0=true"),
    ("media-frame-inspect", "pattern:flow-cutline", "--activate", f"{live}/workflow-stage/professional-flow/transport", (), r"running=true"),
    ("media-seek", "pattern:flow-cutline", "--activate", f"{live}/workflow-stage/professional-flow/seek/position-controls/next", (), r"progress=0\.1"),
    ("empty-import-refused", "pattern:flow-import-verify", "--activate", f"{live}/workflow-stage/professional-flow/total/confirm", (), r"choice=0.*last= text="),
    ("import-selected", "pattern:flow-import-verify", "--activate", f"{live}/workflow-stage/professional-flow/selection/mark-0/mark", ("--then", f"{live}/workflow-stage/professional-flow/total/confirm"), r"last=Import selected: 1 files.*flag0=true"),
    ("command-palette-run", "pattern:nav-command-palette", "--activate", f"{live}/palette/search/query", ("--input", "Export", "--then", f"{live}/palette/results/export"), r"last=Ran: Export as PDF text=Export"),
    ("action-menu-check", "pattern:nav-action-menu", "--click", f"{live}/menu/popup/wrap", (), r"flag0=true flag1=true"),
    ("action-menu-command", "pattern:nav-action-menu", "--click", f"{live}/menu/popup/rename", (), r"last=Selected: Rename document.*flag0=false"),
    ("resizable-split-select", "pattern:nav-resizable-split", "--click", f"{live}/split/first/docs/b", (), r"choice=1"),
    ("drawer-close", "pattern:nav-drawer-sheet", "--click", f"{live}/drawer/layer/sheet/header/close", (), r"flag0=false"),
    ("drawer-reopen", "pattern:nav-drawer-sheet", "--click", f"{live}/drawer/layer/sheet/header/close", ("--then", f"{live}/drawer/main/canvas/open-sheet"), r"flag0=true"),
    ("combobox-filter-select", "pattern:form-combobox", "--activate", f"{live}/forms/region/popup/filter/query", ("--input", "Tokyo", "--then", f"{live}/forms/region/popup/options/ap-northeast"), r"secondary=4 .*text= .*flag0=false"),
    ("calendar-day-pick", "pattern:form-calendar", "--click", f"{live}/forms/calendar/days/d-15", (), r"choice=202612 secondary=20261215"),
    ("calendar-month-step", "pattern:form-calendar", "--click", f"{live}/forms/calendar/header/next", ("--then", f"{live}/forms/calendar/days/d-10"), r"choice=202701 secondary=20270110"),
    ("otp-input", "pattern:form-otp", "--activate", f"{live}/forms/otp/input", ("--input", "918"), r"text=482918"),
    ("shortcut-record", "pattern:form-shortcut", "--click", f"{live}/forms/shortcut/row/capture", (), r"flag0=true"),
    ("shortcut-clear", "pattern:form-shortcut", "--click", f"{live}/forms/shortcut/row/clear", (), r"last=Shortcut cleared text= .*flag0=false"),
    ("data-table-sort", "pattern:data-table", "--click", f"{live}/table/header/col-size", ("--then", f"{live}/table/header/col-size"), r"choice=3 secondary=1"),
    ("data-table-select-all", "pattern:data-table", "--click", f"{live}/table/header/select-all", (), r"flag0=true flag1=true"),
    ("pagination-step", "pattern:data-pagination", "--click", f"{live}/pager/pages/next", ("--then", f"{live}/pager/pages/p-12"), r"choice=12"),
    ("accordion-toggle", "pattern:data-accordion", "--click", f"{live}/accordion/#1/trigger", (), r"flag0=true flag1=true"),
    ("member-list-select", "pattern:data-avatars", "--click", f"{live}/members/rows/#2", (), r"choice=2"),
    ("toast-action-dismiss", "pattern:feedback-toast-stack", "--click", f"{live}/feedback/toasts/#1/act", ("--then", f"{live}/feedback/toasts/#0/dismiss"), r"last=Undid archive.*flag0=true"),
    ("skeleton-load-toggle", "pattern:feedback-skeleton", "--click", f"{live}/feedback/toggle-load", (), r"flag0=false"),
    ("popover-dialog-exclusive", "pattern:feedback-popover-dialog", "--click", f"{live}/feedback/triggers/open-dialog", (), r"flag0=false flag1=true"),
    ("dialog-confirm", "pattern:feedback-popover-dialog", "--click", f"{live}/feedback/triggers/open-dialog", ("--then", f"{live}/feedback/dialog/dialog/actions/confirm"), r"last=Archive completed.*flag0=false flag1=false"),
    ("diff-viewer-mode-file", "pattern:flow-diff-viewer", "--click", f"{flow}/viewer/toolbar/controls/mode/split", ("--then", f"{flow}/files/file-1"), r"choice=1 secondary=1"),
    ("diff-viewer-hunk-action", "pattern:flow-diff-viewer", "--click", f"{flow}/viewer/body/unified-rows/hunk-wrap-0/actions/accept", ("--then", f"{flow}/viewer/toolbar/summary/file-toggle"), r"last=File collapsed .*flag8=true"),
    ("rich-notes-outline", "pattern:flow-rich-notes", "--click", f"{flow}/reader/outline-wrap/outline/sec-1", (), r"choice=1"),
    ("workspace-bar-mode", "pattern:flow-workspace-bar", "--click", f"{flow}/chrome-top/modes/split", ("--then", f"{flow}/bar/bar/trailing/actions/check"), r"choice=2 .*flag0=true flag1=true"),
    ("workspace-bar-sync", "pattern:flow-workspace-bar", "--click", f"{flow}/bar/bar/trailing/actions/sync", (), r"secondary=1 last=Modified"),
    ("flow-chat-step-toggle", "pattern:flow-chat", "--click", f"{flow}/chat/turns/turn-1/steps/step-worked/toggle", ("--then", f"{flow}/chat/composer/toolbar/pills/pill-plan"), r"flag0=true .*flag4=true"),
    ("flow-chat-send-stop", "pattern:flow-chat", "--activate", f"{flow}/chat/composer/input", ("--input", "duration", "--then", f"{flow}/chat/composer/toolbar/actions/send"), r"choice=1 .*running=true"),
    ("flow-terminal-run", "pattern:flow-terminal", "--activate", f"{flow}/console/input-bar/cmd-wrap/command", ("--input", "blood test", "--then", f"{flow}/console/input-bar/run"), r"choice=3 secondary=0 last=Ran: blood test"),
    ("flow-terminal-clear", "pattern:flow-terminal", "--click", f"{flow}/console/header/clear", (), r"flag0=true"),
    ("flow-log-stream-filter", "pattern:flow-log-stream", "--click", f"{flow}/logs/controls/levels/error", ("--then", f"{flow}/logs/rows/row-4"), r"choice=4 secondary=3 last=Log #4"),
    ("nav-sidebar-rich-add", "pattern:nav-sidebar", "--click", f"{live}/layout/split/index/threads/sec-threads/action", ("--then", f"{live}/layout/split/index/threads/draft"), r"choice=3 .*flag1=true"),
    ("studio-quick-jump", "pattern:form-quick", "--click", "root/sidebar/jump", ("--input", "Folding sidebar", "--then", "palette-layer/center/palette-frame/quick-jump/results/pattern:nav-sidebar"), r"scene=pattern:nav-sidebar group=0 expanded=true"),
    ("language-toggle", "pattern:form-quick", "--activate", draft, ("--input", "Studio", "--then", "root/sidebar/footer/language"), r"text=Studio .*scene=pattern:form-quick .*lang=zh"),
    ("language-toggle-narrow", "pattern:form-calendar", "--click", "root/header/top/language", ("--width", "640"), r"scene=pattern:form-calendar .*lang=zh"),
    ("studio-quick-jump-zh", "pattern:form-quick", "--click", "root/sidebar/jump", ("--lang", "zh", "--input", "折叠侧栏", "--then", "palette-layer/center/palette-frame/quick-jump/results/pattern:nav-sidebar"), r"scene=pattern:nav-sidebar group=0 expanded=true .*lang=zh"),
    ("drawer-edge-bottom", "pattern:nav-drawer-sheet", "--click", f"{live}/edge-bar/edge-picker/bottom", (), r"secondary=3 .*flag0=true"),
    ("context-menu-select", "pattern:nav-context-menu", "--click", f"{live}/stage/ctx/overlay/anchor/popup/copy", (), r"last=Ctx: Copy path .*flag0=false"),
    ("cascading-submenu-pick", "pattern:nav-cascading-submenu", "--click", f"{live}/menu-host/cascading/submenu-slot/submenu/markdown", (), r"choice=1 secondary=2 last=Sub 1:1"),
    ("multi-split-axis-equalize", "pattern:nav-multi-split", "--click", f"{live}/axis-bar/axis-toggle/vert", ("--then", f"{live}/axis-bar/equalize"), r"progress=33\.0 .*flag0=true"),
    ("dock-area-tab-zoom", "pattern:nav-dock-area", "--click", f"{live}/dock/editor/tabbar/tabs/plan/select", ("--then", f"{live}/dock/editor/tabbar/zoom"), r"choice=1 .*last=Zoomed 0 .*flag0=true"),
    ("textarea-edit", "pattern:form-textarea", "--activate", f"{live}/forms/editor/input", ("--input", " + verified"), r"(?s)text=.*verified"),
    ("number-input-step", "pattern:form-number-input", "--click", f"{live}/forms/spacing/controls/increase", (), r"progress=13"),
    ("multi-combobox-toggle", "pattern:form-multi-combobox", "--click", f"{live}/forms/tags/popup/options/a11y", (), r"choice=3"),
    ("multi-combobox-bar-toggle", "pattern:form-multi-combobox", "--click", f"{live}/forms/tags/trigger-bar", (), r"flag0=false"),
    ("date-range-time-step", "pattern:form-date-time", "--click", f"{live}/forms/date-time-row/range/days/d-12", ("--then", f"{live}/forms/date-time-row/clock/columns/hour/up"), r"secondary=1030 last=10:30"),
    ("color-picker-preset", "pattern:form-color-picker", "--click", f"{live}/forms/presets/p-green", (), r"last=#237543"),
    ("table-pro-filter-bulk", "pattern:data-table-pro", "--click", f"{live}/table-pro/toolbar/filters/chip-healthy/select", ("--then", f"{live}/table-pro/table/header/select-all"), r"choice=5 .*flag0=true"),
    ("virtual-list-select-scroll", "pattern:data-virtual-list", "--click", f"{live}/vbar/scroll-down", ("--then", f"{live}/vlist/rows/#12"), r"choice=12 .*progress=400"),
    ("virtual-tree-collapse", "pattern:data-virtual-list", "--click", f"{live}/vbar/vmode/tree", ("--then", f"{live}/vtree/rows/#0/row/toggle"), r"secondary=1 .*flag0=true"),
    ("sortable-list-reorder", "pattern:data-sortable-list", "--click", f"{live}/sortable/#0/move-down", (), r"choice=1 .*last=Moved 0->1"),
    ("chart-view-select", "pattern:data-chart-view", "--click", f"{live}/chart-controls/area", ("--then", f"{live}/chart/body/plot-wrap/plot"), r"choice=3 .*flag0=false"),
    ("primitives-choice-controls", "pattern:feedback-choice-primitives", "--click", f"{live}/feedback/top-row/checks/body/select-all", ("--then", f"{live}/feedback/radios/body/channel/beta"), r"choice=1 .*flag0=true flag1=true"),
    ("primitives-range-controls", "pattern:feedback-range-primitives", "--click", f"{live}/feedback/dual-slider/body/range-presets/tight", ("--then", f"{live}/feedback/segments/body/scale/s3"), r"choice=2 secondary=60 last=30\.\.60"),
    ("primitives-surface-dismiss-remove", "pattern:feedback-surface-primitives", "--click", f"{live}/feedback/banner/dismiss", ("--then", f"{live}/feedback/summary/body/tags/metal/remove"), r"flag0=true flag1=true"),
    ("diff-viewer-side-by-side", "pattern:flow-diff-viewer", "--click", f"{flow}/viewer/toolbar/controls/mode/split", ("--then", f"{flow}/viewer/body/split-rows/hunk-wrap-0/hunk-0"), r"secondary=1 .*flag0=true"),
    ("studio-palette-quick-appearance", "pattern:form-quick", "--click", "root/sidebar/jump", ("--then", "palette-layer/center/palette-frame/quick-jump/results/cmd:appearance"), r"dark=true"),
    ("studio-palette-quick-style", "pattern:form-quick", "--click", "root/sidebar/jump", ("--then", "palette-layer/center/palette-frame/quick-jump/results/cmd:style-editorial"), r"style=editorial"),
    ("studio-a11y-wide-hc", "pattern:form-quick", "--click", "root/sidebar/footer/a11y", ("--then", "a11y-layer/anchor/panel-frame/panel/hc"), r"hc=true"),
    ("studio-a11y-wide-density", "pattern:form-quick", "--click", "root/sidebar/footer/a11y", ("--then", "a11y-layer/anchor/panel-frame/panel/density-box/density/compact"), r"density=compact"),
    ("studio-a11y-wide-rtl", "pattern:nav-rail", "--click", "root/sidebar/footer/a11y", ("--then", "a11y-layer/anchor/panel-frame/panel/rtl"), r"rtl=true"),
    ("studio-a11y-wide-motion", "pattern:nav-rail", "--click", "root/sidebar/footer/a11y", ("--then", "a11y-layer/anchor/panel-frame/panel/motion"), r"motion=reduced"),
    ("studio-a11y-narrow-popover", "pattern:form-quick", "--click", "root/header/top/a11y", ("--width", "640", "--then", "a11y-layer/anchor/panel-frame/panel/hc"), r"hc=true"),
    ("studio-style-glass-to-elevated", "pattern:form-quick", "--click", "root/sidebar-slot/sidebar/footer/a11y", ("--style", "glass", "--then", "a11y-layer/anchor/panel-frame/panel/style-box/style/elevated"), r"style=elevated"),
    ("studio-style-glass-aaa-override", "pattern:data-table-pro", "--click", "root/sidebar-slot/sidebar/footer/a11y", ("--style", "glass", "--then", "a11y-layer/anchor/panel-frame/panel/hc"), r"hc=true .*style=standard"),
    ("studio-style-narrow-editorial", "pattern:nav-dock-area", "--click", "root/header/top/a11y", ("--width", "640", "--then", "a11y-layer/anchor/panel-frame/panel/style-box/style/editorial"), r"style=editorial"),
]
parser = argparse.ArgumentParser()
parser.add_argument("--output", type=Path, default=root / "artifacts/interactions")
out = parser.parse_args().output
out.mkdir(parents=True, exist_ok=True)
results=[]
for name, scene, method, target, extra, expected in cases:
 f=out / f"{name}.png"
 cp=subprocess.run([str(root/"build/bloodlineui-studio"),"--scene",scene,method,target,*extra,"--snap",str(f)],capture_output=True,text=True,timeout=25)
 ok=cp.returncode==0 and bool(re.search(expected,cp.stdout)) and f.is_file()
 r={"name":name,"scene":scene,"ok":ok,"expected":expected,"output":cp.stdout.strip(),"stderr":cp.stderr.strip()}
 if ok: r["sha256"]=hashlib.sha256(f.read_bytes()).hexdigest()
 print(name, "passed" if ok else "failed", cp.stdout.strip(), cp.stderr.strip(), flush=True)
 results.append(r)
(out/"report.json").write_text(json.dumps(results,indent=2)+"\n")
print(sum(r["ok"] for r in results),"/",len(results),"native interaction probes")
if not all(r["ok"] for r in results): raise SystemExit(1)
