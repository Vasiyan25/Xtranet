# WireGuard VPN Integration Guide

This document provides step-by-step instructions for integrating WireGuard VPN into your Android app.

## Overview

The integration consists of:
1. **WireGuard Go Backend** (`libwg.so`) - Native library compiled from wireguard-go
2. **JNI Wrapper** (`wireguard_jni.c`) - C code that bridges Java/Kotlin to WireGuard
3. **Android VPN Service** (`WireGuardVpnService.kt`) - VpnService implementation
4. **React Native Module** (`WireGuardModule.kt`) - JavaScript bridge

## Prerequisites

- Android Studio with Android NDK installed
- Go 1.20+ (for building wireguard-go)
- Windows compatible build environment (for cross-compilation)
- Android SDK with API level 24+

## Step 1: Build WireGuard Go Library for Android

### 1.1 Clone wireguard-go

```bash
git clone https://git.zx2c4.com/wireguard-go
cd wireguard-go
```

### 1.2 Build for Android (ARM64)

You need to cross-compile wireguard-go for Android. Create a build script:

**`build_wireguard_android.sh`** (for Linux/WSL):

```bash
#!/bin/bash

# Set Go environment for Android
export GOOS=android
export GOARCH=arm64
export CGO_ENABLED=1
export CC=aarch64-linux-android21-clang
export CXX=aarch64-linux-android21-clang++

# Set Android NDK path (adjust to your NDK location)
export ANDROID_NDK_HOME=/path/to/android-ndk
export PATH=$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64/bin:$PATH

# Build wireguard-go as shared library
go build -buildmode=c-shared -o libwg.so -ldflags="-s -w" .
```

**`build_wireguard_android.bat`** (for Windows):

```batch
@echo off
setlocal

REM Set Go environment for Android
set GOOS=android
set GOARCH=arm64
set CGO_ENABLED=1

REM Set Android NDK path (adjust to your NDK location)
set ANDROID_NDK_HOME=C:\Users\YourUsername\AppData\Local\Android\Sdk\ndk\27.1.12297006
set PATH=%ANDROID_NDK_HOME%\toolchains\llvm\prebuilt\windows-x86_64\bin;%PATH%

REM Set compiler
set CC=aarch64-linux-android21-clang.cmd
set CXX=aarch64-linux-android21-clang++.cmd

REM Build wireguard-go as shared library
go build -buildmode=c-shared -o libwg.so -ldflags="-s -w" .

echo Built libwg.so for Android ARM64
pause
```

### 1.3 Build for Multiple Architectures

Repeat the build process for `armeabi-v7a`:

**ARMv7 (armeabi-v7a):**

```bash
export GOARCH=arm
export GOARM=7
export CC=armv7a-linux-androideabi21-clang
export CXX=armv7a-linux-androideabi21-clang++

go build -buildmode=c-shared -o libwg_armeabi-v7a.so -ldflags="-s -w" .
```

### 1.4 Export Required Functions from wireguard-go

You need to modify wireguard-go to export these C functions. Create a wrapper file:

**`wg_exports.go`** in wireguard-go directory:

```go
package main

/*
#include <stdlib.h>
#include <stdint.h>

// WireGuard device handle
typedef struct wg_device wg_device;
typedef struct wg_peer wg_peer;

// Forward declarations
extern void wgSetDevice(void *device);
extern void* wgGetDevice();

// Exported functions
*/
import "C"
import (
	"log"
	"unsafe"
)

//export wgNew
func wgNew() C.longlong {
	// Create new WireGuard device handle
	// This is a placeholder - actual implementation depends on wireguard-go internals
	device := C.wgGetDevice()
	if device == nil {
		return 0
	}
	return C.longlong(uintptr(unsafe.Pointer(device)))
}

//export wgSetConfig
func wgSetConfig(handle C.longlong, ifname *C.char, privateKey *C.char, 
                publicKey *C.char, endpoint *C.char, allowedIPs *C.char, fd C.int) C.int {
	// Configure WireGuard device
	// Implementation: Set up device with provided config
	// This is a placeholder - actual implementation requires wireguard-go device API
	
	log.Printf("wgSetConfig: handle=%lld, ifname=%s, endpoint=%s", 
	           handle, C.GoString(ifname), C.GoString(endpoint))
	
	// TODO: Implement actual device configuration
	// This requires using wireguard-go's device API
	
	return 0 // 0 = success
}

//export wgTurnOn
func wgTurnOn(handle C.longlong, ifname *C.char) C.int {
	// Start WireGuard tunnel
	log.Printf("wgTurnOn: handle=%lld, ifname=%s", handle, C.GoString(ifname))
	
	// TODO: Implement tunnel start
	return 0 // 0 = success
}

//export wgTurnOff
func wgTurnOff(handle C.longlong, ifname *C.char) C.int {
	// Stop WireGuard tunnel
	log.Printf("wgTurnOff: handle=%lld, ifname=%s", handle, C.GoString(ifname))
	
	// TODO: Implement tunnel stop
	return 0 // 0 = success
}

//export wgClose
func wgClose(handle C.longlong) {
	// Close and free WireGuard handle
	log.Printf("wgClose: handle=%lld", handle)
	
	// TODO: Implement cleanup
}
```

