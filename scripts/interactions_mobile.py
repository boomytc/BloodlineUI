#!/usr/bin/env python3
"""Drive native Mobile Studio input events and assert real state & pixel transitions."""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[1]

# Each probe: (name, scene, mode, target, extra_args, pattern, require_diff)
# All standalone scenes render inside studio/stage/...
st = "stage"
CASES = [
    # --- Studio shell & global appearance/env probes (6) ---
    ("shell-phone-open-scene", "", "--click", "catalog/list-scroll/item-0",
     ("--platform", "ios", "--device", "iphone"), r"scene=mobile:nav-tab-bar-standard", True),
    ("shell-phone-switch-category", "", "--click", "catalog/cat-tabs/c1",
     ("--platform", "android", "--device", "android"), r"platform=android form_factor=phone", True),
    ("shell-toolbar-style-glass", "", "--click", "toolbar/style",
     ("--platform", "ios", "--device", "iphone"), r"style=glass", True),
    ("shell-toolbar-dark-toggle", "", "--click", "toolbar/dark",
     ("--platform", "ios", "--device", "iphone"), r"dark=true", True),
    ("shell-toolbar-platform-switch", "", "--click", "toolbar/platform",
     ("--platform", "ios", "--device", "iphone"), r"platform=android", True),
    ("shell-toolbar-lang-zh", "", "--click", "toolbar/lang",
     ("--platform", "ios", "--device", "ipad-landscape"), r"form_factor=tablet .*lang=zh", True),

    # --- Category 1: Navigation (10) ---
    ("nav-tab-bar-standard-switch", "mobile:nav-tab-bar-standard", "--click", f"{st}/scene/tab-bar/tabs/inbox",
     ("--platform", "ios", "--device", "iphone"), r"choice=2 .*last=choose:2", True),
    ("nav-tab-bar-glass-pill-switch", "mobile:nav-tab-bar-glass-pill", "--click", f"{st}/scene/tab-bar/dock/explore",
     ("--platform", "ios", "--device", "iphone", "--style", "glass"), r"style=glass .*choice=1", True),
    ("nav-tab-bar-glass-aaa-degrade", "mobile:nav-tab-bar-glass-pill", "--click", f"{st}/scene/tab-bar/dock/profile",
     ("--platform", "ios", "--device", "iphone", "--style", "glass", "--high-contrast"), r"style=standard .*hc=true .*choice=3", True),
    ("nav-tab-bar-badged-switch", "mobile:nav-tab-bar-badged", "--click", f"{st}/scene/tab-bar/tabs/inbox",
     ("--platform", "android", "--device", "android"), r"platform=android .*choice=2", True),
    ("nav-tab-bar-center-create", "mobile:nav-tab-bar-center-action", "--click", f"{st}/scene/tab-bar/tabs/center-slot/center-action",
     ("--platform", "ios", "--device", "iphone"), r"last=create", True),
    ("nav-top-large-collapse", "mobile:nav-top-large-title", "--click", f"{st}/scene/toggle-collapse",
     ("--platform", "ios", "--device", "iphone"), r"flag0=true", True),
    ("nav-top-segmented-switch", "mobile:nav-top-segmented", "--click", f"{st}/scene/top-nav/seg-wrap/segments/week",
     ("--platform", "android", "--device", "android", "--rtl"), r"rtl=true .*choice=1", True),
    ("nav-stack-pop-root", "mobile:nav-stack-push", "--click", f"{st}/nav-stack/pop-root",
     ("--platform", "ios", "--device", "iphone"), r"last=pop_root", True),
    ("nav-stack-predictive-commit", "mobile:nav-stack-predictive-back", "--click", f"{st}/nav-pred/controls/commit",
     ("--platform", "android", "--device", "android"), r"last=back_commit", True),
    ("nav-stack-nested-next", "mobile:nav-stack-nested-flow", "--click", f"{st}/nav-flow/flow-actions/next",
     ("--platform", "ios", "--device", "iphone", "--lang", "zh"), r"lang=zh .*choice=1", True),

    # --- Category 2: Forms & IME (11) ---
    ("form-switches-toggle", "mobile:form-touch-switches", "--click", f"{st}/switches/row-1/haptics",
     ("--platform", "ios", "--device", "iphone"), r"last=flag:1=true", True),
    ("form-radios-select", "mobile:form-touch-radios", "--click", f"{st}/radios/radios/exp",
     ("--platform", "android", "--device", "android"), r"choice=1", True),
    ("form-sliders-preset-hi", "mobile:form-touch-sliders", "--click", f"{st}/sliders/media/presets/p-hi",
     ("--platform", "ios", "--device", "iphone", "--style", "elevated"), r"style=elevated .*last=progress", True),
    ("form-chips-toggle", "mobile:form-touch-chips", "--click", f"{st}/chips/grid/c1",
     ("--platform", "android", "--device", "android", "--style", "editorial"), r"style=editorial .*last=flag:1=true", True),
    ("form-grouped-submit", "mobile:form-grouped", "--click", f"{st}/grouped/submit",
     ("--platform", "ios", "--device", "iphone"), r"last=submit-grouped", False),
    ("form-wizard-advance", "mobile:form-wizard-steps", "--click", f"{st}/wizard/nav/next",
     ("--platform", "android", "--device", "android"), r"choice=1", True),
    ("form-ime-chat-send-clear", "mobile:form-ime-chat", "--click", f"{st}/scene/ime-chat/dock/row/send",
     ("--platform", "ios", "--device", "iphone", "--ime"), r"ime=260\.0 .*text= last=clear", True),
    ("form-ime-quick-note-priority", "mobile:form-ime-quick-note", "--click", f"{st}/scene/ime-note/dock/accessory/priority",
     ("--platform", "android", "--device", "android", "--ime"), r"ime=260\.0 .*secondary=2", True),
    ("form-picker-date-step-year", "mobile:form-picker-wheel-date", "--click", f"{st}/date-wheel/wheels/year/y-up",
     ("--platform", "ios", "--device", "iphone"), r"last=2027-04-15", True),
    ("form-picker-cart-inc", "mobile:form-picker-stepper-cart", "--click", f"{st}/cart-stepper/l0/stp/increase",
     ("--platform", "android", "--device", "android", "--density", "comfortable"), r"density=comfortable .*count=3", True),
    ("form-picker-swatch-select", "mobile:form-picker-color-swatches", "--click", f"{st}/swatches/grid/sw-2",
     ("--platform", "ios", "--device", "iphone", "--dark"), r"dark=true .*choice=2", True),

    # --- Category 3: Collections & Media (7) ---
    ("col-list-expand-toggle", "mobile:col-list-expandable-sections", "--click", f"{st}/scene/exp-0/toggle",
     ("--platform", "ios", "--device", "iphone"), r"flag0=false", True),
    ("col-swipe-reset", "mobile:col-list-swipe-actions", "--click", f"{st}/scene/swipe-hint/reset",
     ("--platform", "ios", "--device", "iphone"), r"last=swipe_reset", True),
    ("col-swipe-archive", "mobile:col-list-swipe-archive-delete", "--click", f"{st}/scene/ad0/archive",
     ("--platform", "android", "--device", "android"), r"last=archived:0", False),
    ("col-multiselect-all", "mobile:col-list-multi-select-toolbar", "--click", f"{st}/scene/bar/all",
     ("--platform", "android", "--device", "android"), r"last=flag:2=true", True),
    ("col-pull-refresh-trigger", "mobile:col-feed-pull-refresh", "--click", f"{st}/scene/pull-hdr/top/refresh",
     ("--platform", "ios", "--device", "iphone"), r"last=pull_update", True),
    ("col-cards-carousel-next", "mobile:col-cards-horizontal-carousel", "--click", f"{st}/scene/pager/next",
     ("--platform", "ios", "--device", "iphone", "--style", "glass"), r"choice=1", True),
    ("col-gallery-pinch-zoom-in", "mobile:col-gallery-pinch-viewer", "--click", f"{st}/scene/controls/zoom-btns/z-in",
     ("--platform", "android", "--device", "android", "--dark"), r"last=pinch", True),

    # --- Category 4: Overlays & System Feedback (7) ---
    ("ovl-sheet-half-to-full", "mobile:ovl-sheet-half-full", "--click", f"{st}/scene/sheet/grab-btn",
     ("--platform", "ios", "--device", "iphone"), r"last=sheet_next", True),
    ("ovl-sheet-filter-apply", "mobile:ovl-sheet-filter", "--click", f"{st}/scene/sheet/apply",
     ("--platform", "android", "--device", "android"), r"last=apply_filters", False),
    ("ovl-action-sheet-ios-cancel", "mobile:ovl-action-sheet", "--click", f"{st}/scene/ios-cancel-card/cancel",
     ("--platform", "ios", "--device", "iphone"), r"flag0=false", True),
    ("ovl-action-sheet-android-cancel", "mobile:ovl-action-sheet", "--click", f"{st}/scene/android-sheet/hdr/cancel",
     ("--platform", "android", "--device", "android"), r"flag0=false", True),
    ("ovl-alert-confirm-destructive", "mobile:ovl-alert-destructive", "--click", f"{st}/scene/dialog/actions/confirm",
     ("--platform", "ios", "--device", "iphone", "--high-contrast"), r"hc=true .*last=confirmed_delete", False),
    ("ovl-snackbar-undo", "mobile:ovl-snackbar-undo", "--click", f"{st}/scene/snack/bar/undo",
     ("--platform", "android", "--device", "android"), r"last=undo_archive", False),
    ("ovl-toast-pill-cycle", "mobile:ovl-toast-pill-hud", "--click", f"{st}/scene/ctrl/cycle",
     ("--platform", "ios", "--device", "iphone", "--reduced-motion"), r"choice=1", True),

    # --- Category 5: Mobile Workflows (5) ---
    ("flow-chat-thread-send", "mobile:flow-chat-thread", "--click", f"{st}/wf-chat-thread/composer-dock/composer-row/send",
     ("--platform", "ios", "--device", "iphone", "--ime"), r"ime=260\.0 .*last=clear", True),
    ("flow-chat-inbox-filter", "mobile:flow-chat-inbox", "--click", f"{st}/wf-chat-inbox/filters/f-unread",
     ("--platform", "android", "--device", "android"), r"secondary=1", True),
    ("flow-social-stream-like", "mobile:flow-social-stream", "--click", f"{st}/wf-social-stream/stream/p0/actions/like",
     ("--platform", "ios", "--device", "iphone"), r"last=flag:0=", True),
    ("flow-map-sheet-detent", "mobile:flow-map-sheet", "--click", f"{st}/wf-map-sheet/overlay-col/place-sheet/detent-bar/cycle-detent",
     ("--platform", "ios", "--device", "iphone", "--style", "glass"), r"last=sheet_next", True),
    ("flow-checkout-confirm", "mobile:flow-checkout-sheet", "--click", f"{st}/wf-checkout-sheet/sheet/pay",
     ("--platform", "android", "--device", "android", "--lang", "zh"), r"lang=zh .*last=flag:1=true", True),

    # --- Category 6: Tablet & Foldable (6) ---
    ("tab-nav-rail-select", "mobile:tab-nav-rail", "--click", f"{st}/tb-nav-rail/rail/nav-inbox",
     ("--platform", "ios", "--device", "ipad-landscape"), r"form_factor=tablet .*choice=1", True),
    ("tab-master-detail-select", "mobile:tab-master-detail", "--click", f"{st}/tb-master-detail/master/master-list/mi1",
     ("--platform", "android", "--device", "ipad-landscape"), r"form_factor=tablet .*choice=1", True),
    ("tab-three-column-select-folder", "mobile:tab-three-column", "--click", f"{st}/tb-three-col/sidebar/f1",
     ("--platform", "ios", "--device", "ipad-landscape", "--style", "glass"), r"style=glass .*choice=1", True),
    ("tab-inspector-toggle", "mobile:tab-inspector-split", "--click", f"{st}/tb-inspector-split/document/doc-bar/toggle-inspector",
     ("--platform", "ios", "--device", "ipad-landscape"), r"flag0=false", True),
    ("tab-canvas-toolbar-dock", "mobile:tab-canvas-toolbar", "--click", f"{st}/tb-canvas-toolbar/hud/top-hud/zoom-pill/cycle-dock",
     ("--platform", "android", "--device", "ipad"), r"form_factor=tablet .*secondary=1", True),
    ("tab-foldable-posture", "mobile:tab-foldable-hinge-split", "--click", f"{st}/tb-foldable-hinge/trailing-pane/cycle-posture",
     ("--platform", "android", "--device", "foldable", "--rtl"), r"device=foldable .*rtl=true .*choice=1", True),
]


