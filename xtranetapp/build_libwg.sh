#!/bin/bash
# Build script for libwg.so on Linux/WSL
# This script builds WireGuard native library for Android

set -e

echo "========================================"
echo "WireGuard libwg.so Build Script"
echo "========================================"
echo ""

# Check if Go is installed
if ! command -v go &> /dev/null; then
    echo "ERROR: Go is not installed"
    echo "Please install Go from: https://golang.org/dl/"
    exit 1
fi

# Check if Android NDK is set
if [ -z "$ANDROID_NDK_HOME" ]; then
    echo "WARNING: ANDROID_NDK_HOME is not set"
    echo "Please set it to your NDK installation path"
    echo ""
    echo "For Windows paths in WSL, use: /mnt/c/Users/YourUsername/AppData/Local/Android/Sdk/ndk/27.0.12077973"
    echo "Example: /mnt/c/Users/Admin/AppData/Local/Android/Sdk/ndk/27.0.12077973"
    echo ""
    read -p "Enter Android NDK path (WSL format): " ANDROID_NDK_HOME
    export ANDROID_NDK_HOME
fi

# Convert Windows path to WSL path if needed (remove quotes, convert backslashes, handle drive letters)
ANDROID_NDK_HOME=$(echo "$ANDROID_NDK_HOME" | sed 's/"//g' | sed 's|\\|/|g')
# Convert Windows drive letter to WSL mount (C: -> /mnt/c, D: -> /mnt/d, etc.)
ANDROID_NDK_HOME=$(echo "$ANDROID_NDK_HOME" | sed 's|^C:/|/mnt/c/|i' | sed 's|^c:/|/mnt/c/|i' | sed 's|^D:/|/mnt/d/|i' | sed 's|^d:/|/mnt/d/|i' | sed 's|^E:/|/mnt/e/|i' | sed 's|^e:/|/mnt/e/|i')
# Also handle paths that start with /Users (common Windows path pattern)
ANDROID_NDK_HOME=$(echo "$ANDROID_NDK_HOME" | sed 's|^/Users/|/mnt/c/Users/|i')

# Find the prebuilt directory (could be windows-x86_64 or linux-x86_64)
PREBUILT_DIR=""
if [ -d "$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/windows-x86_64" ]; then
    PREBUILT_DIR="windows-x86_64"
elif [ -d "$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64" ]; then
    PREBUILT_DIR="linux-x86_64"
elif [ -d "$ANDROID_NDK_HOME/toolchains/llvm/prebuilt" ]; then
    # Try to find any prebuilt directory
    PREBUILT_DIR=$(ls -1 "$ANDROID_NDK_HOME/toolchains/llvm/prebuilt" 2>/dev/null | head -1)
fi

if [ -z "$PREBUILT_DIR" ]; then
    echo "ERROR: Could not find prebuilt directory in: $ANDROID_NDK_HOME/toolchains/llvm/prebuilt"
    echo "Available directories:"
    ls -la "$ANDROID_NDK_HOME/toolchains/llvm/prebuilt" 2>/dev/null || echo "  (directory not found)"
    exit 1
fi

# Set NDK toolchain path
NDK_TOOLCHAIN="$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/$PREBUILT_DIR/bin"
export PATH="$NDK_TOOLCHAIN:$PATH"
export ANDROID_NDK_HOME

echo "Using NDK toolchain: $NDK_TOOLCHAIN"
echo ""

# Check if NDK toolchain exists
if [ ! -d "$NDK_TOOLCHAIN" ]; then
    echo "ERROR: Android NDK toolchain not found at: $NDK_TOOLCHAIN"
    echo "Please verify your NDK installation"
    exit 1
fi

# Check if required compilers exist (handle .cmd/.exe extensions on Windows)
CLANG_ARM64=""
CLANG_ARM32=""

