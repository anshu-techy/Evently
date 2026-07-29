@echo off
title Evently Starter
echo ==============================================
echo             STARTING EVENTLY WEBSITE
echo ==============================================

:: Find parent directory path to locate pgsql
set "PROJECT_DIR=%~dp0"
set "DB_BIN=%PROJECT_DIR%..\pgsql\bin\postgres.exe"
set "DB_DATA=%PROJECT_DIR%..\pgsql\data"

:: 1. Start PostgreSQL Database
echo [1/3] Starting Local PostgreSQL database...
if exist "%DB_BIN%" (
    start "Evently Database" /B "%DB_BIN%" -D "%DB_DATA%"
    timeout /t 5 >nul
) else (
    echo WARNING: Local portable PostgreSQL was not found at %DB_BIN%
    echo Please make sure your database is running on port 5432.
)

:: 2. Start Backend API
echo [2/3] Starting Backend API...
cd "%PROJECT_DIR%backend"
start "Evently Backend" /B cmd /c "npm run dev"

:: 3. Start Frontend UI
echo [3/3] Starting Frontend Client...
cd "%PROJECT_DIR%frontend"
start "Evently Frontend" /B cmd /c "npm run dev"

echo ==============================================
echo SUCCESS: Evently is now launching!
echo.
echo URL:      http://localhost:5173
echo API:      http://localhost:5000
echo Database: localhost:5432
echo ==============================================
echo Press any key in this window to close this launcher (servers will run in background).
pause >nul
