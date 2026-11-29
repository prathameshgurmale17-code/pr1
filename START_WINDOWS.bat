@echo off
setlocal
cd /d "%~dp0"

set "PYTHON_EXE="
if exist ".venv\Scripts\python.exe" (
    set "PYTHON_EXE=.venv\Scripts\python.exe"
) else (
    where python >nul 2>nul
    if not errorlevel 1 (
        echo Creating virtual environment with python...
        python -m venv .venv
        if exist ".venv\Scripts\python.exe" (
            set "PYTHON_EXE=.venv\Scripts\python.exe"
            echo Installing dependencies into virtual environment...
            "%PYTHON_EXE%" -m pip install -r requirements.txt
        )
    )
    if not defined PYTHON_EXE (
        where py >nul 2>nul
        if not errorlevel 1 (
            echo Creating virtual environment with py...
            py -m venv .venv
            if exist ".venv\Scripts\python.exe" (
                set "PYTHON_EXE=.venv\Scripts\python.exe"
                echo Installing dependencies into virtual environment...
                "%PYTHON_EXE%" -m pip install -r requirements.txt
            )
        )
    )
)

if not defined PYTHON_EXE (
    echo Python was not found. Please install Python 3.10+ and enable "Add Python to PATH".
    pause
    exit /b 1
)

echo Starting Secure People Manager at http://127.0.0.1:5000 ...
start http://127.0.0.1:5000
"%PYTHON_EXE%" run.py
pause
