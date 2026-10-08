@echo off
echo ================================================================
echo  RAGuard Frontend - React + TypeScript + Vite
echo  Starting on http://localhost:5173
echo ================================================================
cd /d "%~dp0frontend"
call npm run dev
pause
