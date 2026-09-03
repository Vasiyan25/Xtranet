# How to Build and Add libwg.so to Your Project

This guide provides step-by-step instructions for building `libwg.so` and adding it to your Android app.

## Prerequisites

Before building, ensure you have:
- ✅ **Go 1.20+** installed: https://golang.org/dl/
- ✅ **Android NDK** installed (version 27.1.12297006 or compatible)
  - Usually located at: `C:\Users\<YourUsername>\AppData\Local\Android\Sdk\ndk\<version>`
- ✅ **Git** for cloning repositories
- ✅ **WSL (Windows Subsystem for Linux)** OR **Use a Linux machine/VM** (recommended for easier cross-compilation)

## Option 1: Build from Source (Recommended - Full Control)

### Step 1: Install Prerequisites

#### On Windows (using WSL):

```bash
# Open WSL (Ubuntu)
wsl

# Install Go
sudo apt update
sudo apt install golang-go

# Install Android NDK toolchain dependencies
sudo apt install build-essential git
```

#### On Linux:

```bash
# Install Go
sudo apt install golang-go  # or download from golang.org/dl/

# Install build tools
sudo apt install build-essential git
```

### Step 2: Set Up Android NDK

```bash
# Set Android NDK path (adjust to your installation)
export ANDROID_NDK_HOME=/path/to/android/ndk/27.1.12297006
# Or on Windows with Android Studio:
# export ANDROID_NDK_HOME=/mnt/c/Users/<YourUsername>/AppData/Local/Android/Sdk/ndk/27.1.12297006

# Add NDK toolchain to PATH
export PATH=$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64/bin:$PATH
```

### Step 3: Clone wireguard-go

```bash
# Clone wireguard-go repository
git clone https://git.zx2c4.com/wireguard-go
cd wireguard-go
```

### Step 4: Create Go Wrapper

Copy the `wireguard_wrapper.go` template from your project:

```bash
# Copy the wrapper template (adjust path)
cp /mnt/e/capstone-xtranet-app/xtranetapp/android/app/src/main/go/wireguard_wrapper.go .
```

Or create a new file `wg_wrapper.go` in the wireguard-go directory:

```go
package main

/*
#include <stdlib.h>
#include <stdint.h>

// C function exports
extern long long wgNew();
extern int wgSetConfig(long long handle, const char* ifname, const char* private_key,
                       const char* public_key, const char* endpoint, const char* allowed_ips, int fd);
extern int wgTurnOn(long long handle, const char* ifname);
extern int wgTurnOff(long long handle, const char* ifname);
extern void wgClose(long long handle);
*/
import "C"
import (
	"log"
	"unsafe"
	
	// Import wireguard-go packages
	"golang.zx2c4.com/wireguard/device"
	"golang.zx2c4.com/wireguard/tun"
)

// Global device store
var deviceStore = make(map[C.longlong]*device.Device)
var handleCounter C.longlong = 1

//export wgNew
func wgNew() C.longlong {
	log.Println("wgNew: Creating new WireGuard handle")
	
	newHandle := handleCounter
	deviceStore[newHandle] = nil
	handleCounter++
	
	return newHandle
}

//export wgSetConfig
func wgSetConfig(handle C.longlong, ifname *C.char, privateKey *C.char,
                publicKey *C.char, endpoint *C.char, allowedIPs *C.char, fd C.int) C.int {
	
	log.Printf("wgSetConfig: handle=%d, ifname=%s, endpoint=%s, fd=%d",
		handle, C.GoString(ifname), C.GoString(endpoint), fd)
	
	// Convert C strings to Go strings
	privateKeyStr := C.GoString(privateKey)
	publicKeyStr := C.GoString(publicKey)
	endpointStr := C.GoString(endpoint)
	allowedIPsStr := C.GoString(allowedIPs)
	
	// Create TUN device from file descriptor
	tunDevice, err := tun.CreateTUNFromFD(int(fd))
	if err != nil {
		log.Printf("wgSetConfig: Failed to create TUN device: %v", err)
		return -1
	}
	
	// Create WireGuard device
	wgDevice := device.NewDevice(tunDevice, &device.Logger{})
	
	// Configure device using IPC
	configStr := "private_key=" + privateKeyStr + "\n"
	configStr += "public_key=" + publicKeyStr + "\n"
	configStr += "endpoint=" + endpointStr + "\n"
	configStr += "allowed_ip=" + allowedIPsStr + "\n"
	
	err = wgDevice.IpcSet(configStr)
	if err != nil {
		log.Printf("wgSetConfig: Failed to configure device: %v", err)
		wgDevice.Close()
		return -1
	}
	
	// Store device
	deviceStore[handle] = wgDevice
	
	log.Println("wgSetConfig: Configuration successful")
	return 0
}

//export wgTurnOn
func wgTurnOn(handle C.longlong, ifname *C.char) C.int {
	log.Printf("wgTurnOn: handle=%d, ifname=%s", handle, C.GoString(ifname))
	
	wgDevice, exists := deviceStore[handle]
	if !exists || wgDevice == nil {
		log.Printf("wgTurnOn: Invalid handle %d", handle)
		return -1
	}
	
	wgDevice.Up()
	log.Println("wgTurnOn: Tunnel started")
	return 0
}

//export wgTurnOff
func wgTurnOff(handle C.longlong, ifname *C.char) C.int {
	log.Printf("wgTurnOff: handle=%d, ifname=%s", handle, C.GoString(ifname))
	
	wgDevice, exists := deviceStore[handle]
	if !exists || wgDevice == nil {
		log.Printf("wgTurnOff: Invalid handle %d", handle)
		return -1
	}
	
	wgDevice.Down()
	log.Println("wgTurnOff: Tunnel stopped")
	return 0
}

//export wgClose
func wgClose(handle C.longlong) {
	log.Printf("wgClose: handle=%d", handle)
	
	wgDevice, exists := deviceStore[handle]
	if exists && wgDevice != nil {
		wgDevice.Down()
		wgDevice.Close()
		delete(deviceStore, handle)
	}
}

func main() {
	log.Println("WireGuard wrapper library loaded")
}
```

