@echo off
title AnemoChain Web App
echo ========================================================
echo              OPENING ANEMOCHAIN WEB APP
echo ========================================================
echo.
echo The web app is served by the backend (2_start_backend.bat).
echo   This PC          : http://localhost:8000/app
echo   Phone / tablet   : http://YOUR-PC-IPv4:8000/app  (run ipconfig to find it)
echo.
start "" http://localhost:8000/app
