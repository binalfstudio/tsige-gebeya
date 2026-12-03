@echo off
title Setup Tsige Gebeya Database
color 0B
echo.
echo =======================================================
echo   Setting up Tsige Gebeya Database on port 5433...
echo =======================================================
echo.

cd /d C:\Users\sura\Desktop\market_place\apps\api

echo [1/3] Creating database and tables...
call npx prisma db push

echo.
echo [2/3] Seeding locations and categories...
call npx tsx prisma/seed.ts

echo.
echo [3/3] Seeding marketplace listings...
call npx tsx prisma/seed-listings.ts

echo.
echo =======================================================
echo   Database setup COMPLETE!
echo   Now run: pnpm dev:api
echo =======================================================
pause
