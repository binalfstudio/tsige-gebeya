@echo off
title Tsige Gebeya — Stop Servers
color 0C
echo.
echo  Stopping Tsige Gebeya servers...

for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":4000 "') do (
    taskkill /PID %%a /F >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":5173 "') do (
    taskkill /PID %%a /F >nul 2>&1
)

echo  Done. All servers stopped.
timeout /t 2 /nobreak >nul
