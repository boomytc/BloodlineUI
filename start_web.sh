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

state="${XDG_CACHE_HOME:-$HOME/.cache}/bloodlineui-web-$version"
export BLOOD_CACHE_DIR="${BLOOD_CACHE_DIR:-$state/cache}" BLOOD_DB="${BLOOD_DB:-$state/store}"
export BLOOD_JOBS="${BLOOD_JOBS:-3}" BLOOD_THREADS="${BLOOD_THREADS:-3}"

if [[ ! -x "$BLOOD" ]] || ! actual="$("$BLOOD" --version)" || [[ "$actual " != "blood $version "* ]]; then
  echo "Blood $version is required. Set BLOOD to its executable." >&2
  exit 1
fi

# Auto-detect wasm-ld (Homebrew lld is keg-only on macOS).
if [[ -z "${BLOOD_WASM_LD:-}" ]]; then
  if command -v wasm-ld >/dev/null 2>&1; then
    BLOOD_WASM_LD="$(command -v wasm-ld)"
  elif [[ -x "/opt/homebrew/opt/lld/bin/wasm-ld" ]]; then
    BLOOD_WASM_LD="/opt/homebrew/opt/lld/bin/wasm-ld"
  elif [[ -x "/usr/local/opt/lld/bin/wasm-ld" ]]; then
    BLOOD_WASM_LD="/usr/local/opt/lld/bin/wasm-ld"
  fi
fi
if [[ -z "${BLOOD_WASM_LD:-}" || ! -x "$BLOOD_WASM_LD" ]]; then
  echo "wasm-ld is required for wasm32 builds. Install with 'brew install lld' or set BLOOD_WASM_LD." >&2
  exit 1
fi
export BLOOD_WASM_LD

BUILD_ONLY=0
DEV_MODE=0
PORT="4173"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --build-only) BUILD_ONLY=1; shift ;;
    --dev) DEV_MODE=1; shift ;;
    --port) PORT="${2:?--port requires a port number}"; shift 2 ;;
    *) echo "Unknown option: $1 (supported: --build-only, --dev, --port <N>)" >&2; exit 1 ;;
  esac
done

python3 scripts/web_catalog.py --check
"$BLOOD" pkg fetch >&2

mkdir -p build/web apps/studio_web/dist

# 1. Build Tier 2 Studio Web WASM island bundle (zero-import wasm32-unknown-unknown cdylib).
WASM_OUT="build/web/studio-web.wasm"
if [[ "$DEV_MODE" -eq 1 ]]; then
  "$BLOOD" build studio_web.wasm.bw_call -o "$WASM_OUT" --dev --emit cdylib --target wasm32-unknown-unknown
else
  "$BLOOD" build studio_web.wasm.bw_call -o "$WASM_OUT" --emit cdylib --target wasm32-unknown-unknown --opt z --lto full
fi

# 2. Build and run the SSG site generator -> apps/studio_web/dist/
SSG_BIN="build/web/studio-web-ssg"
"$BLOOD" build studio_web.build.main -o "$SSG_BIN"
"$SSG_BIN" --wasm "$WASM_OUT" --out apps/studio_web/dist

if [[ "$BUILD_ONLY" -eq 1 ]]; then
  exit 0
fi

if [[ "$DEV_MODE" -eq 1 ]]; then
  exec bun packages/web_runtime/js/serve.mjs apps/studio_web/dist "$PORT" --dev
else
  exec bun packages/web_runtime/js/serve.mjs apps/studio_web/dist "$PORT"
fi
