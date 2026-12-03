@echo off
title Tsige Gebeya — USB Dev Launcher
color 0A

echo.
echo  =====================================================
echo    Tsige Gebeya USB Development Launcher
echo  =====================================================
echo.

:: ── Check ADB ─────────────────────────────────────────────────
echo [1/5] Checking ADB...
set "PATH=C:\platform-tools;%PATH%"
adb version >nul 2>&1
if %errorlevel% neq 0 (
  if exist "C:\platform-tools\adb.exe" (
    set "ADB_CMD=C:\platform-tools\adb.exe"
  ) else (
    echo  ADB not found. Installing via winget...
    winget install Google.PlatformTools --accept-package-agreements --accept-source-agreements
    echo.
    echo  DONE. Please CLOSE this window and run it again.
    pause
    exit /b 0
  )
) else (
  set "ADB_CMD=adb"
)
echo  ADB found OK.

:: ── Check device ──────────────────────────────────────────────
echo.
echo [2/5] Looking for connected Android device...
%ADB_CMD% devices
echo.
%ADB_CMD% devices 2>nul | findstr /r /c:"[a-zA-Z0-9].*device$" >nul
if %errorlevel% neq 0 (
  echo  -------------------------------------------------------
  echo   No device found. Please:
  echo   1. Connect USB cable to Samsung phone
  echo   2. Settings - Developer Options - USB Debugging ON
  echo   3. Accept the popup on your phone screen
  echo  -------------------------------------------------------
  pause
  exit /b 1
)
echo  Device connected!

:: ── USB Port Tunnels ──────────────────────────────────────────
echo.
echo [3/5] Setting up USB tunnels...
%ADB_CMD% reverse tcp:4000 tcp:4000
%ADB_CMD% reverse tcp:8081 tcp:8081
%ADB_CMD% reverse tcp:19000 tcp:19000
%ADB_CMD% reverse tcp:19001 tcp:19001
echo  Tunnels ready.

:: ── Set .env to localhost (USB mode) ──────────────────────────
echo.
echo [4/5] Setting API URL to localhost (USB tunnel)...
echo EXPO_PUBLIC_API_URL=http://localhost:4000/api/v1 > "C:\Users\sura\Desktop\market_place\apps\mobile\.env"
echo  .env set to USB mode.

:: ── Check PostgreSQL & Start backend + Expo ───────────────────
echo.
echo [5/5] Checking database and starting backend + Expo...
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
echo   When Expo starts: press [a] to open on your phone
echo  =====================================================
echo.

cd /d C:\Users\sura\Desktop\market_place\apps\mobile
npx expo start --clear

pause
