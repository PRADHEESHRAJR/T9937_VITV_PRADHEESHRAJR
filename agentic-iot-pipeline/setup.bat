@echo off
echo ================================================================
echo  RAGuard - Agentic-IoT Framework for Oil & Gas Pipelines
echo  SETUP SCRIPT
echo ================================================================
echo.

echo [1/4] Creating Python virtual environment...
cd backend
python -m venv venv
call venv\Scripts\activate.bat

echo.
echo [2/4] Installing Python dependencies...
pip install --upgrade pip
pip install -r requirements.txt

echo.
echo [3/4] Installing Node.js dependencies (frontend)...
cd ..\frontend
call npm install

echo.
echo [4/4] Setup complete!
echo.
echo ================================================================
echo  To run the application:
echo.
echo  Terminal 1: run_backend.bat
echo  Terminal 2: run_frontend.bat
echo.
echo  Then open: http://localhost:5173
echo ================================================================
pause
