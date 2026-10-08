@echo off
TITLE Agentic-FL Frontend Server
echo =========================================
echo   Agentic-FL Frontend - React + Vite
echo =========================================
echo.

cd /d "%~dp0frontend"

REM Check if node_modules exists
if not exist "node_modules" (
    echo [1/2] Installing npm packages...
    npm install
    echo Packages installed.
)

echo [2/2] Starting Vite dev server...
echo.
echo =========================================
echo  Frontend: http://localhost:5173
echo =========================================
echo.

npm run dev

pause