**Note:** The actual implementation requires deep integration with wireguard-go's internal APIs. Consider using an existing Android wrapper library or modifying wireguard-go's main.go to export these functions.

### 1.5 Alternative: Use Existing WireGuard Android Library

Instead of building from scratch, you can use a pre-built Android-compatible WireGuard library:

- **wireguard-android** project: https://github.com/WireGuard/wireguard-android
- Extract the native library from the APK or build it from their source

## Step 2: Place Native Libraries

Place the compiled `libwg.so` files in the appropriate directories:

```
xtranetapp/android/app/src/main/jniLibs/
├── arm64-v8a/
│   └── libwg.so
└── armeabi-v7a/
    └── libwg.so
```

**Important Note on Library Architecture:**

The current implementation expects `libwg.so` to export JNI functions directly. You have two options:

**Option A (Recommended):** Modify the Go wrapper to export JNI functions directly
- Integrate JNI function exports into your Go wrapper
- Compile as `libwg.so` with JNI exports
- WireGuardJNI.kt will load `libwg.so` directly

**Option B:** Compile JNI wrapper separately
- Build `libwg.so` with C function exports (wgNew, wgSetConfig, etc.)
- Compile `wireguard_jni.c` as `libwireguard-jni.so` that dynamically loads `libwg.so`
- Update WireGuardJNI.kt to load `libwireguard-jni` instead of `libwg`
- Ensure both libraries are in `jniLibs/` directories

## Step 3: Build JNI Wrapper (Optional)

If you want to compile the JNI wrapper (`wireguard_jni.c`) into a separate library:

1. Update `build.gradle` to use CMake:

```gradle
android {
    externalNativeBuild {
        cmake {
            path "src/main/cpp/CMakeLists.txt"
            version "3.18.1"
        }
    }
}
```

2. Build the project - Gradle will compile `wireguard_jni.c` into `libwireguard-jni.so`

3. Update `WireGuardJNI.kt` to load `wireguard-jni` instead of `wg`:

```kotlin
private const val LIBRARY_NAME = "wireguard-jni"
```

**Note:** The current implementation loads `libwg.so` directly via JNI. If you compile the JNI wrapper separately, make sure both libraries are linked correctly.

## Step 4: Update Gradle Dependencies

The following dependencies are already added in `build.gradle`:

- Kotlin Parcelize plugin
- AndroidX Core and AppCompat

Ensure your `gradle.properties` has:

```properties
android.useAndroidX=true
android.enableJetifier=true
```

## Step 5: Permissions

All required permissions are already added in `AndroidManifest.xml`:

- `INTERNET`
- `BIND_VPN_SERVICE`
- `FOREGROUND_SERVICE`
- `POST_NOTIFICATIONS` (Android 13+)

## Step 6: Use in React Native

### JavaScript/TypeScript Example:

