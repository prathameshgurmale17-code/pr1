@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  echo Python launcher "py" was not found. Install Python 3.10+ and enable Add Python to PATH.
  pause
  exit /b 1
)
if not exist .venv\Scripts\python.exe (
  echo Creating virtual environment...
  py -m venv .venv
  if errorlevel 1 goto error
)
echo Installing required packages...
.venv\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 goto error
if not exist people.db (
  echo Creating first Super Admin account...
  .venv\Scripts\python.exe run.py --create-admin
  if errorlevel 1 goto error
) else (
  .venv\Scripts\python.exe run.py --create-admin
)
echo Starting server...
.venv\Scripts\python.exe run.py
goto end
:error
echo.
echo Setup failed. Read the error above. Check internet access for package installation.
:end
pause
