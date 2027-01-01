#!/usr/bin/env python3
"""Print a Git package manifest pinned to this repository's HEAD."""
import argparse
from pathlib import Path
import re
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument("name", nargs="?", default="sample")
parser.add_argument("--target", choices=("desktop", "web", "mobile"), default=None, help="emit dependencies for desktop, web, or mobile target")
parser.add_argument("--web", action="store_true", help="shorthand for --target web")
parser.add_argument("--mobile", action="store_true", help="shorthand for --target mobile")
parser.add_argument("--public", action="store_true", help="use the public GitHub repository instead of a local file URI")
parser.add_argument("--toolchain", action="store_true", help="print just the workspace compiler version")
a = parser.parse_args()
if a.web and a.mobile:
    parser.error("choose only one of --web or --mobile")
if a.target is not None and ((a.web and a.target != "web") or (a.mobile and a.target != "mobile")):
    parser.error("conflicting --target and --web/--mobile flags")
target = "web" if a.web else ("mobile" if a.mobile else (a.target or "desktop"))
if not re.fullmatch(r"[A-Za-z_][A-Za-z_0-9]*", a.name):
    parser.error("choose a single Blood namespace identifier")
root = Path(__file__).resolve().parents[1]
pins = re.findall(r'^\s*toolchain:\s*"(\d+\.\d+\.\d+)"\s*$', (root / "workspace.blood").read_text(), re.M)
if len(pins) != 1:
    parser.error("expected one toolchain version in workspace.blood")
if a.toolchain:
    print(pins[0])
    raise SystemExit
revision = subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip()
url = "https://github.com/boomytc/BloodlineUI.git" if a.public else root.as_uri()
if target == "web":
    deps = f'''        Dep {{ name: "bloodlineui.core", source: .Git {{ url: "{url}", rev: "{revision}", path: "packages/core" }} }}
        Dep {{ name: "web_runtime", source: .Git {{ url: "{url}", rev: "{revision}", path: "packages/web_runtime" }} }}
        Dep {{ name: "bloodlineui.web", source: .Git {{ url: "{url}", rev: "{revision}", path: "packages/web" }} }}'''
elif target == "mobile":
    deps = f'''        Dep {{ name: "ui", source: .Blood, allow_ffi: true, allow_callbacks: ["blood_ui_live_relayout_cb"] }}
        Dep {{ name: "ui.app", source: .Blood, allow_ffi: true }}
        Dep {{ name: "bloodlineui.core", source: .Git {{ url: "{url}", rev: "{revision}", path: "packages/core" }} }}
        Dep {{ name: "bloodlineui.ui_base", source: .Git {{ url: "{url}", rev: "{revision}", path: "packages/ui_base" }}, allow_ffi: true }}
        Dep {{ name: "bloodlineui.mobile", source: .Git {{ url: "{url}", rev: "{revision}", path: "packages/mobile" }}, allow_ffi: true }}'''
else:
    deps = f'''        Dep {{ name: "ui", source: .Blood, allow_ffi: true, allow_callbacks: ["blood_ui_live_relayout_cb"] }}
        Dep {{ name: "ui.app", source: .Blood, allow_ffi: true }}
        Dep {{ name: "bloodlineui.core", source: .Git {{ url: "{url}", rev: "{revision}", path: "packages/core" }} }}
        Dep {{ name: "bloodlineui.ui_base", source: .Git {{ url: "{url}", rev: "{revision}", path: "packages/ui_base" }}, allow_ffi: true }}
        Dep {{ name: "bloodlineui.desktop", source: .Git {{ url: "{url}", rev: "{revision}", path: "packages/desktop" }}, allow_ffi: true }}'''
print(f'''Package {{
    name: "{a.name}"
    entry: "{a.name}.main"
    toolchain: "{pins[0]}"
    caps: []
    deps: [
{deps}
    ]
}}''')
