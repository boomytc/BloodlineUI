#!/usr/bin/env python3
"""Tri-track Mobile verification:
- --headless:      89-scene macOS headless PNG matrix (Phone iOS/Android + Tablet + presets/AAA/RTL/ZH/IME)
- --ios-sim:       Real iOS Simulator build + iPhone & iPad Metal screenshot smoke
- --android-build: Real Android NDK android-arm64 cdylib + header + symbol + JNI clang check
- --all:           Run all three tracks
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import time
import zlib
from pathlib import Path

root = Path(__file__).resolve().parents[1]


def workspace_toolchain() -> str:
    return subprocess.check_output(
        [sys.executable, str(root / "scripts/manifest.py"), "--toolchain"],
        text=True,
    ).strip()


def default_cache_dir(version: str) -> Path:
    base = Path(os.environ.get("XDG_CACHE_HOME") or (Path.home() / ".cache"))
    return base / f"bloodlineui-native-{version}/cache"

REQUIRED_ANDROID_SYMBOLS = [
    "bl_mobile_create",
    "bl_mobile_destroy",
    "bl_mobile_resize",
    "bl_mobile_set_edges",
    "bl_mobile_route_event",
    "bl_mobile_frame",
    "bl_mobile_requests",
    "bl_mobile_set_scene",
    "bl_mobile_set_theme",
]


def verify_png(path: Path, expected_w: int | None = None, expected_h: int | None = None) -> dict:
    data = path.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n" and data[12:16] == b"IHDR", "invalid PNG header"
    assert b"IEND" in data[-16:], "truncated PNG (missing IEND)"
    w, h = struct.unpack(">II", data[16:24])
    if expected_w is not None:
        assert w == expected_w, f"width mismatch: {w} != {expected_w}"
    if expected_h is not None:
        assert h == expected_h, f"height mismatch: {h} != {expected_h}"
    assert len(data) > 800, f"suspiciously small PNG ({len(data)} bytes)"

    # Decode IDAT chunks to confirm image is non-blank (contains multiple distinct pixel values).
    idat = bytearray()
    pos = 8
    while pos + 8 <= len(data):
        length = struct.unpack(">I", data[pos:pos + 4])[0]
        ctype = data[pos + 4:pos + 8]
        if ctype == b"IDAT":
            idat.extend(data[pos + 8:pos + 8 + length])
        pos += 12 + length
    raw = zlib.decompress(bytes(idat))
    sample = raw[::max(1, len(raw) // 4096)]
    assert len(set(sample)) >= 4, "rendered PNG appears blank/solid color"
    return {"width": w, "height": h, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}


def run_headless(binary: Path, out_dir: Path) -> bool:
    out_dir.mkdir(parents=True, exist_ok=True)
    catalog = json.loads((root / "docs/mobile_catalog.json").read_text())
    bin_str = str(binary.resolve())
    registry = subprocess.check_output([bin_str, "--list-scenes"], text=True).splitlines()
    expected = [row["slug"] for row in catalog["patterns"]]
    assert registry == expected, f"mobile registry drift: {len(registry)} != {len(expected)}"

    results = []

    def render(scene: str, platform: str, device: str, width: int, height: int, extra=(), tag: str = ""):
        name = (tag or scene or "shell").replace(":", "_")
        folder = out_dir / f"{platform}_{device}_{width}x{height}"
        folder.mkdir(parents=True, exist_ok=True)
        dest = folder / f"{name}.png"
        cmd = [bin_str, "--platform", platform, "--device", device,
               "--width", str(width), "--height", str(height), "--snap", str(dest)]
        if scene:
            cmd += ["--scene", scene]
        cmd += list(extra)
        t0 = time.monotonic()
        cp = subprocess.run(cmd, text=True, capture_output=True, timeout=45)
        rec = {"scene": scene, "platform": platform, "device": device, "width": width, "height": height,
               "tag": tag, "returncode": cp.returncode, "seconds": round(time.monotonic() - t0, 3),
               "file": str(dest.relative_to(out_dir))}
        try:
            assert cp.returncode == 0, cp.stderr.strip() or f"exit {cp.returncode}"
            assert "rendered nodes=" in cp.stdout, f"missing report: {cp.stdout}"
            meta = verify_png(dest, width, height)
            rec.update(ok=True, **meta)
        except Exception as exc:
            rec.update(ok=False, error=str(exc))
            print("FAIL headless:", rec, flush=True)
        results.append(rec)
        return rec

    # 1. All 89 scenes: phone-capable on iOS 390x844 & Android 412x915 (alternating or full coverage),
    #    tablet-only scenes on iPad Landscape 1194x834 & Portrait 834x1194.
    render("", "ios", "iphone", 390, 844, tag="shell_ios_phone")
    render("", "android", "android", 412, 915, ("--dark",), tag="shell_android_phone_dark")
    render("", "ios", "ipad-landscape", 1194, 834, tag="shell_ipad_landscape")

    for idx, row in enumerate(catalog["patterns"], 1):
        slug = row["slug"]
        ffs = row["form_factors"]
        if "phone" in ffs:
            if idx % 2 == 1:
                render(slug, "ios", "iphone", 390, 844)
            else:
                render(slug, "android", "android", 412, 915)
        else:
            render(slug, "ios", "ipad-landscape", 1194, 834)
        if idx % 25 == 0:
            print(f"headless catalog {idx}/{len(catalog['patterns'])}", flush=True)

    # 2. Representative Tablet Portrait, Foldable, 4 StylePresets, Light/Dark, AAA, RTL, ZH, IME matrix.
    matrix_cases = [
        ("mobile:nav-tab-bar-glass-pill", "ios", "iphone", 390, 844, ("--style", "glass"), "preset_glass_light"),
        ("mobile:nav-tab-bar-glass-pill", "ios", "iphone", 390, 844, ("--style", "glass", "--dark"), "preset_glass_dark"),
        ("mobile:nav-tab-bar-glass-pill", "ios", "iphone", 390, 844, ("--style", "glass", "--high-contrast"), "preset_glass_aaa"),
        ("mobile:form-grouped", "android", "android", 412, 915, ("--style", "editorial"), "preset_editorial_android"),
        ("mobile:col-cards-featured-hero", "android", "android", 412, 915, ("--style", "elevated", "--dark"), "preset_elevated_dark"),
        ("mobile:form-ime-chat", "ios", "iphone", 390, 844, ("--ime",), "ime_open_ios"),
        ("mobile:form-ime-otp-code", "android", "android", 412, 915, ("--ime", "--lang", "zh"), "ime_otp_zh_android"),
        ("mobile:ovl-action-sheet", "ios", "iphone", 390, 844, ("--rtl",), "rtl_action_sheet_ios"),
        ("mobile:ovl-action-sheet", "android", "android", 412, 915, ("--rtl", "--dark"), "rtl_action_sheet_android"),
        ("mobile:tab-master-detail", "ios", "ipad", 834, 1194, ("--style", "glass"), "tablet_portrait_glass"),
        ("mobile:tab-three-column", "android", "ipad-landscape", 1194, 834, ("--dark", "--lang", "zh"), "tablet_landscape_zh"),
        ("mobile:tab-foldable-hinge-split", "android", "foldable", 768, 920, ("--style", "elevated"), "foldable_hinge"),
    ]
    for slug, plat, dev, w, h, extra, tag in matrix_cases:
        render(slug, plat, dev, w, h, extra, tag=tag)

    ok_count = sum(1 for r in results if r["ok"])
    (out_dir / "report.json").write_text(json.dumps({
        "registry": len(registry),
        "ok": ok_count,
        "total": len(results),
        "renders": results,
    }, indent=2) + "\n")
    print(f"headless mobile PNGs {ok_count} / {len(results)}", flush=True)
    return ok_count == len(results)


def find_simulator_udid(preferred_names: tuple[str, ...], fallback_prefix: str) -> tuple[str, str]:
    raw = subprocess.check_output(["xcrun", "simctl", "list", "devices", "available", "-j"], text=True)
    devices_map = json.loads(raw)["devices"]
    all_devs = [d for devs in devices_map.values() for d in devs if d.get("isAvailable", True)]
    for pref in preferred_names:
        for d in all_devs:
            if d["name"] == pref:
                return d["udid"], d["name"]
    for d in all_devs:
        if d["name"].startswith(fallback_prefix):
            return d["udid"], d["name"]
    raise RuntimeError(f"No available iOS Simulator matching {preferred_names} or {fallback_prefix}*")


def run_ios_sim(out_dir: Path) -> bool:
    out_dir.mkdir(parents=True, exist_ok=True)
    for stale in out_dir.glob("*.png"):
        stale.unlink(missing_ok=True)
    version = workspace_toolchain()
    build_script = root / "apps/studio_mobile/ios/build_sim.sh"
    out_build = Path(os.environ.get("OUT_DIR") or (Path(tempfile.gettempdir()) / "bloodlineui-ios-sim-build"))
    env = os.environ.copy()
    env.setdefault("BLOOD_BIN", str(root / f".blood/toolchains/{version}/blood"))
    env.setdefault("BLOOD_CACHE_DIR", str(default_cache_dir(version)))
    env["OUT_DIR"] = str(out_build)
    subprocess.run([str(build_script)], env=env, check=True)
    app_bundle = out_build / "BloodlineMobileStudio.app"
    assert app_bundle.is_dir(), f"missing built app bundle: {app_bundle}"

    bundle_id = "com.bloodlineui.studio-mobile"
    targets = [
        ("iphone", ("iPhone 18 Pro Max", "iPhone 17 Pro Max", "iPhone 16 Pro"), "iPhone",
         {"BLOODLINE_SCENE": "mobile:nav-tab-bar-glass-pill", "BLOODLINE_STYLE": "glass", "BLOODLINE_LANG": "en"}),
        ("ipad", ("iPad Pro 11-inch (M5)", "iPad Pro 11-inch (M4)", "iPad Pro 13-inch (M5)"), "iPad",
         {"BLOODLINE_SCENE": "mobile:tab-three-column", "BLOODLINE_STYLE": "standard", "BLOODLINE_DARK": "1", "BLOODLINE_LANG": "zh"}),
    ]
    results = []
    for tag, prefs, prefix, child_env in targets:
        udid, dev_name = find_simulator_udid(prefs, prefix)
        print(f"iOS Simulator [{tag}]: {dev_name} ({udid})", flush=True)
        subprocess.run(["xcrun", "simctl", "boot", udid], capture_output=True)
        subprocess.run(["xcrun", "simctl", "bootstatus", udid, "-b"], check=True, timeout=120)
        subprocess.run(["xcrun", "simctl", "terminate", udid, bundle_id], capture_output=True)
        subprocess.run(["xcrun", "simctl", "install", udid, str(app_bundle)], check=True, timeout=60)

        launch_env = os.environ.copy()
        for k, v in child_env.items():
            launch_env[f"SIMCTL_CHILD_{k}"] = v
        cp = subprocess.run(["xcrun", "simctl", "launch", udid, bundle_id], env=launch_env, text=True, capture_output=True, check=True, timeout=60)
        launch_out = cp.stdout.strip()
        print(f"  launched: {launch_out}", flush=True)
        pid_match = re.search(r":\s*(\d+)\s*$", launch_out)
        assert pid_match, f"unable to parse launched simulator PID from: {launch_out}"
        pid = int(pid_match.group(1))
        for _ in range(5):
            time.sleep(0.5)
            try:
                os.kill(pid, 0)
            except ProcessLookupError as exc:
                raise RuntimeError(f"iOS Simulator app [{tag}] (pid {pid}) exited prematurely before capture") from exc

        shot = out_dir / f"{tag}_sim.png"
        subprocess.run(["xcrun", "simctl", "io", udid, "screenshot", str(shot)], check=True, timeout=30)
        try:
            os.kill(pid, 0)
        except ProcessLookupError as exc:
            raise RuntimeError(f"iOS Simulator app [{tag}] (pid {pid}) crashed during capture") from exc
        meta = verify_png(shot)
        results.append({"tag": tag, "device": dev_name, "udid": udid, "pid": pid, "file": str(shot.relative_to(out_dir)), "ok": True, **meta})
        subprocess.run(["xcrun", "simctl", "terminate", udid, bundle_id], capture_output=True)

    (out_dir / "report.json").write_text(json.dumps({"simulators": results}, indent=2) + "\n")
    print(f"iOS Simulator captures {len(results)} / {len(targets)} OK", flush=True)
    return True


def find_android_ndk() -> Path:
    for var in ("ANDROID_NDK_HOME", "ANDROID_NDK_ROOT", "NDK_HOME"):
        val = os.environ.get(var)
        if val and Path(val).is_dir():
            return Path(val)
    sdk_roots = []
    for var in ("ANDROID_HOME", "ANDROID_SDK_ROOT"):
        val = os.environ.get(var)
        if val:
            sdk_roots.append(Path(val) / "ndk")
    sdk_roots.extend([
        Path.home() / "Library/Android/sdk/ndk",
        Path.home() / "Android/Sdk/ndk",
    ])
    for ndk_root in sdk_roots:
        if ndk_root.is_dir():
            versions = sorted(p for p in ndk_root.iterdir() if p.is_dir())
            if versions:
                return versions[-1]
    raise RuntimeError("Android NDK not found (checked ANDROID_NDK_HOME, ANDROID_HOME/ndk, ~/Library/Android/sdk/ndk, ~/Android/Sdk/ndk)")


def find_android_clang(prebuilt: Path) -> Path:
    preferred = prebuilt / "bin/aarch64-linux-android28-clang"
    if preferred.is_file():
        return preferred
    candidates = sorted((prebuilt / "bin").glob("aarch64-linux-android*-clang"))
    if candidates:
        return candidates[-1]
    raise RuntimeError(f"missing NDK aarch64 clang under {prebuilt / 'bin'}")


def run_android_build() -> bool:
    version = workspace_toolchain()
    blood = os.environ.get("BLOOD") or str(root / f".blood/toolchains/{version}/blood")
    out_dir = root / "build/android"
    out_dir.mkdir(parents=True, exist_ok=True)
    so_path = out_dir / "libbloodlineui_mobile.so"
    hdr_path = out_dir / "bloodlineui_mobile_android.h"

    env = os.environ.copy()
    env.setdefault("BLOOD_DB", str(Path(tempfile.gettempdir()) / "blood-db-android-verify"))
    env.setdefault("BLOOD_CACHE_DIR", str(default_cache_dir(version)))
    env.setdefault("BLOOD_JOBS", "3")
    env.setdefault("BLOOD_THREADS", "3")

    subprocess.run([
        blood, "build", "studio_mobile.android",
        "--target", "android-arm64",
        "--emit", "cdylib",
        "--emit-header", str(hdr_path),
        "-o", str(so_path),
    ], cwd=str(root), env=env, check=True)

    assert so_path.is_file() and hdr_path.is_file(), "missing Android cdylib or generated C header"

    # Verify ELF64 AArch64 header magic: 0x7f ELF, class=2 (64-bit), e_machine=183 (0xB7, AArch64).
    elf = so_path.read_bytes()
    assert elf[:4] == b"\x7fELF" and elf[4] == 2, "not a valid ELF64 binary"
    e_machine = struct.unpack("<H", elf[18:20])[0]
    assert e_machine == 183, f"expected EM_AARCH64 (183), got {e_machine}"

    ndk = find_android_ndk()
    prebuilt = next(p for p in (ndk / "toolchains/llvm/prebuilt").iterdir() if p.is_dir())
    llvm_nm = prebuilt / "bin/llvm-nm"
    nm_tool = str(llvm_nm) if llvm_nm.is_file() else (shutil.which("llvm-nm") or shutil.which("nm"))
    assert nm_tool, "no llvm-nm or nm found to inspect exported symbols"
    sym_out = subprocess.check_output([nm_tool, "-D", "--defined-only", str(so_path)], text=True)
    missing = [sym for sym in REQUIRED_ANDROID_SYMBOLS if sym not in sym_out]
    assert not missing, f"missing exported Android C ABI symbols: {missing}"

    # Compile-check Kotlin/JNI C bridge against BOTH the emitted C header and the #else fallback declarations.
    clang = find_android_clang(prebuilt)
    jni_c = root / "apps/studio_mobile/android/jni/bloodlineui_jni.c"
    obj_out = out_dir / "bloodlineui_jni.o"
    subprocess.run([
        str(clang), "-std=c11", "-Wall", "-Wextra", "-Werror",
        "-DBLOODLINEUI_ANDROID_HEADER",
        "-I", str(out_dir),
        "-c", str(jni_c), "-o", str(obj_out),
    ], check=True)
    obj_out.unlink(missing_ok=True)
    subprocess.run([
        str(clang), "-std=c11", "-Wall", "-Wextra", "-Werror",
        "-c", str(jni_c), "-o", str(obj_out),
    ], check=True)
    obj_out.unlink(missing_ok=True)
    print(f"Android arm64 cdylib OK: {so_path.stat().st_size} bytes, {len(REQUIRED_ANDROID_SYMBOLS)}/9 C ABI symbols, JNI C11 (header + fallback) clean", flush=True)
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--binary", type=Path, default=root / "build/bloodlineui-studio-mobile")
    ap.add_argument("--headless", action="store_true", help="run macOS headless 89-scene + matrix PNG capture")
    ap.add_argument("--ios-sim", action="store_true", help="build and smoke-test real iPhone & iPad Simulators")
    ap.add_argument("--android-build", action="store_true", help="build android-arm64 cdylib and verify symbols + JNI")
    ap.add_argument("--all", action="store_true", help="run all three verification tracks")
    args = ap.parse_args()

    do_headless = args.headless or args.all or not (args.ios_sim or args.android_build)
    do_ios = args.ios_sim or args.all
    do_android = args.android_build or args.all

    ok = True
    if do_headless:
        ok = run_headless(args.binary, root / "artifacts/mobile/matrix") and ok
    if do_ios:
        ok = run_ios_sim(root / "artifacts/mobile/ios_sim") and ok
    if do_android:
        ok = run_android_build() and ok
    if not ok:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
