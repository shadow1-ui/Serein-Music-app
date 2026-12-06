#!/usr/bin/env bash
# Supply the extracted previous Windows runtime; no keys, tokens or source uploads.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
: "${PULSE_RUNTIME_DIR:?Path to extracted PULSE.exe and Electron runtime}"
: "${NSIS_HOME:?Path to extracted nsis-3.0.4.1}"
BUILD="${PULSE_BUILD_DIR:-$ROOT/.build/windows}"
SEVEN_ZIP="$(command -v 7z || command -v 7za)"
mkdir -p "$BUILD" "$PULSE_RUNTIME_DIR/resources/app"
if [[ -f "$PULSE_RUNTIME_DIR/PULSE.exe" ]]; then
  node "$ROOT/tools/brand/rebrand-runtime.cjs"
fi
test -f "$PULSE_RUNTIME_DIR/Serein.exe"
rm -rf "$PULSE_RUNTIME_DIR/resources/app"
mkdir -p "$PULSE_RUNTIME_DIR/resources/app"
cp -r "$ROOT/windows/app/." "$PULSE_RUNTIME_DIR/resources/app/"
mkdir -p "$PULSE_RUNTIME_DIR/resources/app/web"
cp -r "$ROOT/web/." "$PULSE_RUNTIME_DIR/resources/app/web/"
rm -f "$BUILD/app.7z"
(cd "$PULSE_RUNTIME_DIR" && "$SEVEN_ZIP" a -t7z -mmt=2 "-mx=${PULSE_COMPRESSION_LEVEL:-5}" "$BUILD/app.7z" . >/dev/null)
NSISDIR="$NSIS_HOME" "$NSIS_HOME/linux/makensis" -V2 -DPROJECT="$ROOT" -DBUILD="$BUILD" "$ROOT/windows/pulse.nsi"
