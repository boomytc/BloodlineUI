#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

# Keep compiler dispatch tied to the workspace pin, including during --version.
unset BLOOD_TOOLCHAIN BLOOD_STD_STORE BLOOD_OBJ_CACHE BLOOD_PKG_CACHE

version="$(python3 scripts/manifest.py --toolchain)"
if [[ -z "${BLOOD:-}" && -x "$PWD/.blood/toolchains/$version/blood" ]]; then
  BLOOD="$PWD/.blood/toolchains/$version/blood"
fi
BLOOD="${BLOOD:-$HOME/.local/share/blood-toolchains/$version/blood}"

state="${XDG_CACHE_HOME:-$HOME/.cache}/bloodlineui-native-$version"
export BLOOD_CACHE_DIR="${BLOOD_CACHE_DIR:-$state/cache}"
export BLOOD_CACHE="${BLOOD_CACHE:-$BLOOD_CACHE_DIR}"
export BLOOD_DB="${BLOOD_DB:-$state/store}"
export BLOOD_JOBS="${BLOOD_JOBS:-3}"
export BLOOD_THREADS="${BLOOD_THREADS:-3}"

if [[ ! -x "$BLOOD" ]] || ! actual="$("$BLOOD" --version)" || [[ "$actual " != "blood $version "* ]]; then
  echo "Blood $version is required. Set BLOOD to its executable." >&2
  exit 1
fi

python3 scripts/mobile_catalog.py --check

case "${1:-}" in
  --ios-sim)
    shift
    BLOOD_BIN="$BLOOD" ./apps/studio_mobile/ios/build_sim.sh "$@"
    for arg in "$@"; do
      if [[ "$arg" == "--check-shell" ]]; then
        exit 0
      fi
    done
    app_bundle="${OUT_DIR:-/tmp/bloodlineui-ios-sim-build}/BloodlineMobileStudio.app"
    booted_udid="$(xcrun simctl list devices booted -j | python3 -c 'import json,sys; d=json.load(sys.stdin)["devices"]; print(next((dev["udid"] for rt, devs in d.items() if "iOS" in rt for dev in devs if dev.get("state")=="Booted"), ""))')"
    if [[ -z "$booted_udid" ]]; then
      echo "No booted iOS Simulator found. Boot one via Simulator.app or 'xcrun simctl boot <UDID>', then re-run." >&2
      exit 1
    fi
    xcrun simctl install "$booted_udid" "$app_bundle"
    xcrun simctl launch "$booted_udid" com.bloodlineui.studio-mobile
    exit 0
    ;;
  --android-lib)
    shift
    mkdir -p build/android
    "$BLOOD" pkg fetch --offline >/dev/null 2>&1 || "$BLOOD" pkg fetch >&2
    "$BLOOD" build studio_mobile.android \
      --target android-arm64 \
      --emit cdylib \
      --emit-header build/android/bloodlineui_mobile_android.h \
      -o build/android/libbloodlineui_mobile.so "$@"
    echo "Built Android arm64 library: build/android/libbloodlineui_mobile.so"
    exit 0
    ;;
esac

"$BLOOD" pkg fetch --offline >/dev/null 2>&1 || "$BLOOD" pkg fetch >&2
mkdir -p build
"$BLOOD" build studio_mobile.cli.main -o build/bloodlineui-studio-mobile
if [[ "${1:-}" == "--build-only" ]]; then
  exit 0
fi
exec build/bloodlineui-studio-mobile "$@"
