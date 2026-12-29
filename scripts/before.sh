#!/bin/bash
# Run the original Studio with the same options and working directory as ./start.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
unset BLOOD_TOOLCHAIN BLOOD_STD_STORE BLOOD_OBJ_CACHE BLOOD_PKG_CACHE
base=464f64ec2daec1b6e10dfa0d2ce4b4710fa7aa5c
snapshot="$(mktemp -d "${TMPDIR:-/tmp}/bloodlineui-before.XXXXXX")"
trap 'rm -rf "$snapshot"' EXIT
mkdir "$snapshot/source"
git archive "$base" -- gallery packages docs scripts package.lock workspace.blood start.sh | tar -x -C "$snapshot/source"
# The live workspace's store is bound to its source root.
# The archived launcher requires 0.0.24 even when BLOOD points to the current compiler.
if [[ -n "${BLOOD_BEFORE:-}" ]]; then
  BLOOD="$BLOOD_BEFORE"
elif [[ -n "${BLOOD:-}" && "$("$BLOOD" --version)" != "blood 0.0.24 "* ]]; then
  unset BLOOD
fi
BLOOD="${BLOOD:-$HOME/.local/share/blood-toolchains/0.0.24/blood}"
if [[ ! -x "$BLOOD" ]] || ! actual="$("$BLOOD" --version)" || [[ "$actual " != "blood 0.0.24 "* ]]; then
  echo "Blood 0.0.24 is required. Set BLOOD_BEFORE to its executable." >&2
  exit 1
fi
(
  cd "$snapshot/source"
  export BLOOD BLOOD_DB="$snapshot/store" BLOOD_CACHE_DIR="$snapshot/cache"
  export BLOOD_PKG_CACHE="${XDG_CACHE_HOME:-$HOME/.cache}/bloodlineui-native-0.0.24/packages"
  "$BLOOD" pkg fetch >&2
  ./start.sh --build-only
)
"$snapshot/source/build/bloodlineui-studio" "$@"
