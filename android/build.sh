#!/usr/bin/env bash
# Canonical source build: Java -> javac -> d8 -> APK. No smali compilation.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [[ -z "${PULSE_STORE_PASS:-}" && -f "$ROOT/private/signing.env" ]]; then
  set -a; source "$ROOT/private/signing.env"; set +a
fi
if [[ -n "${JAVA_HOME:-}" ]]; then export PATH="$JAVA_HOME/bin:$PATH"; fi
command -v javac >/dev/null || { echo 'A JDK is required (tested with JDK 17); set JAVA_HOME.' >&2; exit 1; }
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/data/android/sdk}}"
BT="${ANDROID_BUILD_TOOLS:-$SDK/build-tools/34.0.0}"
AJ="$SDK/platforms/android-34/android.jar"
PULSE_KEYSTORE="${PULSE_KEYSTORE:-$ROOT/android/pulse.keystore}"
: "${PULSE_STORE_PASS:?Signing password must be set locally}"
: "${PULSE_KEY_PASS:?Signing key password must be set locally}"
VERSION="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["version"])' "$ROOT/version.json")"
CODE="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["androidVersionCode"])' "$ROOT/version.json")"
python3 "$ROOT/tools/check-version.py"
BUILD="$ROOT/android/out"
rm -rf "$BUILD"; mkdir -p "$BUILD/gen" "$BUILD/classes" "$BUILD/dex" "$BUILD/assets/www" "$BUILD/assets/splash"
cp -a "$ROOT/web/." "$BUILD/assets/www/"
cp -a "$ROOT/android/splash-video/." "$BUILD/assets/splash/"
"$BT/aapt2" compile --dir "$ROOT/android/res" -o "$BUILD/res.zip"
"$BT/aapt2" link -o "$BUILD/base.apk" -I "$AJ" --manifest "$ROOT/android/AndroidManifest.xml" -A "$BUILD/assets" --java "$BUILD/gen" --min-sdk-version 24 --target-sdk-version 34 --version-code "$CODE" --version-name "$VERSION" "$BUILD/res.zip"
javac -encoding UTF-8 -nowarn --release 11 -cp "$AJ" -d "$BUILD/classes" -sourcepath "$ROOT/android/src:$BUILD/gen" $(find "$ROOT/android/src" "$BUILD/gen" -name '*.java')
"$BT/d8" --lib "$AJ" --min-api 24 --release --output "$BUILD/dex" $(find "$BUILD/classes" -name '*.class')
cp "$BUILD/base.apk" "$BUILD/unsigned.apk"
(cd "$BUILD/dex" && zip -q -j ../unsigned.apk classes.dex)
"$BT/zipalign" -f -p 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"
"$BT/apksigner" sign --ks "$PULSE_KEYSTORE" --ks-pass env:PULSE_STORE_PASS --key-pass env:PULSE_KEY_PASS --out "$BUILD/Serein.apk" "$BUILD/aligned.apk"
"$BT/apksigner" verify "$BUILD/Serein.apk"
printf 'Built from Java: %s\n' "$BUILD/Serein.apk"
