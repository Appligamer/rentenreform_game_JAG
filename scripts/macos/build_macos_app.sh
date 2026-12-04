#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$ROOT_DIR"

if [ "$(uname -s)" != "Darwin" ]; then
  echo "[FEHLER] Dieser Build benoetigt macOS mit installiertem Xcode." >&2
  exit 1
fi

if ! command -v xcodebuild >/dev/null 2>&1; then
  echo "[FEHLER] xcodebuild nicht gefunden. Bitte Xcode ueber den App Store installieren." >&2
  exit 1
fi

echo "=== Generation Zukunft: Native macOS App Build ==="

if [ -x "node_modules/.bin/vite" ] || command -v npm >/dev/null 2>&1; then
  if [ -d "node_modules" ]; then
    bash "$ROOT_DIR/scripts/build-web-and-sync.sh"
  fi
fi

if [ ! -f "targets/macos/Resources/WebBundle/index.html" ]; then
  echo "[FEHLER] targets/macos/Resources/WebBundle/index.html fehlt." >&2
  exit 1
fi

DERIVED_DIR="$ROOT_DIR/build/macos-derived"
DIST_DIR="$ROOT_DIR/dist/macos"
OUT_APP="$DIST_DIR/GenerationZukunft.app"

SIGN_IDENTITY="${APPLE_CODESIGN_IDENTITY:--}"
SIGN_ARGS=(
  "CODE_SIGN_IDENTITY=$SIGN_IDENTITY"
  "CODE_SIGNING_REQUIRED=NO"
  "CODE_SIGNING_ALLOWED=NO"
)

if [ "$SIGN_IDENTITY" != "-" ]; then
  SIGN_ARGS=(
    "CODE_SIGN_IDENTITY=$SIGN_IDENTITY"
    "CODE_SIGN_STYLE=Manual"
  )
fi

echo "[1/2] Kompiliere GenerationZukunft_macOS.xcodeproj (Universal Binary arm64 + x86_64)..."
xcodebuild \
  -project "$ROOT_DIR/GenerationZukunft_macOS.xcodeproj" \
  -scheme "GenerationZukunft_macOS" \
  -configuration Release \
  -derivedDataPath "$DERIVED_DIR" \
  ARCHS="arm64 x86_64" \
  ONLY_ACTIVE_ARCH=NO \
  "${SIGN_ARGS[@]}" \
  clean build

BUILT_APP="$DERIVED_DIR/Build/Products/Release/GenerationZukunft.app"
if [ ! -d "$BUILT_APP" ]; then
  echo "[FEHLER] Gebaute macOS App nicht gefunden unter: $BUILT_APP" >&2
  exit 1
fi

echo "[2/2] Exportiere signierbare .app nach dist/macos/GenerationZukunft.app..."
rm -rf "$OUT_APP"
mkdir -p "$DIST_DIR"
ditto "$BUILT_APP" "$OUT_APP"

if [ "$SIGN_IDENTITY" = "-" ] && command -v codesign >/dev/null 2>&1; then
  codesign --force --deep --sign - --entitlements "$ROOT_DIR/targets/macos/Entitlements/Release.entitlements" "$OUT_APP" || true
fi

echo ""
echo "[OK] Native macOS App erstellt: $OUT_APP"
echo "Starten mit: open \"$OUT_APP\""
