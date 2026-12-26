# PyInstaller spec for Sh.M SubWatch (build on Windows for a Windows .exe).
# Usage (Windows, from the project root):
#   py -3 -m pip install pyinstaller
#   py -3 -m PyInstaller installer\subwatch.spec
# Result: dist\SubWatch.exe  (single file, no Python needed on target PCs)
# Then compile installer\subwatch.iss with Inno Setup Compiler to get
# dist\ShM-SubWatch-Setup.exe
import base64, os, struct

ROOT = os.path.abspath(os.path.join(SPECPATH, ".."))

# Build subwatch.ico from the embedded PNG (installer/icon.b64) so the
# exe, installer and shortcuts carry the real Sh.M-SubWatch icon.
ICON = None
_b64 = os.path.join(ROOT, "installer", "icon.b64")
if os.path.exists(_b64):
    _png = base64.b64decode(open(_b64, "rb").read())
    ICON = os.path.join(ROOT, "installer", "subwatch.ico")
    with open(ICON, "wb") as _f:
        _f.write(struct.pack("<HHH", 0, 1, 1))
        _f.write(struct.pack("<BBBBHHII", 0, 0, 0, 0, 1, 32, len(_png), 22))
        _f.write(_png)

# Wizard branding images for Inno Setup (decoded from embedded BMPs so
# the installer shows the Sh.M-SubWatch icon on navy, no binary in repo).
for _name in ("wizard-large", "wizard-small"):
    _src = os.path.join(ROOT, "installer", _name + ".b64")
    if os.path.exists(_src):
        with open(os.path.join(ROOT, "installer", _name + ".bmp"), "wb") as _f:
            _f.write(base64.b64decode(open(_src, "rb").read()))


a = Analysis(
    [os.path.join(ROOT, "installer", "entry.py")],
    pathex=[os.path.join(ROOT, "src")],
    binaries=[],
    datas=[],
    hiddenimports=[],
    hookspath=[],
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name="SubWatch",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,  # GUI app: no console window
    icon=ICON,
)
