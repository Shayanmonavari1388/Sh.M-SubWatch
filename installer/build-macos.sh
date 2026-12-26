#!/usr/bin/env bash
# Build the macOS release zip: ShM-SubWatch-macos.zip containing
# ShM-SubWatch.app (unsigned — see the note below) and a short readme.
# Usage (from the project root, on a Mac):  bash installer/build-macos.sh
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION="$(python3 -c "import re;print(re.search(r'version = \"([^\"]+)\"',open('pyproject.toml').read()).group(1))")"
echo "Building Sh.M-SubWatch v$VERSION for macOS ($(uname -m))"

# Generate the .icns app icon from the bundled PNG.

base64 -D -i installer/icon.b64 -o installer/icon-decoded.png && ICONSET="$(mktemp -d)/subwatch.iconset"
mkdir -p "$ICONSET"
for size in 16 32 64 128 256 512; do
  sips -z "$size" "$size" installer/icon-decoded.png \
    --out "$ICONSET/icon_${size}x${size}.png" >/dev/null
  double=$((size * 2))
  sips -z "$double" "$double" installer/icon-decoded.png \
    --out "$ICONSET/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil -c icns "$ICONSET" -o installer/subwatch.icns

python3 -m venv .venv-macos
.venv-macos/bin/python -m pip install --upgrade pip pyinstaller customtkinter Pillow
.venv-macos/bin/python -m PyInstaller --noconfirm installer/subwatch.spec
test -d "dist/ShM-SubWatch.app"

cat > dist/README-macos.txt <<EOF
Sh.M-SubWatch v$VERSION — macOS
1. Unzip and drag ShM-SubWatch.app to Applications.
2. The app is not code-signed/notarized yet, so the first launch needs:
   right-click the app -> Open -> Open. (Or: System Settings -> Privacy
   & Security -> Open Anyway.)
Data: ~/Library/Application Support/ShM-SubWatch/subwatch.db
EOF

ditto -c -k --keepParent "dist/ShM-SubWatch.app" "dist/ShM-SubWatch-macos.zip"
echo "Done: dist/ShM-SubWatch-macos.zip"
