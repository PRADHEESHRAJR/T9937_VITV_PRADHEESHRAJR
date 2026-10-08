@echo off
TITLE Agentic-FL Backend Server
echo =========================================
echo   Agentic-FL Backend - FastAPI Server
echo =========================================
echo.

cd /d "%~dp0backend"

REM Check if venv exists
if not exist "venv" (
    echo [1/3] Creating Python virtual environment...
    python -m venv venv
    echo Virtual environment created.
)

echo [2/3] Activating virtual environment...
call venv\Scripts\activate.bat

echo [3/3] Installing requirements...
pip install -r requirements.txt --quiet

echo.
echo =========================================
echo  Starting FastAPI on http://localhost:8000
echo  API Docs: http://localhost:8000/docs
echo =========================================
echo.

python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

pause
