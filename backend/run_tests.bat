@echo off
echo ===================================================
echo AirWise AI - Automated Test Runner
echo ===================================================
if exist "%~dp0venv\Scripts\python.exe" (
    "%~dp0venv\Scripts\python.exe" run_all_tests.py %*
) else (
    python run_all_tests.py %*
)
