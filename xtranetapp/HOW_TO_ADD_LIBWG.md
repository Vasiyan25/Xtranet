# How to Add libwg.so - Simple Guide

## 📍 Where to Place libwg.so

Place `libwg.so` files in these directories:

```
xtranetapp/android/app/src/main/jniLibs/
├── arm64-v8a/
│   └── libwg.so          ← Place ARM64 library here
└── armeabi-v7a/
    └── libwg.so          ← Place ARMv7 library here
```

**✅ Directories are already created for you!**

## 🚀 Three Methods (Choose One)

### Method 1: Extract from WireGuard Android APK (Easiest - Recommended)

**Best for:** Quick setup without building

1. **Download WireGuard Android APK:**
   - From: https://github.com/WireGuard/wireguard-android/releases
   - Or extract from device if you have the app installed

2. **Extract libwg.so from APK:**
   
   **On Windows (PowerShell):**
   ```powershell
   # Extract APK (it's just a ZIP file)
   Expand-Archive -Path wireguard-android.apk -DestinationPath wireguard_extracted
   
   # Copy libraries
   Copy-Item "wireguard_extracted\lib\arm64-v8a\libwg.so" "xtranetapp\android\app\src\main\jniLibs\arm64-v8a\libwg.so"
   Copy-Item "wireguard_extracted\lib\armeabi-v7a\libwg.so" "xtranetapp\android\app\src\main\jniLibs\armeabi-v7a\libwg.so"
   ```
   
   **On Linux/WSL:**
   ```bash
   # Extract APK
   unzip wireguard-android.apk -d wireguard_extracted
   
   # Copy libraries
   cp wireguard_extracted/lib/arm64-v8a/libwg.so xtranetapp/android/app/src/main/jniLibs/arm64-v8a/
   cp wireguard_extracted/lib/armeabi-v7a/libwg.so xtranetapp/android/app/src/main/jniLibs/armeabi-v7a/
   ```

3. **Done!** Verify files exist:
   ```powershell
   Test-Path "xtranetapp\android\app\src\main\jniLibs\arm64-v8a\libwg.so"
   Test-Path "xtranetapp\android\app\src\main\jniLibs\armeabi-v7a\libwg.so"
   ```

**⚠️ Note:** Pre-built libraries may not export the exact functions your code expects. You might need to adjust function names or use a compatibility layer.

### Method 2: Use Build Script (Linux/WSL - Recommended for Building)

**Best for:** Building from source with full control

1. **Install prerequisites (if using WSL):**
   ```bash
   wsl
   sudo apt update
   sudo apt install golang-go git build-essential
   ```

2. **Set Android NDK path:**
   ```bash
   export ANDROID_NDK_HOME=/mnt/c/Users/YourUsername/AppData/Local/Android/Sdk/ndk/27.1.12297006
   # Adjust path to your NDK installation
   ```

3. **Run the build script:**
   ```bash
   cd /mnt/e/capstone-xtranet-app/xtranetapp
   chmod +x build_libwg.sh
   ./build_libwg.sh
   ```

   The script will:
   - Clone wireguard-go (if needed)
   - Build for ARM64 and ARMv7
   - Copy libraries to correct directories

**⚠️ Important:** You need to create a Go wrapper file that exports the required C functions. See `BUILD_LIBWG.md` for details.

### Method 3: Manual Build (For Advanced Users)

See `BUILD_LIBWG.md` for detailed step-by-step instructions.

## ✅ Quick Verification

After adding `libwg.so`, verify:

### 1. Check Files Exist

**Windows (PowerShell):**
```powershell
cd xtranetapp
Test-Path "android\app\src\main\jniLibs\arm64-v8a\libwg.so"
Test-Path "android\app\src\main\jniLibs\armeabi-v7a\libwg.so"
```

**Linux/WSL:**
```bash
ls -lh xtranetapp/android/app/src/main/jniLibs/arm64-v8a/libwg.so
ls -lh xtranetapp/android/app/src/main/jniLibs/armeabi-v7a/libwg.so
```

### 2. Build Android App

```bash
cd xtranetapp/android
./gradlew clean
./gradlew assembleDebug
```

If build succeeds without errors, `libwg.so` is included!

### 3. Check Logcat (After Installing)

```bash
adb logcat | grep -i wireguard
```

You should see logs from WireGuard module (no "library not found" errors).

## 🐛 Common Issues & Solutions

### ❌ "library libwg.so not found"

**Solution:**
- ✅ Verify files are in `jniLibs/arm64-v8a/` and `jniLibs/armeabi-v7a/`
- ✅ Check filename is exactly `libwg.so` (case-sensitive)
- ✅ Rebuild app: `./gradlew clean build`

### ❌ "undefined symbol" errors

**Solution:**
- ✅ The library doesn't export required functions (wgNew, wgSetConfig, etc.)
- ✅ You need to build with a wrapper that exports these functions
- ✅ See `BUILD_LIBWG.md` for wrapper example

### ❌ Wrong architecture errors

**Solution:**
- ✅ Ensure ARM64 library is for arm64-v8a
- ✅ Ensure ARMv7 library is for armeabi-v7a
- ✅ Check with: `file libwg.so` (on Linux)

## 📋 Summary Checklist

- [ ] Choose a method (Extract/Manual/Build Script)
- [ ] Place `libwg.so` in `jniLibs/arm64-v8a/`
- [ ] Place `libwg.so` in `jniLibs/armeabi-v7a/`
- [ ] Verify files exist
- [ ] Build Android app successfully
- [ ] Test on device (emulator may not support VPN)

## 🎯 Recommended Approach

**For beginners:** Use Method 1 (Extract from APK) - fastest and easiest

**For developers:** Use Method 2 (Build Script with WSL) - full control and proper integration

**For production:** Build from source with proper wrapper implementation - most reliable

## 📚 More Information

- **Detailed Build Guide:** `BUILD_LIBWG.md`
- **Quick Add Guide:** `QUICK_ADD_LIBWG.md`
- **Full Integration:** `WIREGUARD_INTEGRATION.md`
- **Status Check:** `CURRENT_STATUS.md`
