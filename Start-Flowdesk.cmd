@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 24 LTS from https://nodejs.org/
 pause
 exit /b 1
)
if not exist .env (
 copy .env.example .env >nul
 echo Fill in the Supabase URL and keys using docs\setup.md. Save .env and reopen this launcher.
 start notepad.exe .env
 pause
 exit /b 1
)
if not exist node_modules (
 call npm.cmd ci
 if errorlevel 1 exit /b 1
)
call npm.cmd start
pause
