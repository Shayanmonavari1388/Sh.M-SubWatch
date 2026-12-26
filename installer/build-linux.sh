#!/usr/bin/env bash
# Build universal Linux x86_64 releases for Sh.M-SubWatch:
#   1. ShM-SubWatch-x86_64.AppImage        (preferred: one file, all distros)
#   2. ShM-SubWatch-linux-x86_64.tar.gz    (fallback: binary + .desktop + icon)
# No Python needed on the target machine; both contain the same
# single-file PyInstaller binary.
#
# Universality notes:
#   - Build on the OLDEST supported base (CI: ubuntu-22.04, glibc 2.35) so
#     the binary also runs on newer distros. Building on a newer distro
#     breaks older ones (Debian 12, Ubuntu 22.04, Mint 21, ...).
#   - x86_64 only. ARM64 (Raspberry Pi, Asahi, ARM laptops) needs a
#     separate build on an ARM runner; it cannot run this binary.
#   - AppImage needs FUSE on most distros; without FUSE run it with
#     ./ShM-SubWatch-x86_64.AppImage --appimage-extract-and-run
#     or use the tar.gz instead.
# Usage (from the project root):  bash installer/build-linux.sh
#   REUSE_BINARY=1  skip PyInstaller if dist/SubWatch already exists
set -euo pipefail
cd "$(dirname "$0")/.."

ARCH="$(uname -m)"
if [ "$ARCH" != "x86_64" ]; then
  echo "This script builds x86_64; you are on $ARCH." >&2
  echo "ARM64 needs its own build on an ARM machine/runner." >&2
  exit 1
fi

VERSION="$(python3 -c "import re;print(re.search(r'version = \"([^\"]+)\"',open('pyproject.toml').read()).group(1))")"
echo "Building Sh.M-SubWatch v$VERSION for Linux x86_64 (AppImage + tar.gz)"

# --- 1. Single-file binary -------------------------------------------------
# Build in a venv (Ubuntu's system Python is externally managed).
# tkinter must exist on the build machine: sudo apt install python3-tk
if [ "${REUSE_BINARY:-0}" = "1" ] && [ -x dist/SubWatch ]; then
  echo "Reusing existing dist/SubWatch"
else
  python3 -m venv .venv-linux
  .venv-linux/bin/python -m pip install --upgrade pip pyinstaller customtkinter Pillow
  .venv-linux/bin/python -m PyInstaller --noconfirm installer/subwatch.spec
fi
test -x dist/SubWatch

# --- 2. tar.gz fallback ----------------------------------------------------
STAGE="dist/ShM-SubWatch-linux-x86_64"
rm -rf "$STAGE"
mkdir -p "$STAGE"
cp dist/SubWatch "$STAGE/shm-subwatch"
chmod +x "$STAGE/shm-subwatch"
cp installer/shm-subwatch.desktop "$STAGE/"
base64 -d installer/icon.b64 > "$STAGE/shm-subwatch.png"
cp README.md LICENSE "$STAGE/" 2>/dev/null || true

cat > "$STAGE/install.sh" <<'EOF'
#!/usr/bin/env bash
# Per-user install (no root): binary, icon and launcher under ~/.local
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p "$HOME/.local/bin" "$HOME/.local/share/applications" \
         "$HOME/.local/share/icons/hicolor/256x256/apps"
install -m 755 shm-subwatch "$HOME/.local/bin/shm-subwatch"
install -m 644 shm-subwatch.png \
  "$HOME/.local/share/icons/hicolor/256x256/apps/shm-subwatch.png"
sed "s|^Exec=.*|Exec=$HOME/.local/bin/shm-subwatch|" shm-subwatch.desktop \
  > "$HOME/.local/share/applications/shm-subwatch.desktop"
echo "Installed. Launch Sh.M-SubWatch from your app menu, or run: shm-subwatch"
EOF
chmod +x "$STAGE/install.sh"

cat > "$STAGE/README-linux.txt" <<EOF
Sh.M-SubWatch v$VERSION — Linux x86_64 (all distros)
Preferred download: ShM-SubWatch-x86_64.AppImage — one file, just run it:
  chmod +x ShM-SubWatch-x86_64.AppImage && ./ShM-SubWatch-x86_64.AppImage
  (No FUSE? add --appimage-extract-and-run, or use this tar.gz.)
This tar.gz: run without installing:  ./shm-subwatch
Install for your user:   bash install.sh
CLI example:             ./shm-subwatch telegram status
Data: ~/.local/share/shm-subwatch/subwatch.db
Requires: x86_64 CPU, glibc 2.35+ (Ubuntu 22.04 / Debian 12 or newer,
or any rolling distro). ARM64 machines need a separate ARM build.
EOF

tar -C dist -czf "dist/ShM-SubWatch-linux-x86_64.tar.gz" \
  "ShM-SubWatch-linux-x86_64"
echo "Done: dist/ShM-SubWatch-linux-x86_64.tar.gz"

# --- 3. AppImage (preferred, universal) ------------------------------------
APPDIR="dist/ShM-SubWatch.AppDir"
rm -rf "$APPDIR"
mkdir -p "$APPDIR/usr/bin" \
         "$APPDIR/usr/share/applications" \
         "$APPDIR/usr/share/icons/hicolor/256x256/apps"
cp dist/SubWatch "$APPDIR/usr/bin/shm-subwatch"
chmod +x "$APPDIR/usr/bin/shm-subwatch"
cp installer/shm-subwatch.desktop "$APPDIR/usr/share/applications/"
cp installer/shm-subwatch.desktop "$APPDIR/shm-subwatch.desktop"
base64 -d installer/icon.b64 \
   > "$APPDIR/usr/share/icons/hicolor/256x256/apps/shm-subwatch.png"
base64 -d installer/icon.b64 > "$APPDIR/shm-subwatch.png"
ln -sf shm-subwatch.png "$APPDIR/.DirIcon"
cat > "$APPDIR/AppRun" <<'EOF'
#!/bin/sh
HERE="$(dirname "$(readlink -f "$0")")"
exec "$HERE/usr/bin/shm-subwatch" "$@"
EOF
chmod +x "$APPDIR/AppRun"
chmod -R a+rX "$APPDIR"  # AppImages run as other users: world-readable

# appimagetool: use PATH if present, else download the official build.
APPIMAGETOOL="$(command -v appimagetool || true)"
if [ -z "$APPIMAGETOOL" ]; then
  mkdir -p .cache
  APPIMAGETOOL=".cache/appimagetool-x86_64.AppImage"
  if [ ! -x "$APPIMAGETOOL" ]; then
    echo "Downloading appimagetool..."
    curl -fL --retry 3 -o "$APPIMAGETOOL" \
      "https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-x86_64.AppImage"
    chmod +x "$APPIMAGETOOL"
  fi
fi

# --appimage-extract-and-run: CI runners have no FUSE.
ARCH=x86_64 "$APPIMAGETOOL" --appimage-extract-and-run \
  "$APPDIR" "dist/ShM-SubWatch-x86_64.AppImage"
chmod +x "dist/ShM-SubWatch-x86_64.AppImage"
echo "Done: dist/ShM-SubWatch-x86_64.AppImage"
ls -lh dist/ShM-SubWatch-x86_64.AppImage dist/ShM-SubWatch-linux-x86_64.tar.gz
