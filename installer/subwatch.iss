; Sh.M SubWatch — Inno Setup script (professional Windows installer)
; ------------------------------------------------------------------
; Build steps (on Windows):
;   1) Build the app exe with PyInstaller:
;        py -3 -m pip install pyinstaller
;        py -3 -m PyInstaller installer\subwatch.spec
;      -> produces dist\SubWatch.exe
;   2) Install Inno Setup 6 from https://jrsoftware.org/isinfo.php
;   3) Open this file in Inno Setup Compiler and press Compile (F9),
;      or run:  "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" installer\subwatch.iss
;      -> produces dist\ShM-SubWatch-Setup.exe
;
; The installer is per-user by default (no admin rights needed) and
; installs into %LOCALAPPDATA%\Programs\ShM-SubWatch. Users can switch
; to an all-users install (Program Files) from the setup wizard.

#define MyAppName "Sh.M SubWatch"
#define MyAppVersion "0.1.0"
#define MyAppPublisher "Shayan Monavari (Sh.M Labs)"
#define MyAppURL "https://github.com/Shayanmonavari1388/Sh.M-SubWatch"
#define MyAppExeName "SubWatch.exe"

[Setup]
AppId={{8F3A2C41-6B7D-4E2A-9C15-5D4E8A1B2C30}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
AppUpdatesURL={#MyAppURL}
AppCopyright=Copyright (C) 2026 Shayan Monavari (Sh.M Labs)
DefaultDirName={autopf}\ShM-SubWatch
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
OutputDir=..\dist
OutputBaseFilename=ShM-SubWatch-Setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
UninstallDisplayName={#MyAppName}
; Uncomment when you add an icon file at installer\subwatch.ico:
; SetupIconFile=subwatch.ico
; UninstallDisplayIcon={app}\{#MyAppExeName}

[Languages]
; English is built in. Persian: download Farsi.isl from
; https://jrsoftware.org/files/istrans/ and put it next to this script,
; then uncomment the next line.
Name: "english"; MessagesFile: "compiler:Default.isl"
; Name: "farsi"; MessagesFile: "Farsi.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "..\dist\{#MyAppExeName}"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\README.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\docs\index.html"; DestDir: "{app}\docs"; Flags: ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Parameters: "summary"
Name: "{group}\{#MyAppName} - Alerts"; Filename: "{app}\{#MyAppExeName}"; Parameters: "alerts"
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Parameters: "summary"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Parameters: "alerts"; Description: "Show upcoming renewals"; Flags: postinstall skipifsilent nowait

[UninstallDelete]
; Keep the user's database (%APPDATA%\ShM-SubWatch) untouched on uninstall.
Type: filesandordirs; Name: "{app}\docs"
