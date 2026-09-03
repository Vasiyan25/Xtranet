@echo off
REM Script to set up Android device/emulator connection for React Native

echo ========================================
echo Android Device Setup for React Native
echo ========================================
echo.

REM Check if ADB is available
where adb >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: ADB not found!
    echo Please install Android SDK Platform Tools
    echo Make sure Android SDK is in your PATH
    pause
    exit /b 1
)

echo Checking connected devices...
echo.
adb devices
echo.

echo Setting up port forwarding for USB devices...
echo (This forwards port 8081 from device to your computer)
echo.
adb reverse tcp:8081 tcp:8081

if %ERRORLEVEL% EQU 0 (
    echo.
    echo SUCCESS: Port forwarding set up!
    echo Device can now connect to Metro bundler on localhost:8081
    echo.
) else (
    echo.
    echo WARNING: Port forwarding failed!
    echo Make sure a device is connected via USB
    echo.
    echo Try:
    echo   1. Check USB debugging is enabled on device
    echo   2. Verify device is connected: adb devices
    echo   3. Restart ADB: adb kill-server ^&^& adb start-server
    echo.
)

echo.
echo Next steps:
echo   1. Start Metro bundler: npm start (or run START_METRO.bat)
echo   2. Build and run app: npm run android
echo   3. Or build from Android Studio
echo.
pause
