# Quick Guide: How to Add libwg.so

This is a simplified guide for adding `libwg.so` to your project. Choose the method that works best for you.

## 🚀 Quick Summary

**Goal:** Place `libwg.so` files in:
```
xtranetapp/android/app/src/main/jniLibs/
├── arm64-v8a/libwg.so
└── armeabi-v7a/libwg.so
```

## Method 1: Use Pre-built Library (Easiest - No Building)

### Option A: Extract from WireGuard Android App

1. **Download WireGuard APK:**
   - From GitHub releases: https://github.com/WireGuard/wireguard-android/releases
   - Or use APK from Play Store (extract from device)

2. **Extract the APK:**
   ```bash
   # On Linux/WSL
   unzip wireguard-android-*.apk -d wireguard_extracted
   
   # On Windows
   # Use 7-Zip or rename .apk to .zip and extract
   ```

3. **Find and Copy libwg.so:**
   ```bash
   # On Linux/WSL
   cp wireguard_extracted/lib/arm64-v8a/libwg.so xtranetapp/android/app/src/main/jniLibs/arm64-v8a/
   cp wireguard_extracted/lib/armeabi-v7a/libwg.so xtranetapp/android/app/src/main/jniLibs/armeabi-v7a/
   
   # On Windows (PowerShell)
   Copy-Item "wireguard_extracted\lib\arm64-v8a\libwg.so" "xtranetapp\android\app\src\main\jniLibs\arm64-v8a\libwg.so"
   Copy-Item "wireguard_extracted\lib\armeabi-v7a\libwg.so" "xtranetapp\android\app\src\main\jniLibs\armeabi-v7a\libwg.so"
   ```

4. **Create directories if they don't exist:**
   ```bash
   mkdir -p xtranetapp/android/app/src/main/jniLibs/arm64-v8a
   mkdir -p xtranetapp/android/app/src/main/jniLibs/armeabi-v7a
   ```

**Note:** Pre-built libraries may not export the exact C functions your code expects. You may need to adjust function names in your code.

### Option B: Use WireGuard-Android Repository

1. **Clone wireguard-android:**
   ```bash
   git clone --recurse-submodules https://github.com/WireGuard/wireguard-android
   cd wireguard-android
   ```

2. **Build the project (Android Studio)**
   - Open in Android Studio
   - Build the app
   - Extract `libwg.so` from the built APK

## Method 2: Build from Source (More Control)

### Step 1: Install Prerequisites

**On Windows (WSL recommended):**
```bash
wsl
sudo apt update
sudo apt install golang-go git build-essential
```

**On Linux:**
```bash
sudo apt install golang-go git build-essential
```

### Step 2: Set Up Android NDK

```bash
# Set NDK path (adjust to your installation)
export ANDROID_NDK_HOME=/path/to/android/ndk/27.1.12297006
# Windows with Android Studio default:
# export ANDROID_NDK_HOME=/mnt/c/Users/$USER/AppData/Local/Android/Sdk/ndk/27.1.12297006

export PATH=$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64/bin:$PATH
```

### Step 3: Clone wireguard-go

```bash
git clone https://git.zx2c4.com/wireguard-go
cd wireguard-go
```

### Step 4: Create Wrapper File

You need to create a wrapper that exports C functions. See `BUILD_LIBWG.md` for a complete example, or use the template at `xtranetapp/android/app/src/main/go/wireguard_wrapper.go` as a starting point.

**Critical:** The wrapper must export these functions:
- `wgNew()` → `long long`
- `wgSetConfig(handle, ifname, private_key, public_key, endpoint, allowed_ips, fd)` → `int`
- `wgTurnOn(handle, ifname)` → `int`
- `wgTurnOff(handle, ifname)` → `int`
- `wgClose(handle)` → `void`

### Step 5: Build for Both Architectures

**Using the provided script (Linux/WSL):**
```bash
cd /path/to/capstone-xtranet-app/xtranetapp
chmod +x build_libwg.sh
./build_libwg.sh
```

**Manual build:**

**For ARM64:**
```bash
export GOOS=android GOARCH=arm64 CGO_ENABLED=1
export CC=aarch64-linux-android21-clang
go build -buildmode=c-shared -o libwg_arm64.so -ldflags="-s -w" .

mkdir -p ../android/app/src/main/jniLibs/arm64-v8a
cp libwg_arm64.so ../android/app/src/main/jniLibs/arm64-v8a/libwg.so
```

