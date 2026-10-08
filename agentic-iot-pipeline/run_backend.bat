@echo off
echo ================================================================
echo  RAGuard Backend - FastAPI + RAGuard Engine
echo  Starting on http://localhost:8000
echo ================================================================
cd /d "%~dp0backend"
call venv\Scripts\activate.bat
python main.py
pause
