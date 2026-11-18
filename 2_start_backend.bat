@echo off
title Backend Server AI (Port 8000)
echo ========================================================
echo             MEMULAI BACKEND SERVER PRISMA
echo ========================================================
echo.
echo Patient Web App : http://localhost:8000/app
echo On a phone (same Wi-Fi): http://YOUR-PC-IPv4:8000/app
echo.
cd /d "%~dp0Backend"
python -m uvicorn main:app --host 0.0.0.0 --port 8000
pause