def run_probe(binary: str, out_dir: Path, case) -> dict:
    name, scene, mode, target, extra, pattern, require_diff = case
    before_png = out_dir / f"{name}_before.png"
    after_png = out_dir / f"{name}_after.png"
    base_cmd = [binary]
    if scene:
        base_cmd += ["--scene", scene]
    base_cmd += list(extra)

    cp_before = subprocess.run(base_cmd + ["--snap", str(before_png)], text=True, capture_output=True, timeout=45)
    cp_after = subprocess.run(base_cmd + [mode, target, "--snap", str(after_png)], text=True, capture_output=True, timeout=45)

    ok = (
        cp_before.returncode == 0
        and cp_after.returncode == 0
        and before_png.is_file()
        and after_png.is_file()
        and bool(re.search(pattern, cp_after.stdout))
    )
    h_before = hashlib.sha256(before_png.read_bytes()).hexdigest() if before_png.is_file() else ""
    h_after = hashlib.sha256(after_png.read_bytes()).hexdigest() if after_png.is_file() else ""
    diff_ok = (h_before != h_after) if require_diff else True
    if not diff_ok:
        ok = False
    return {
        "name": name,
        "scene": scene,
        "ok": ok,
        "pixel_diff": h_before != h_after,
        "require_diff": require_diff,
        "stdout_after": cp_after.stdout.strip(),
        "stderr_after": cp_after.stderr.strip(),
        "rc_before": cp_before.returncode,
        "rc_after": cp_after.returncode,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--binary", type=Path, default=root / "build/bloodlineui-studio-mobile")
    ap.add_argument("--output", type=Path, default=root / "artifacts/mobile/interactions")
    ap.add_argument("--filter", default="", help="run only probes whose name contains substring")
    args = ap.parse_args()

    out_dir = args.output.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    binary = str(args.binary.resolve())

    selected = [c for c in CASES if args.filter in c[0]] if args.filter else CASES
    results = []
    for case in selected:
        r = run_probe(binary, out_dir, case)
        results.append(r)
        if not r["ok"]:
            print("FAIL", r["name"], "rc=", r["rc_before"], r["rc_after"], "diff=", r["pixel_diff"],
                  "stdout=", r["stdout_after"], "stderr=", r["stderr_after"], flush=True)

    passed = sum(1 for r in results if r["ok"])
    (out_dir / "report.json").write_text(json.dumps({"passed": passed, "total": len(results), "probes": results}, indent=2) + "\n")
    print(f"mobile probes {passed} / {len(results)}", flush=True)
    if passed != len(results):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