**Note:** This is a simplified example. You'll need to adjust it based on actual wireguard-go API usage.

### Step 5: Build for Android ARM64

```bash
# Set Go environment for Android
export GOOS=android
export GOARCH=arm64
export CGO_ENABLED=1
export CC=aarch64-linux-android21-clang
export CXX=aarch64-linux-android21-clang++

# Build as shared library
go build -buildmode=c-shared -o libwg_arm64.so -ldflags="-s -w" .

# Copy to your project (adjust path)
mkdir -p /mnt/e/capstone-xtranet-app/xtranetapp/android/app/src/main/jniLibs/arm64-v8a
cp libwg_arm64.so /mnt/e/capstone-xtranet-app/xtranetapp/android/app/src/main/jniLibs/arm64-v8a/libwg.so
```

### Step 6: Build for Android ARMv7

```bash
# Set Go environment for ARMv7
export GOOS=android
export GOARCH=arm
export GOARM=7
export CGO_ENABLED=1
export CC=armv7a-linux-androideabi21-clang
export CXX=armv7a-linux-androideabi21-clang++

# Build as shared library
go build -buildmode=c-shared -o libwg_armv7.so -ldflags="-s -w" .

# Copy to your project
mkdir -p /mnt/e/capstone-xtranet-app/xtranetapp/android/app/src/main/jniLibs/armeabi-v7a
cp libwg_armv7.so /mnt/e/capstone-xtranet-app/xtranetapp/android/app/src/main/jniLibs/armeabi-v7a/libwg.so
```

### Step 7: Verify Files Are in Place

Your project structure should look like:

```
xtranetapp/android/app/src/main/jniLibs/
├── arm64-v8a/
│   └── libwg.so
└── armeabi-v7a/
    └── libwg.so
```

## Option 2: Use Pre-built Library (Easier but Less Control)

If building is too complex, you can extract libwg.so from an existing WireGuard Android app:

### Step 1: Download WireGuard Android APK

1. Download WireGuard Android app from: https://play.google.com/store/apps/details?id=com.wireguard.android
2. Or build from source: https://github.com/WireGuard/wireguard-android

### Step 2: Extract Native Libraries

#### On Windows:

```powershell
# Install 7-Zip or use any APK extractor
# Rename .apk to .zip and extract
# Navigate to: lib/arm64-v8a/libwg.so and lib/armeabi-v7a/libwg.so
# Copy to your project
```

#### Using Android SDK Tools:

```bash
# Use aapt2 or unzip to extract APK
unzip wireguard.apk -d wireguard_extracted

# Find libwg.so
find wireguard_extracted -name "libwg.so"

# Copy to your project
cp wireguard_extracted/lib/arm64-v8a/libwg.so xtranetapp/android/app/src/main/jniLibs/arm64-v8a/
cp wireguard_extracted/lib/armeabi-v7a/libwg.so xtranetapp/android/app/src/main/jniLibs/armeabi-v7a/
```

**Note:** Pre-built libraries may not export the exact C functions your code expects. You may need to adjust function names or create a compatibility layer.

## Option 3: Use Docker (Easier Cross-Compilation)

Create a Dockerfile for easier building:

