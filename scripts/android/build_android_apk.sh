#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
ANDROID_DIR="$ROOT_DIR/targets/android"
OUT_DIR="$ROOT_DIR/dist/android"
BUILD_MODE="release"

if [ "${1:-}" = "--debug" ]; then
  BUILD_MODE="debug"
fi

cd "$ROOT_DIR"

APP_VER="$(node -p "require('./package.json').version" 2>/dev/null || echo "1.1.0")"
echo "=== Generation Zukunft v${APP_VER}: Android APK Build (${BUILD_MODE}) ==="

if ! command -v java >/dev/null 2>&1; then
  echo "[FEHLER] Java 17 wurde nicht gefunden. Bitte JDK 17 installieren (z. B. openjdk-17-jdk)." >&2
  exit 1
fi

if [ -z "${ANDROID_HOME:-}" ] && [ -n "${ANDROID_SDK_ROOT:-}" ]; then
  export ANDROID_HOME="$ANDROID_SDK_ROOT"
fi
if [ -z "${ANDROID_HOME:-}" ]; then
  for cand in "$HOME/Android/Sdk" "$HOME/Library/Android/sdk" "/usr/lib/android-sdk" "/opt/android-sdk"; do
    if [ -d "$cand" ]; then
      export ANDROID_HOME="$cand"
      break
    fi
  done
fi
if [ -z "${ANDROID_HOME:-}" ] || [ ! -d "$ANDROID_HOME" ]; then
  echo "[FEHLER] ANDROID_HOME wurde nicht gefunden. Bitte Android SDK (API 35, Build-Tools) installieren." >&2
  exit 1
fi
export ANDROID_SDK_ROOT="$ANDROID_HOME"

if [ ! -f "$ANDROID_DIR/app/src/main/assets/web/index.html" ]; then
  echo "[1/3] WebBundle fehlt in targets/android -> synchronisiere..."
  bash "$ROOT_DIR/scripts/build-web-and-sync.sh"
else
  echo "[1/3] WebBundle vorhanden in targets/android/app/src/main/assets/web."
fi

GRADLE_CMD=""
if [ -x "$ANDROID_DIR/gradlew" ]; then
  GRADLE_CMD="$ANDROID_DIR/gradlew"
elif command -v gradle >/dev/null 2>&1; then
  GRADLE_CMD="gradle"
else
  echo "[FEHLER] Weder gradlew noch gradle wurde gefunden. Bitte Gradle 8.9+ installieren." >&2
  exit 1
fi

echo "[2/3] Kompiliere Android APK mit Gradle (${GRADLE_CMD})..."
cd "$ANDROID_DIR"
if [ "$BUILD_MODE" = "debug" ]; then
  "$GRADLE_CMD" --no-daemon :app:assembleDebug
  SRC_APK="$ANDROID_DIR/app/build/outputs/apk/debug/app-debug.apk"
else
  "$GRADLE_CMD" --no-daemon :app:assembleRelease
  SRC_APK="$ANDROID_DIR/app/build/outputs/apk/release/app-release.apk"
fi

if [ ! -f "$SRC_APK" ]; then
  echo "[FEHLER] Erwartete APK wurde nicht erzeugt: $SRC_APK" >&2
  exit 1
fi

echo "[3/3] Kopiere APK & erstelle SHA256SUMS.txt..."
rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"
DEST_APK="$OUT_DIR/GenerationZukunft_Android.apk"
cp "$SRC_APK" "$DEST_APK"

if command -v sha256sum >/dev/null 2>&1; then
  (cd "$OUT_DIR" && sha256sum GenerationZukunft_Android.apk > SHA256SUMS.txt)
elif command -v shasum >/dev/null 2>&1; then
  (cd "$OUT_DIR" && shasum -a 256 GenerationZukunft_Android.apk > SHA256SUMS.txt)
fi

echo "[OK] Fertig: $DEST_APK"
ls -lh "$DEST_APK"
if [ -f "$OUT_DIR/SHA256SUMS.txt" ]; then
  cat "$OUT_DIR/SHA256SUMS.txt"
fi
