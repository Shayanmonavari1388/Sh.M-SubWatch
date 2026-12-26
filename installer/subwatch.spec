# PyInstaller spec for Sh.M SubWatch (build on Windows for a Windows .exe).
# Usage (Windows, from the project root):
#   py -3 -m pip install pyinstaller customtkinter Pillow
#   py -3 -m PyInstaller installer\subwatch.spec
# Result: dist\SubWatch.exe  (single file, no Python needed on target PCs)
# Then compile installer\subwatch.iss with Inno Setup Compiler to get
# dist\ShM-SubWatch-Setup.exe
import base64, os, subprocess, sys
try:
    import customtkinter  # noqa: F401
except ImportError:  # CI installs only PyInstaller: fetch GUI deps here
    subprocess.check_call([sys.executable, "-m", "pip", "install", "customtkinter", "Pillow"])
from PyInstaller.utils.hooks import collect_all

ROOT = os.path.abspath(os.path.join(SPECPATH, ".."))

# Multi-size .ico (16-256px) decoded from installer/icon-ico.b64 so the
# exe, title bar, taskbar, installer and shortcuts all show the real
# Sh.M-SubWatch icon at every size Windows asks for.
ICON = None
_ico_b64 = os.path.join(ROOT, "installer", "icon-ico.b64")
if sys.platform == "darwin":
    # macOS needs an .icns (installer/build-macos.sh generates it).
    _icns = os.path.join(ROOT, "installer", "subwatch.icns")
    ICON = _icns if os.path.exists(_icns) else None
elif os.path.exists(_ico_b64):
    ICON = os.path.join(ROOT, "installer", "subwatch.ico")
    with open(ICON, "wb") as _f:
        _f.write(base64.b64decode(open(_ico_b64, "rb").read()))

# Wizard branding images for Inno Setup (decoded from embedded BMPs so
# the installer shows the Sh.M-SubWatch icon on navy, no binary in repo).
for _name in ("wizard-large", "wizard-small"):
    _src = os.path.join(ROOT, "installer", _name + ".b64")
    if os.path.exists(_src):
        with open(os.path.join(ROOT, "installer", _name + ".bmp"), "wb") as _f:
            _f.write(base64.b64decode(open(_src, "rb").read()))

# CustomTkinter ships theme JSON + fonts as package data: collect it all,
# plus the bundled app icon used in the header / title bar.
_ctk_datas, _ctk_binaries, _ctk_hidden = collect_all("customtkinter")
_datas = _ctk_datas + [
    (os.path.join(ROOT, "src", "subwatch", "icon.b64"), "subwatch"),
    (os.path.join(ROOT, "src", "subwatch", "icon-ico.b64"), "subwatch"),
]

a = Analysis(
    [os.path.join(ROOT, "installer", "entry.py")],
    pathex=[os.path.join(ROOT, "src")],
    binaries=_ctk_binaries,
    datas=_datas,
    hiddenimports=_ctk_hidden,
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

if sys.platform == "darwin":
    app = BUNDLE(
        exe,
        name="ShM-SubWatch.app",
        icon=ICON,
        bundle_identifier="ir.shayanmonavari.shm-subwatch",
    )