```typescript
import { NativeModules } from 'react-native';

const { WireGuardModule } = NativeModules;

// WireGuard configuration
const config = {
  privateKey: 'YOUR_PRIVATE_KEY_BASE64',  // Base64 encoded private key
  publicKey: 'PEER_PUBLIC_KEY_BASE64',    // Peer's public key
  endpoint: '192.168.1.100:51820',        // Peer endpoint (IP:Port)
  allowedIPs: '0.0.0.0/0',                // Route all traffic
  localAddress: '10.0.0.2/32',            // VPN interface IP
  dnsServers: ['8.8.8.8', '1.1.1.1']      // Optional DNS servers
};

// Start VPN tunnel
async function startVPN() {
  try {
    // Request VPN permission first
    const result = await WireGuardModule.startTunnel(config);
    console.log('VPN started:', result);
  } catch (error) {
    console.error('Failed to start VPN:', error);
  }
}

// Stop VPN tunnel
async function stopVPN() {
  try {
    await WireGuardModule.stopTunnel();
    console.log('VPN stopped');
  } catch (error) {
    console.error('Failed to stop VPN:', error);
  }
}

// Get VPN status
async function getVPNStatus() {
  try {
    const status = await WireGuardModule.getStatus();
    console.log('VPN status:', status);
    return status.running;
  } catch (error) {
    console.error('Failed to get VPN status:', error);
    return false;
  }
}
```

## Step 7: Request VPN Permission

Before starting the VPN, you need to request permission from the user:

```typescript
import { Linking } from 'react-native';

// Request VPN permission
async function requestVPNPermission() {
  // This will open Android VPN settings
  // User must grant permission for your app
  await Linking.openSettings();
  
  // After user grants permission, call startTunnel()
}
```

## WireGuard Configuration Structure

### Example Configuration:

```json
{
  "privateKey": "mGQz...BASE64_ENCODED_PRIVATE_KEY...xyz==",
  "publicKey": "PEER...BASE64_ENCODED_PUBLIC_KEY...abc==",
  "endpoint": "example.com:51820",
  "allowedIPs": "0.0.0.0/0",
  "localAddress": "10.0.0.2/32",
  "dnsServers": ["8.8.8.8", "1.1.1.1"]
}
```

### Field Descriptions:

- **privateKey**: Your WireGuard private key (Base64 encoded)
- **publicKey**: Peer's public key (Base64 encoded)
- **endpoint**: Peer server address (IP or domain:port)
- **allowedIPs**: IP ranges to route through VPN (0.0.0.0/0 = all traffic)
- **localAddress**: VPN interface IP address and subnet mask
- **dnsServers**: Optional DNS servers (array of IP addresses)

## Troubleshooting

### libwg.so not found

- Ensure `libwg.so` is in `src/main/jniLibs/arm64-v8a/` (or appropriate ABI)
- Check that the library is compiled for the correct architecture
- Verify file permissions and naming

### VPN permission denied

- User must grant VPN permission in Android settings
- Check that `BIND_VPN_SERVICE` permission is in manifest
- Request permission before starting the service

### JNI functions not found

- Verify that wireguard-go exports the required functions
- Check function names match between Go exports and JNI calls
- Ensure library is loaded before calling JNI functions

### Tunnel fails to start

- Check logs in Logcat for detailed error messages
- Verify WireGuard configuration (keys, endpoint, etc.)
- Ensure endpoint is reachable from device
- Check that VPN interface file descriptor is valid

## Important Notes

1. **VPN Permission**: Users must explicitly grant VPN permission in Android settings before the tunnel can start.

2. **Foreground Service**: The VPN service runs as a foreground service and displays a persistent notification.

3. **Root Not Required**: This implementation uses Android's VpnService API, which does not require root access.

4. **All Traffic Routing**: The implementation routes all traffic (0.0.0.0/0) through the VPN tunnel.

5. **Build Complexity**: Building wireguard-go for Android requires significant modification to export the required C functions. Consider using an existing Android-compatible library or wrapper.

## Next Steps

1. Build or obtain `libwg.so` for Android architectures
2. Place libraries in `jniLibs` directories
3. Test VPN connection with valid WireGuard configuration
4. Handle VPN permission requests in your React Native UI
5. Implement reconnection logic for connection drops

## References

- WireGuard: https://www.wireguard.com/
- wireguard-go: https://git.zx2c4.com/wireguard-go
- Android VpnService: https://developer.android.com/reference/android/net/VpnService
- React Native Native Modules: https://reactnative.dev/docs/native-modules-android
