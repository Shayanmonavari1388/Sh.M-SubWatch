@echo off
chcp 65001 >nul
title Sh.M SubWatch
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (set "PY=py -3") else (set "PY=python")
set "PYTHONPATH=%~dp0src;%PYTHONPATH%"
%PY% -m subwatch summary
echo.
%PY% -m subwatch alerts
echo.
%PY% -m subwatch list
pause
