# PyInstaller spec for Sh.M SubWatch (build on Windows for a Windows .exe).
# Usage (Windows, from the project root):
#   py -3 -m pip install pyinstaller
#   py -3 -m PyInstaller installer\subwatch.spec
# Result: dist\SubWatch.exe  (single file, no Python needed on target PCs)
# Then compile installer\subwatch.iss with Inno Setup Compiler to get
# dist\ShM-SubWatch-Setup.exe
import os

ROOT = os.path.abspath(os.path.join(SPECPATH, ".."))

a = Analysis(
    [os.path.join(ROOT, "src", "subwatch", "__main__.py")],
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
    console=True,  # CLI app: keep the console window
)
