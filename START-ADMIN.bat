@echo off
title Tsige Gebeya — Admin Console (Port 5174)
color 0B

echo.
echo =======================================================
echo   Starting Tsige Gebeya Admin Dashboard on port 5174...
echo =======================================================
echo.

cd /d "%~dp0"
call pnpm dev:admin

pause
