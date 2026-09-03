# WireGuard VPN Integration - Quick Start Guide

## Overview

This guide provides a quick start for using WireGuard VPN in your React Native Android app.

## Prerequisites

- ✅ Android Studio installed
- ✅ Android NDK installed (version 27.1.12297006 or compatible)
- ✅ Go 1.20+ (for building libwg.so)
- ✅ React Native project set up

## Quick Setup (5 Steps)

### Step 1: Build libwg.so

**IMPORTANT:** You must build the WireGuard native library before using the VPN functionality.

See `WIREGUARD_INTEGRATION.md` for detailed build instructions.

Quick build (Linux/WSL):
```bash
# Clone wireguard-go
git clone https://git.zx2c4.com/wireguard-go
cd wireguard-go

# Build for ARM64
export GOOS=android GOARCH=arm64 CGO_ENABLED=1
export CC=aarch64-linux-android21-clang
go build -buildmode=c-shared -o libwg.so

# Copy to project
cp libwg.so ../xtranetapp/android/app/src/main/jniLibs/arm64-v8a/

# Build for ARMv7
export GOARCH=arm GOARM=7
export CC=armv7a-linux-androideabi21-clang
go build -buildmode=c-shared -o libwg.so
cp libwg.so ../xtranetapp/android/app/src/main/jniLibs/armeabi-v7a/
```

### Step 2: Place Native Libraries

Ensure `libwg.so` files are in:
```
xtranetapp/android/app/src/main/jniLibs/
├── arm64-v8a/libwg.so
└── armeabi-v7a/libwg.so
```

### Step 3: Build Android App

```bash
cd xtranetapp/android
./gradlew clean
./gradlew assembleDebug
```

### Step 4: Use in React Native

```typescript
import { NativeModules } from 'react-native';

const { WireGuardModule } = NativeModules;

// Configuration
const config = {
  privateKey: 'YOUR_PRIVATE_KEY_BASE64',
  publicKey: 'PEER_PUBLIC_KEY_BASE64',
  endpoint: '192.168.1.100:51820',
  allowedIPs: '0.0.0.0/0',
  localAddress: '10.0.0.2/32',
  dnsServers: ['8.8.8.8', '1.1.1.1']
};

// Start VPN
await WireGuardModule.startTunnel(config);

// Get status
const status = await WireGuardModule.getStatus();
console.log('VPN running:', status.running);

// Stop VPN
await WireGuardModule.stopTunnel();
```

### Step 5: Request VPN Permission

Users must grant VPN permission in Android settings:

```typescript
import { Linking, Platform } from 'react-native';

if (Platform.OS === 'android') {
  await Linking.openSettings();
  // User must manually grant VPN permission for your app
}
```

## Example Component

See `WireGuardExample.tsx` for a complete React Native component example.

## Configuration

### Required Fields

- **privateKey**: Your WireGuard private key (Base64 encoded)
- **publicKey**: Peer's public key (Base64 encoded)
- **endpoint**: WireGuard server address (IP:Port)
- **allowedIPs**: IP ranges to route (0.0.0.0/0 = all traffic)
- **localAddress**: VPN interface IP and subnet

### Optional Fields

- **dnsServers**: Array of DNS server IPs

## Testing

1. Build and install the app on a physical Android device (VPN may not work on emulator)
2. Grant VPN permission in Android settings
3. Start VPN with valid configuration
4. Verify traffic routing through VPN
5. Check Logcat for any errors

## Troubleshooting

### libwg.so not found
- Verify library is in `jniLibs/arm64-v8a/` or `jniLibs/armeabi-v7a/`
- Check architecture matches your device
- Ensure library is compiled for Android

### VPN permission denied
- User must grant VPN permission in Android VPN settings
- Check `BIND_VPN_SERVICE` permission in AndroidManifest.xml

### Tunnel fails to start
- Check Logcat for detailed errors
- Verify WireGuard configuration is valid
- Ensure endpoint is reachable
- Check that libwg.so exports required functions

## Next Steps

1. Replace example configuration with your actual WireGuard server details
2. Implement proper error handling
3. Add UI for configuration management
4. Test on multiple devices and Android versions
5. Handle VPN permission requests gracefully

## Files Reference

- `WireGuardExample.tsx` - Example React Native component
- `WIREGUARD_INTEGRATION.md` - Detailed integration guide
- `IMPLEMENTATION_SUMMARY.md` - Complete implementation overview
- `WireGuardModule.d.ts` - TypeScript definitions

## Support

For detailed information, see:
- `WIREGUARD_INTEGRATION.md` - Complete build and integration guide
- `IMPLEMENTATION_SUMMARY.md` - Architecture and implementation details
