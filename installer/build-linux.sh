#!/usr/bin/env bash
# Build the Linux release tarball: ShM-SubWatch-linux-x86_64.tar.gz
# Contains the single-file PyInstaller binary (no Python needed),
# a .desktop launcher, the app icon and an install script.
# Usage (from the project root):  bash installer/build-linux.sh
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION="$(python3 -c "import re;print(re.search(r'version = \"([^\"]+)\"',open('pyproject.toml').read()).group(1))")"
echo "Building Sh.M-SubWatch v$VERSION for Linux"

# Build in a venv (Ubuntu's system Python is externally managed).
# tkinter must exist on the build machine: sudo apt install python3-tk
python3 -m venv .venv-linux
.venv-linux/bin/python -m pip install --upgrade pip pyinstaller customtkinter Pillow
.venv-linux/bin/python -m PyInstaller --noconfirm installer/subwatch.spec
test -x dist/SubWatch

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
Sh.M-SubWatch v$VERSION — Linux x86_64
Run without installing:  ./shm-subwatch
Install for your user:   bash install.sh
CLI example:             ./shm-subwatch telegram status
Data: ~/.local/share/shm-subwatch/subwatch.db
EOF

tar -C dist -czf "dist/ShM-SubWatch-linux-x86_64.tar.gz" \
  "ShM-SubWatch-linux-x86_64"
echo "Done: dist/ShM-SubWatch-linux-x86_64.tar.gz"
