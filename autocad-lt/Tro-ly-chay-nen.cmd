@echo off
chcp 65001 >nul
title ClaudeLT
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0ClaudeLT.ps1" -Watch
pause