**For ARMv7:**
```bash
export GOOS=android GOARCH=arm GOARM=7 CGO_ENABLED=1
export CC=armv7a-linux-androideabi21-clang
go build -buildmode=c-shared -o libwg_armv7.so -ldflags="-s -w" .

mkdir -p ../android/app/src/main/jniLibs/armeabi-v7a
cp libwg_armv7.so ../android/app/src/main/jniLibs/armeabi-v7a/libwg.so
```

## Method 3: Use Build Scripts

### On Windows:

1. **Edit `build_libwg.bat`:**
   - Set `ANDROID_NDK_HOME` path
   - Or set environment variable

2. **Run the script:**
   ```cmd
   cd xtranetapp
   build_libwg.bat
   ```

**Note:** Windows builds are complex. WSL is strongly recommended.

### On Linux/WSL:

1. **Make script executable:**
   ```bash
   cd xtranetapp
   chmod +x build_libwg.sh
   ```

2. **Set environment variables:**
   ```bash
   export ANDROID_NDK_HOME=/path/to/ndk
   ```

3. **Run the script:**
   ```bash
   ./build_libwg.sh
   ```

## ✅ Verification

After adding `libwg.so`, verify:

### 1. Check Files Exist

```bash
# On Linux/WSL
ls -lh xtranetapp/android/app/src/main/jniLibs/arm64-v8a/libwg.so
ls -lh xtranetapp/android/app/src/main/jniLibs/armeabi-v7a/libwg.so

# On Windows (PowerShell)
Test-Path "xtranetapp\android\app\src\main\jniLibs\arm64-v8a\libwg.so"
Test-Path "xtranetapp\android\app\src\main\jniLibs\armeabi-v7a\libwg.so"
```

### 2. Check Library Architecture (Linux only)

```bash
file xtranetapp/android/app/src/main/jniLibs/arm64-v8a/libwg.so
# Should show: "ELF 64-bit LSB shared object, ARM aarch64"

file xtranetapp/android/app/src/main/jniLibs/armeabi-v7a/libwg.so
# Should show: "ELF 32-bit LSB shared object, ARM"
```

### 3. Check Exported Functions (Linux only)

```bash
nm -D libwg.so | grep -E "wgNew|wgSetConfig|wgTurnOn|wgTurnOff|wgClose"
```

This should show the exported functions.

### 4. Build Android App

```bash
cd xtranetapp/android
./gradlew clean
./gradlew assembleDebug
```

If build succeeds, `libwg.so` is included in the APK.

### 5. Test on Device

```bash
adb install app/build/outputs/apk/debug/app-debug.apk
adb logcat | grep -i wireguard
```

## 🐛 Troubleshooting

### Issue: "library libwg.so not found"

**Solutions:**
- ✅ Verify files are in correct location: `jniLibs/arm64-v8a/libwg.so`
- ✅ Check filename is exactly `libwg.so` (not `libwg_arm64.so`)
- ✅ Rebuild app: `./gradlew clean build`
- ✅ Check file permissions (Linux)

### Issue: "undefined symbol" errors

**Solutions:**
- ✅ Check library exports required functions
- ✅ Verify function names match exactly (case-sensitive)
- ✅ Rebuild library with correct exports

### Issue: Wrong architecture

**Solutions:**
- ✅ Build for correct architecture (arm64-v8a vs armeabi-v7a)
- ✅ Verify with `file libwg.so`
- ✅ Ensure device architecture matches

### Issue: Build fails on Windows

**Solutions:**
- ✅ Use WSL (recommended)
- ✅ Install MinGW or use Docker
- ✅ Use pre-built library instead

## 📝 Next Steps

After successfully adding `libwg.so`:

1. ✅ Verify library loads without errors
2. ✅ Test VPN functionality with valid config
3. ✅ Handle errors gracefully
4. ✅ Test on physical Android device (emulator may not support VPN)

## 📚 Additional Resources

- **Detailed Build Guide:** See `BUILD_LIBWG.md`
- **Full Integration Guide:** See `WIREGUARD_INTEGRATION.md`
- **WireGuard Go:** https://git.zx2c4.com/wireguard-go
- **WireGuard Android:** https://github.com/WireGuard/wireguard-android
