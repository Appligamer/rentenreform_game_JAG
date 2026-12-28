#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$ROOT_DIR"

echo "[1/3] Baue Web-App (web/dist)..."
npm run build

if [ ! -f "web/dist/index.html" ]; then
  echo "[FEHLER] web/dist/index.html wurde nicht erzeugt." >&2
  exit 1
fi

MAC_BUNDLE="targets/macos/Resources/WebBundle"
IOS_BUNDLE="targets/ios/Resources/WebBundle"
ANDROID_BUNDLE="targets/android/app/src/main/assets/web"

echo "[2/3] Synchronisiere WebBundle nach macOS, iOS & Android..."
rm -rf "$MAC_BUNDLE" "$IOS_BUNDLE" "$ANDROID_BUNDLE"
mkdir -p "$MAC_BUNDLE" "$IOS_BUNDLE" "$ANDROID_BUNDLE"
cp -R web/dist/. "$MAC_BUNDLE/"
cp -R web/dist/. "$IOS_BUNDLE/"
cp -R web/dist/. "$ANDROID_BUNDLE/"

echo "[3/3] Pruefe bitgleiche Paritaet (diff -qr)..."
diff -qr web/dist "$MAC_BUNDLE"
diff -qr web/dist "$IOS_BUNDLE"
diff -qr web/dist "$ANDROID_BUNDLE"

echo "[OK] web/dist, macOS, iOS und Android WebBundle sind synchron."
