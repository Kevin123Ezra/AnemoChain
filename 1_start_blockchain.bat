@echo off
title Hyperledger Blockchain Node (Port 8001)
echo ========================================================
echo        MEMULAI JARINGAN HYPERLEDGER FABRIC NODE
echo ========================================================
cd Blockchain

:: Activate virtual environment if it exists
if exist "venv\Scripts\activate.bat" (
    call venv\Scripts\activate.bat
) else if exist ".venv\Scripts\activate.bat" (
    call .venv\Scripts\activate.bat
)

:: Run uvicorn via Python module
python -m uvicorn hyperledger_node:app --host 0.0.0.0 --port 8001
pause
