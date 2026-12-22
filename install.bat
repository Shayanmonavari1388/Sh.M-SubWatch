@echo off
chcp 65001 >nul
title Sh.M SubWatch - Setup
cd /d "%~dp0"
echo ============================================
echo   Sh.M SubWatch - Simple Setup (Windows)
echo ============================================
echo.

where py >nul 2>nul
if %errorlevel%==0 (
  set "PY=py -3"
) else (
  where python >nul 2>nul
  if %errorlevel%==0 (
    set "PY=python"
  ) else (
    echo Python was not found. Please install Python 3.12+ from:
    echo   https://www.python.org/downloads/
    echo Tick "Add python.exe to PATH" during installation, then run this file again.
    start https://www.python.org/downloads/
    pause
    exit /b 1
  )
)

echo Installing SubWatch...
%PY% -m pip install --user .
if %errorlevel% neq 0 (
  echo.
  echo Install failed. Trying without installation ^(direct run^)...
  set "PYTHONPATH=%~dp0src"
  %PY% -m subwatch --help
  pause
  exit /b 1
)

echo.
echo Done! SubWatch is installed.
echo.
echo Your subscriptions summary:
%PY% -m subwatch summary
echo.
echo Upcoming renewals:
%PY% -m subwatch alerts
echo.
echo Examples:
echo   subwatch add "Netflix" 20 --currency USD --period monthly --renewal 2027-01-15
echo   subwatch list
echo   subwatch summary
echo   subwatch alerts
echo.
echo Tip: double-click run.bat any time to see summary + alerts.
pause
