@echo off
rem AI 学习日报 Agent — 手动双击运行 / Windows 任务计划程序调用
chcp 65001 >nul
cd /d "%~dp0"
if not exist logs mkdir logs
call npm start >> "logs\%date:~0,4%-%date:~5,2%-%date:~8,2%.log" 2>&1
