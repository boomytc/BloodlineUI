#!/usr/bin/env bash
set -euo pipefail

# Deterministic iOS Simulator (.app) build script for BloodlineUI Studio Mobile.
# Links Blood 0.0.26's ios-sim-arm64 staticlib with BloodViewController.m + metal_mac.m.
#
# Usage:
#   ./apps/studio_mobile/ios/build_sim.sh                  # build real BloodlineMobileStudio.app
#   ./apps/studio_mobile/ios/build_sim.sh --check-shell    # verify ObjC shell links with stub C ABI
#
# Optional env vars:
#   BLOOD_BIN       path to pinned Blood 0.0.26 binary
#   BLOOD_DB        isolated Blood DB dir (default: /tmp/blood-db-ios-sim)
#   BLOOD_CACHE_DIR isolated Blood cache dir (default: ${XDG_CACHE_HOME:-$HOME/.cache}/bloodlineui-ios-sim-<ver>/cache)
#   BLOOD_UI_PKG    explicit path to cached Blood `ui` package directory containing ios/BloodViewController.m
#   OUT_DIR         output build directory (default: /tmp/bloodlineui-ios-sim-build)
#   IOS_MIN_VER     simulator deployment target (default: 17.4)

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../../.." && pwd)"
TOOLCHAIN_VER="$(python3 "$ROOT_DIR/scripts/manifest.py" --toolchain)"
BLOOD_BIN="${BLOOD_BIN:-$ROOT_DIR/.blood/toolchains/$TOOLCHAIN_VER/blood}"
BLOOD_DB="${BLOOD_DB:-/tmp/blood-db-ios-sim}"
BLOOD_CACHE_DIR="${BLOOD_CACHE_DIR:-${BLOOD_CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/bloodlineui-ios-sim-$TOOLCHAIN_VER/cache}}"
OUT_DIR="${OUT_DIR:-/tmp/bloodlineui-ios-sim-build}"
IOS_MIN_VER="${IOS_MIN_VER:-17.4}"
IOS_LIB_PKG="${IOS_LIB_PKG:-studio_mobile.ios}"
IOS_LIB_ENTRY="${IOS_LIB_ENTRY:-$ROOT_DIR/apps/studio_mobile/ios_lib/ios_entry.blood}"
APP_NAME="BloodlineMobileStudio"
CHECK_SHELL=0

for arg in "$@"; do
    case "$arg" in
        --check-shell) CHECK_SHELL=1 ;;
        *) echo "Unknown argument: $arg" >&2; exit 2 ;;
    esac
done

