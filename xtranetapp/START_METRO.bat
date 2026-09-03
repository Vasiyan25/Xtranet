@echo off
REM Quick script to start Metro bundler for React Native

echo ========================================
echo Starting Metro Bundler for React Native
echo ========================================
echo.

cd /d "%~dp0"

REM Check if node_modules exists
if not exist "node_modules\" (
    echo Installing dependencies first...
    call npm install
    echo.
)

echo Starting Metro bundler...
echo.
echo IMPORTANT: Keep this window open while developing!
echo Press Ctrl+C to stop Metro bundler
echo.
echo In another terminal, run:
echo   npm run android
echo.
echo Or build from Android Studio
echo.

call npm start

pause
