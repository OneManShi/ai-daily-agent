@echo off
rem AI daily digest agent - manual run / Windows Task Scheduler entry
chcp 65001 >nul
cd /d "%~dp0"
if not exist logs mkdir logs
rem Get date via PowerShell to avoid locale-dependent %%date%% parsing
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd"') do set TODAY=%%i
call npm start >> "logs\%TODAY%.log" 2>&1
