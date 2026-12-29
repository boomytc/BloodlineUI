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
export BLOOD_CACHE_DIR="$state/cache" BLOOD_DB="$state/store"
export BLOOD_JOBS="${BLOOD_JOBS:-3}" BLOOD_THREADS="${BLOOD_THREADS:-3}"
if [[ ! -x "$BLOOD" ]] || ! actual="$("$BLOOD" --version)" || [[ "$actual " != "blood $version "* ]]; then
  echo "Blood $version is required. Set BLOOD to its executable." >&2
  exit 1
fi
python3 scripts/catalog.py --check
"$BLOOD" pkg fetch >&2
mkdir -p build
"$BLOOD" build studio.main -o build/bloodlineui-studio
if [[ "${1:-}" == "--build-only" ]]; then exit 0; fi
exec build/bloodlineui-studio "$@"
