@echo off
REM Build script for libwg.so on Windows
REM This script helps you build WireGuard native library for Android

echo ========================================
echo WireGuard libwg.so Build Script
echo ========================================
echo.

REM Check if Go is installed
where go >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Go is not installed or not in PATH
    echo Please install Go from: https://golang.org/dl/
    pause
    exit /b 1
)

REM Check if Android NDK is set
if "%ANDROID_NDK_HOME%"=="" (
    echo WARNING: ANDROID_NDK_HOME is not set
    echo Please set it to your NDK installation path
    echo Example: set ANDROID_NDK_HOME=C:\Users\%USERNAME%\AppData\Local\Android\Sdk\ndk\27.1.12297006
    echo.
    set /p ANDROID_NDK_HOME="Enter Android NDK path: "
)

REM Set NDK path (adjust to your installation)
set NDK_TOOLCHAIN=%ANDROID_NDK_HOME%\toolchains\llvm\prebuilt\windows-x86_64\bin
set PATH=%NDK_TOOLCHAIN%;%PATH%

echo Checking NDK toolchain...
where aarch64-linux-android21-clang.cmd >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Android NDK toolchain not found at: %NDK_TOOLCHAIN%
    echo Please verify your NDK installation
    pause
    exit /b 1
)

echo.
echo Prerequisites OK!
echo.
echo IMPORTANT: This script requires wireguard-go source code.
echo You can either:
echo   1. Clone wireguard-go manually (recommended)
echo   2. Use WSL for easier cross-compilation
echo.
echo For Windows, we recommend using WSL (Windows Subsystem for Linux)
echo for easier cross-compilation. See BUILD_LIBWG.md for WSL instructions.
echo.
pause

echo.
echo If you have wireguard-go cloned, enter the path:
set /p WIREGUARD_GO_PATH="WireGuard-go directory path (or press Enter to skip): "

if "%WIREGUARD_GO_PATH%"=="" (
    echo.
    echo To build manually, see BUILD_LIBWG.md for detailed instructions.
    echo.
    echo Quick WSL instructions:
    echo   1. Open WSL (Ubuntu)
    echo   2. Follow instructions in BUILD_LIBWG.md
    echo.
    pause
    exit /b 0
)

if not exist "%WIREGUARD_GO_PATH%" (
    echo ERROR: Directory not found: %WIREGUARD_GO_PATH%
    pause
    exit /b 1
)

cd /d "%WIREGUARD_GO_PATH%"

echo.
echo Building for ARM64...
set GOOS=android
set GOARCH=arm64
set CGO_ENABLED=1
set CC=aarch64-linux-android21-clang.cmd
set CXX=aarch64-linux-android21-clang++.cmd

go build -buildmode=c-shared -o libwg_arm64.so -ldflags="-s -w" .

if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Build failed for ARM64
    pause
    exit /b 1
)

echo ARM64 build successful!
echo.

echo Building for ARMv7...
set GOARCH=arm
set GOARM=7
set CC=armv7a-linux-androideabi21-clang.cmd
set CXX=armv7a-linux-androideabi21-clang++.cmd

go build -buildmode=c-shared -o libwg_armv7.so -ldflags="-s -w" .

if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Build failed for ARMv7
    pause
    exit /b 1
)

echo ARMv7 build successful!
echo.

REM Get project root (assumes script is in xtranetapp/)
set PROJECT_ROOT=%~dp0
set JNI_LIBS_PATH=%PROJECT_ROOT%android\app\src\main\jniLibs

echo Creating jniLibs directories...
mkdir "%JNI_LIBS_PATH%\arm64-v8a" 2>nul
mkdir "%JNI_LIBS_PATH%\armeabi-v7a" 2>nul

echo Copying libraries...
copy /Y libwg_arm64.so "%JNI_LIBS_PATH%\arm64-v8a\libwg.so" >nul
copy /Y libwg_armv7.so "%JNI_LIBS_PATH%\armeabi-v7a\libwg.so" >nul

echo.
echo ========================================
echo Build Complete!
echo ========================================
echo.
echo Libraries copied to:
echo   %JNI_LIBS_PATH%\arm64-v8a\libwg.so
echo   %JNI_LIBS_PATH%\armeabi-v7a\libwg.so
echo.
echo You can now build your Android app!
echo.
pause