# Find ARM64 compiler
for compiler in "aarch64-linux-android21-clang" "aarch64-linux-android21-clang.exe" "aarch64-linux-android21-clang.cmd"; do
    if [ -f "$NDK_TOOLCHAIN/$compiler" ]; then
        CLANG_ARM64="$compiler"
        break
    fi
done

# Find ARMv7 compiler  
for compiler in "armv7a-linux-androideabi21-clang" "armv7a-linux-androideabi21-clang.exe" "armv7a-linux-androideabi21-clang.cmd"; do
    if [ -f "$NDK_TOOLCHAIN/$compiler" ]; then
        CLANG_ARM32="$compiler"
        break
    fi
done

if [ -z "$CLANG_ARM64" ]; then
    echo "WARNING: ARM64 compiler not found at expected location"
    echo "Looking for: $NDK_TOOLCHAIN/aarch64-linux-android21-clang*"
    echo "Available compilers:"
    ls "$NDK_TOOLCHAIN" | grep -E "clang|gcc" | head -10 || echo "  (no compilers found)"
    echo ""
    echo "Trying to find any aarch64 compiler..."
    CLANG_ARM64=$(ls "$NDK_TOOLCHAIN" | grep -E "aarch64.*clang" | head -1)
    if [ -z "$CLANG_ARM64" ]; then
        echo "ERROR: Could not find ARM64 compiler"
        exit 1
    fi
    echo "Found: $CLANG_ARM64"
fi

if [ -z "$CLANG_ARM32" ]; then
    echo "Looking for ARMv7 compiler..."
    CLANG_ARM32=$(ls "$NDK_TOOLCHAIN" | grep -E "armv7.*clang|arm.*androideabi.*clang" | head -1)
    if [ -z "$CLANG_ARM32" ]; then
        echo "WARNING: Could not find ARMv7 compiler, will skip ARMv7 build"
    else
        echo "Found ARMv7 compiler: $CLANG_ARM32"
    fi
fi

echo "Using ARM64 compiler: $CLANG_ARM64"
[ -n "$CLANG_ARM32" ] && echo "Using ARMv7 compiler: $CLANG_ARM32"
echo ""

echo "Checking prerequisites..."
echo "  Go version: $(go version)"
echo "  NDK path: $ANDROID_NDK_HOME"
echo ""

# Get or set wireguard-go path
if [ -z "$WIREGUARD_GO_PATH" ]; then
    read -p "Enter wireguard-go directory path (or press Enter to clone): " WIREGUARD_GO_PATH
fi

# Clone wireguard-go if path is empty
if [ -z "$WIREGUARD_GO_PATH" ] || [ ! -d "$WIREGUARD_GO_PATH" ]; then
    echo "Cloning wireguard-go..."
    git clone https://git.zx2c4.com/wireguard-go
    WIREGUARD_GO_PATH="./wireguard-go"
    cd "$WIREGUARD_GO_PATH"
else
    cd "$WIREGUARD_GO_PATH"
fi

echo ""
echo "Current directory: $(pwd)"
echo ""

# Check if wrapper file exists
WRAPPER_FILE="wg_wrapper.go"
if [ ! -f "$WRAPPER_FILE" ]; then
    echo "WARNING: wg_wrapper.go not found in wireguard-go directory"
    echo "You need to create a wrapper that exports C functions."
    echo "See BUILD_LIBWG.md for an example wrapper implementation."
    echo ""
    read -p "Continue anyway? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Get project root (assumes script is in xtranetapp/)
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$SCRIPT_DIR"
JNI_LIBS_PATH="$PROJECT_ROOT/android/app/src/main/jniLibs"

# Build for ARM64
echo "========================================"
echo "Building for ARM64 (arm64-v8a)..."
echo "========================================"
export GOOS=android
export GOARCH=arm64
export CGO_ENABLED=1

