@echo off
title Restarting Tsige Gebeya Backend
color 0A
echo.
echo  ======================================================
echo    Restarting Tsige Gebeya Backend API with Latest Code
echo  ======================================================
echo.

:: 1. Stop any existing server running on port 4000
echo  [1/2] Stopping old backend process on port 4000...
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":4000 "') do (
    taskkill /PID %%a /F >nul 2>&1
)

timeout /t 2 /nobreak >nul

:: 2. Launch backend API in watch mode
echo  [2/2] Starting backend API with payment receipt upload routes...
start "Tsige Gebeya Backend" cmd /k "cd /d %~dp0 && pnpm dev:api"

echo.
echo  ======================================================
echo    Backend restarted! You can now upload screenshots.
echo  ======================================================
timeout /t 3 /nobreak >nul