find_ui_pkg() {
    if [[ -n "${BLOOD_UI_PKG:-}" && -f "$BLOOD_UI_PKG/ios/BloodViewController.m" ]]; then
        echo "$BLOOD_UI_PKG"
        return 0
    fi
    local pkg_cache="${BLOOD_PKG_CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/blood/v1/pkgs}"
    local locked_hash=""
    if [[ -f "$ROOT_DIR/package.lock" ]]; then
        locked_hash="$(python3 - "$ROOT_DIR/package.lock" <<'PY'
import re, sys
text = open(sys.argv[1], encoding="utf-8").read()
for block in text.split("LockedDep {")[1:]:
    m_name = re.search(r'name:\s*"([^"]+)"', block)
    if m_name and m_name.group(1) == "ui":
        m_hash = re.search(r'hash:\s*"blake3:([0-9a-fA-F]+)"', block)
        if m_hash:
            print(m_hash.group(1))
            break
PY
)"
    fi
    if [[ -n "$locked_hash" ]]; then
        local pinned="$pkg_cache/$locked_hash"
        if [[ ! -f "$pinned/ios/BloodViewController.m" && -x "$BLOOD_BIN" ]]; then
            (cd "$ROOT_DIR" && BLOOD_DB="$BLOOD_DB" BLOOD_CACHE_DIR="$BLOOD_CACHE_DIR" "$BLOOD_BIN" pkg fetch --offline >/dev/null 2>&1 || \
                BLOOD_DB="$BLOOD_DB" BLOOD_CACHE_DIR="$BLOOD_CACHE_DIR" "$BLOOD_BIN" pkg fetch >/dev/null 2>&1 || true)
        fi
        if [[ -f "$pinned/ios/BloodViewController.m" ]]; then
            echo "$pinned"
            return 0
        fi
        echo "error: pinned Blood ui package ($locked_hash) not found under $pkg_cache" >&2
        return 1
    fi
    local candidate
    for candidate in "$pkg_cache"/*/ios/BloodViewController.m; do
        if [[ -f "$candidate" ]]; then
            dirname "$(dirname "$candidate")"
            return 0
        fi
    done
    return 1
}

UI_PKG_DIR="$(find_ui_pkg)" || {
    echo "error: Blood 0.0.26 cached ui package (ios/BloodViewController.m) not found under ~/.cache/blood/v1/pkgs/" >&2
    exit 1
}

SDK_PATH="$(xcrun --sdk iphonesimulator --show-sdk-path)"
if [[ ! -d "$SDK_PATH" ]]; then
    echo "error: iphonesimulator SDK not installed" >&2
    exit 1
fi

mkdir -p "$OUT_DIR"
APP_BUNDLE="$OUT_DIR/${APP_NAME}.app"
rm -rf "$APP_BUNDLE"
mkdir -p "$APP_BUNDLE"

LINK_INPUTS=()
if [[ "$CHECK_SHELL" -eq 1 ]]; then
    cat > "$OUT_DIR/BloodApp.h" <<'EOF'
#pragma once
#include <stdbool.h>
#include <stdint.h>
uint64_t blood_ios_open(const void *p, uint64_t n);
bool blood_ios_close(uint64_t h);
uint32_t blood_ios_event(uint64_t h, uint32_t k, uint32_t m, int32_t a, int32_t b, uint64_t now, bool r, const void *t, uint64_t tn);
uint64_t blood_ios_snapshot(uint64_t h, void *out, uint64_t cap);
int32_t blood_last_trap_code(void);
const char *blood_last_trap_msg(void);
EOF
    cat > "$OUT_DIR/stub_blood_app.c" <<'EOF'
#include "BloodApp.h"
uint64_t blood_ios_open(const void *p, uint64_t n) { (void)p; (void)n; return 1; }
bool blood_ios_close(uint64_t h) { (void)h; return true; }
uint32_t blood_ios_event(uint64_t h, uint32_t k, uint32_t m, int32_t a, int32_t b, uint64_t now, bool r, const void *t, uint64_t tn) {
    (void)h; (void)k; (void)m; (void)a; (void)b; (void)now; (void)r; (void)t; (void)tn; return 0;
}
uint64_t blood_ios_snapshot(uint64_t h, void *out, uint64_t cap) { (void)h; (void)out; (void)cap; return 0; }
int32_t blood_last_trap_code(void) { return 0; }
const char *blood_last_trap_msg(void) { return ""; }
EOF
    LINK_INPUTS+=("$OUT_DIR/stub_blood_app.c")
else
    if [[ ! -f "$IOS_LIB_ENTRY" ]]; then
        echo "error: missing $IOS_LIB_ENTRY (Stage 5 ios_lib not created yet; pass --check-shell to verify host shell)" >&2
        exit 1
    fi
    STATICLIB="$OUT_DIR/libstudio_mobile_ios.a"
    (cd "$ROOT_DIR" && BLOOD_DB="$BLOOD_DB" BLOOD_CACHE_DIR="$BLOOD_CACHE_DIR" BLOOD_JOBS="${BLOOD_JOBS:-3}" BLOOD_THREADS="${BLOOD_THREADS:-3}" \
        BLOOD_IOS_SDK="$SDK_PATH" BLOOD_IOS_SIMULATOR_SDK="$SDK_PATH" \
        "$BLOOD_BIN" build "$IOS_LIB_PKG" \
        --target ios-sim-arm64 \
        --emit staticlib \
        --emit-header "$OUT_DIR/BloodApp.h" \
        -o "$STATICLIB")
    LINK_INPUTS+=("$STATICLIB")
fi

xcrun --sdk iphonesimulator clang \
    -std=c23 \
    -fobjc-arc \
    -Wall -Wextra \
    -target "arm64-apple-ios${IOS_MIN_VER}-simulator" \
    -isysroot "$SDK_PATH" \
    -I "$OUT_DIR" \
    -I "$UI_PKG_DIR" \
    -I "$UI_PKG_DIR/ios" \
    -I "$UI_PKG_DIR/mac" \
    "$SCRIPT_DIR/main.m" \
    "$SCRIPT_DIR/AppDelegate.m" \
    "$UI_PKG_DIR/ios/BloodViewController.m" \
    "$UI_PKG_DIR/mac/metal_mac.m" \
    "${LINK_INPUTS[@]}" \
    -framework UIKit \
    -framework Foundation \
    -framework Metal \
    -framework QuartzCore \
    -framework CoreText \
    -framework CoreGraphics \
    -framework ImageIO \
    -framework UniformTypeIdentifiers \
    -framework CoreVideo \
    -framework IOSurface \
    -o "$APP_BUNDLE/$APP_NAME"

cp "$SCRIPT_DIR/Info.plist" "$APP_BUNDLE/Info.plist"
codesign --force --sign - "$APP_BUNDLE" >/dev/null 2>&1 || true

echo "Built iOS Simulator bundle: $APP_BUNDLE"