```dockerfile
FROM golang:1.21

# Install Android NDK
RUN apt-get update && apt-get install -y \
    unzip \
    wget

# Download and extract Android NDK
RUN wget https://dl.google.com/android/repository/android-ndk-r27c-linux.zip && \
    unzip android-ndk-r27c-linux.zip && \
    rm android-ndk-r27c-linux.zip

ENV ANDROID_NDK_HOME=/go/android-ndk-r27c
ENV PATH=$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64/bin:$PATH

WORKDIR /wireguard-go

# Clone and build
RUN git clone https://git.zx2c4.com/wireguard-go . && \
    # Add your wrapper code here

CMD ["/bin/bash"]
```

Build and use:

```bash
docker build -t wireguard-builder .
docker run -it -v $(pwd):/output wireguard-builder bash
# Inside container, build and copy libwg.so to /output
```

## Verification Steps

After adding libwg.so:

### 1. Verify Files Exist

```bash
# On Windows (PowerShell)
Test-Path "xtranetapp/android/app/src/main/jniLibs/arm64-v8a/libwg.so"
Test-Path "xtranetapp/android/app/src/main/jniLibs/armeabi-v7a/libwg.so"

# On Linux/WSL
ls -lh xtranetapp/android/app/src/main/jniLibs/arm64-v8a/libwg.so
ls -lh xtranetapp/android/app/src/main/jniLibs/armeabi-v7a/libwg.so
```

### 2. Check Library Info

```bash
# On Linux - check library architecture
file libwg.so
# Should show: "ELF 64-bit LSB shared object, ARM aarch64" for arm64-v8a
# Should show: "ELF 32-bit LSB shared object, ARM" for armeabi-v7a

# Check exported symbols (if available)
nm -D libwg.so | grep -E "wgNew|wgSetConfig|wgTurnOn|wgTurnOff|wgClose"
```

### 3. Build Android App

```bash
cd xtranetapp/android
./gradlew clean
./gradlew assembleDebug
```

### 4. Test on Device

Install and test:

```bash
adb install app/build/outputs/apk/debug/app-debug.apk
adb logcat | grep -i wireguard
```

## Troubleshooting

### Issue: "library libwg.so not found"

**Solution:** 
- Verify file is in correct location: `jniLibs/arm64-v8a/libwg.so`
- Check filename is exactly `libwg.so` (not `libwg_arm64.so`)
- Rebuild app: `./gradlew clean build`

### Issue: "undefined symbol" errors

**Solution:**
- Check library exports required functions (wgNew, wgSetConfig, etc.)
- Use `nm -D libwg.so` to verify exported symbols
- Adjust function names in your code if needed

### Issue: Build fails with "cannot find -lwg"

**Solution:**
- You don't need to link libwg.so in build.gradle
- It's loaded dynamically at runtime
- Just ensure it's in jniLibs directory

### Issue: Wrong architecture

**Solution:**
- Ensure arm64-v8a library is ARM64, not x86_64
- Check with: `file libwg.so`
- Rebuild for correct architecture

## Next Steps

After successfully adding libwg.so:

1. ✅ Verify library loads without errors
2. ✅ Test VPN connection with valid WireGuard config
3. ✅ Handle errors gracefully
4. ✅ Test on physical Android device (VPN may not work in emulator)

## Quick Reference: Build Script

Save this as `build_libwg.sh`:

```bash
#!/bin/bash
set -e

ANDROID_NDK_HOME="${ANDROID_NDK_HOME:-/path/to/ndk}"
PROJECT_ROOT="${PROJECT_ROOT:-/path/to/capstone-xtranet-app}"

export PATH=$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64/bin:$PATH

# Clone wireguard-go
if [ ! -d "wireguard-go" ]; then
    git clone https://git.zx2c4.com/wireguard-go
fi

cd wireguard-go

# Build ARM64
echo "Building for ARM64..."
export GOOS=android GOARCH=arm64 CGO_ENABLED=1
export CC=aarch64-linux-android21-clang CXX=aarch64-linux-android21-clang++
go build -buildmode=c-shared -o ../libwg_arm64.so
mkdir -p $PROJECT_ROOT/xtranetapp/android/app/src/main/jniLibs/arm64-v8a
cp ../libwg_arm64.so $PROJECT_ROOT/xtranetapp/android/app/src/main/jniLibs/arm64-v8a/libwg.so

# Build ARMv7
echo "Building for ARMv7..."
export GOOS=android GOARCH=arm GOARM=7 CGO_ENABLED=1
export CC=armv7a-linux-androideabi21-clang CXX=armv7a-linux-androideabi21-clang++
go build -buildmode=c-shared -o ../libwg_armv7.so
mkdir -p $PROJECT_ROOT/xtranetapp/android/app/src/main/jniLibs/armeabi-v7a
cp ../libwg_armv7.so $PROJECT_ROOT/xtranetapp/android/app/src/main/jniLibs/armeabi-v7a/libwg.so

echo "Done! Libraries copied to project."
```

Make executable and run:

```bash
chmod +x build_libwg.sh
./build_libwg.sh
```
