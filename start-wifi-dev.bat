@echo off
title Tsige Gebeya — Wi-Fi Dev Launcher
color 0B

echo.
echo  =====================================================
echo    Tsige Gebeya Wi-Fi Development Launcher
echo  =====================================================
echo.

:: ── Auto-detect current PC IP ────────────────────────────────
echo [1/3] Detecting your PC IP address on Wi-Fi...

:: Get the current IPv4 address of the active Wi-Fi adapter
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do (
  set RAW_IP=%%a
  goto :found_ip
)
:found_ip
:: Trim leading space
set PC_IP=%RAW_IP: =%

if "%PC_IP%"=="" (
  echo.
  echo  ERROR: Could not detect Wi-Fi IP.
  echo  Make sure you are connected to Wi-Fi.
  echo.
  pause
  exit /b 1
)

echo  Your PC IP: %PC_IP%
echo  API URL will be: http://%PC_IP%:4000/api/v1
echo  (If wrong, your real IP today is 192.168.137.46)

:: ── Write .env with current IP ────────────────────────────────
echo.
echo [2/3] Updating .env with current IP...
echo EXPO_PUBLIC_API_URL=http://%PC_IP%:4000/api/v1 > "C:\Users\sura\Desktop\market_place\apps\mobile\.env"
echo  .env updated automatically.

:: ── Start backend ─────────────────────────────────────────────
echo.
echo [3/3] Checking database and starting backend + Expo...
netstat -ano 2>nul | findstr ":5433 " >nul
if %errorlevel% neq 0 (
  echo  PostgreSQL is stopped. Attempting to start service...
  net start postgresql-x64-16 >nul 2>&1
  timeout /t 2 /nobreak >nul
  netstat -ano 2>nul | findstr ":5433 " >nul
  if %errorlevel% neq 0 (
    echo  PostgreSQL is not running. Launching database starter...
    call "%~dp0START-DATABASE.bat"
    timeout /t 3 /nobreak >nul
    netstat -ano 2>nul | findstr ":5433 " >nul
    if %errorlevel% neq 0 (
      echo  -------------------------------------------------------
      echo   WARNING: PostgreSQL on port 5433 is still NOT running!
      echo   Please start the PostgreSQL service:
      echo     1. Press Win + R, type services.msc, press Enter
      echo     2. Right-click "postgresql-x64-16" and click "Start"
      echo  -------------------------------------------------------
      echo.
    ) else (
      echo  PostgreSQL started OK!
    )
  ) else (
    echo  PostgreSQL started OK.
  )
) else (
  echo  PostgreSQL is running OK.
)

start "Tsige Gebeya Backend" cmd /k "cd /d C:\Users\sura\Desktop\market_place && pnpm dev:api"
timeout /t 3 /nobreak >nul

echo.
echo  =====================================================
echo   Expo is starting. When QR appears:
echo     - Open Expo Go on your phone
echo     - Scan the QR code
echo     - Make sure phone is on the SAME Wi-Fi as PC!
echo  =====================================================
echo.

cd /d C:\Users\sura\Desktop\market_place\apps\mobile
npx expo start --clear

pause