# Use full path to compiler for Windows NDK
if [ "$PREBUILT_DIR" = "windows-x86_64" ]; then
    # For Windows NDK, we need to call the .exe or .cmd file
    export CC="$NDK_TOOLCHAIN/$CLANG_ARM64"
    export CXX="$NDK_TOOLCHAIN/$(echo $CLANG_ARM64 | sed 's/clang/clang++/')"
    # Try .exe first, then .cmd
    if [ ! -f "$CC" ] && [ -f "${CC}.exe" ]; then
        export CC="${CC}.exe"
        export CXX="${CXX}.exe"
    elif [ ! -f "$CC" ] && [ -f "${CC}.cmd" ]; then
        export CC="${CC}.cmd"
        export CXX="${CXX}.cmd"
    fi
else
    export CC="$NDK_TOOLCHAIN/$CLANG_ARM64"
    export CXX="$NDK_TOOLCHAIN/$(echo $CLANG_ARM64 | sed 's/clang/clang++/')"
fi

go build -buildmode=c-shared -o libwg_arm64.so -ldflags="-s -w" .

if [ $? -ne 0 ]; then
    echo "ERROR: Build failed for ARM64"
    exit 1
fi

echo "ARM64 build successful!"
echo ""

# Build for ARMv7
if [ -z "$CLANG_ARM32" ]; then
    echo "========================================"
    echo "Skipping ARMv7 build (compiler not found)"
    echo "========================================"
else
    echo "========================================"
    echo "Building for ARMv7 (armeabi-v7a)..."
    echo "========================================"
    export GOARCH=arm
    export GOARM=7
    
    # Use full path to compiler for Windows NDK
    if [ "$PREBUILT_DIR" = "windows-x86_64" ]; then
        export CC="$NDK_TOOLCHAIN/$CLANG_ARM32"
        export CXX="$NDK_TOOLCHAIN/$(echo $CLANG_ARM32 | sed 's/clang/clang++/')"
        # Try .exe first, then .cmd
        if [ ! -f "$CC" ] && [ -f "${CC}.exe" ]; then
            export CC="${CC}.exe"
            export CXX="${CXX}.exe"
        elif [ ! -f "$CC" ] && [ -f "${CC}.cmd" ]; then
            export CC="${CC}.cmd"
            export CXX="${CXX}.cmd"
        fi
    else
        export CC="$NDK_TOOLCHAIN/$CLANG_ARM32"
        export CXX="$NDK_TOOLCHAIN/$(echo $CLANG_ARM32 | sed 's/clang/clang++/')"
    fi

    go build -buildmode=c-shared -o libwg_armv7.so -ldflags="-s -w" .

    if [ $? -ne 0 ]; then
        echo "ERROR: Build failed for ARMv7"
        exit 1
    fi

    echo "ARMv7 build successful!"
    echo ""

    # Copy ARMv7 library
    echo "Copying ARMv7 library..."
    cp libwg_armv7.so "$JNI_LIBS_PATH/armeabi-v7a/libwg.so"
fi

# Create jniLibs directories
echo "Creating jniLibs directories..."
mkdir -p "$JNI_LIBS_PATH/arm64-v8a"
[ -n "$CLANG_ARM32" ] && mkdir -p "$JNI_LIBS_PATH/armeabi-v7a"

# Copy ARM64 library
echo "Copying ARM64 library..."
cp libwg_arm64.so "$JNI_LIBS_PATH/arm64-v8a/libwg.so"

echo ""
echo "========================================"
echo "Build Complete!"
echo "========================================"
echo ""
echo "Libraries copied to:"
echo "  $JNI_LIBS_PATH/arm64-v8a/libwg.so"
echo "  $JNI_LIBS_PATH/armeabi-v7a/libwg.so"
echo ""
echo "File sizes:"
ls -lh "$JNI_LIBS_PATH/arm64-v8a/libwg.so"
ls -lh "$JNI_LIBS_PATH/armeabi-v7a/libwg.so"
echo ""
echo "You can now build your Android app!"
echo ""
