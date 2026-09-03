# Using Windows NDK in WSL - Setup Guide

## The Issue

When using Windows Android NDK from WSL, there are compatibility challenges because:
- Windows NDK uses `.cmd` batch files (not executable in Linux)
- Go's CGO compiler expects Linux executables
- Path formats differ between Windows and WSL

## Solution Options

### Option 1: Use Correct Path Format (Easiest)

When prompted for NDK path in WSL, use the **WSL format** (not Windows format):

**❌ Wrong:**
```
"C:\Users\Admin\AppData\Local\Android\Sdk\ndk\27.0.12077973"
```

**✅ Correct:**
```
/mnt/c/Users/Admin/AppData/Local/Android/Sdk/ndk/27.0.12077973
```

**Steps:**
1. Convert Windows path `C:\Users\...` to `/mnt/c/Users/...`
2. Replace backslashes `\` with forward slashes `/`
3. Remove quotes
4. No spaces or special characters in the path

### Option 2: Set Environment Variable (Recommended)

Instead of entering the path each time, set it as an environment variable:

```bash
# Add to your ~/.bashrc or ~/.zshrc
export ANDROID_NDK_HOME="/mnt/c/Users/Admin/AppData/Local/Android/Sdk/ndk/27.0.12077973"

# Then reload
source ~/.bashrc  # or source ~/.zshrc
```

### Option 3: Use Linux NDK (Better Compatibility)

Download a Linux version of Android NDK for better WSL compatibility:

```bash
cd ~
wget https://dl.google.com/android/repository/android-ndk-r27c-linux.zip
unzip android-ndk-r27c-linux.zip
export ANDROID_NDK_HOME="$HOME/android-ndk-r27c"
```

**Note:** This requires more disk space but ensures better compatibility.

### Option 4: Use Windows NDK Version 27.1.12297006 (Newer)

You have two NDK versions installed:
- `27.0.12077973` (older)
- `27.1.12297006` (newer - might work better)

Try using the newer one:

```bash
export ANDROID_NDK_HOME="/mnt/c/Users/Admin/AppData/Local/Android/Sdk/ndk/27.1.12297006"
```

## Running the Build Script

After setting the correct path format:

```bash
cd /mnt/e/capstone-xtranet-app/xtranetapp

# If you set ANDROID_NDK_HOME, just run:
./build_libwg.sh

# Otherwise, when prompted, enter:
# /mnt/c/Users/Admin/AppData/Local/Android/Sdk/ndk/27.0.12077973
# (without quotes, using forward slashes)
```

## Common Issues & Solutions

### Issue: "toolchain not found"

**Problem:** Path format is wrong

**Solution:**
- Use WSL format: `/mnt/c/Users/...`
- Remove quotes
- Use forward slashes `/` not backslashes `\`

### Issue: "Windows NDK .cmd files won't execute"

**Problem:** Windows NDK uses `.cmd` batch files that don't run in WSL

**Solutions:**

1. **Use Linux NDK** (Option 3 above) - Recommended
2. **Build on Windows directly** using Windows Go toolchain
3. **Use WSL interop** (complex, not recommended)

### Issue: "CGO_ENABLED=1 fails"

**Problem:** CGO has issues with Windows executables from WSL

**Solution:**
- Use Linux NDK instead
- Or build on Windows directly

## Quick Fix for Your Current Situation

Run these commands:

```bash
# Set the NDK path correctly
export ANDROID_NDK_HOME="/mnt/c/Users/Admin/AppData/Local/Android/Sdk/ndk/27.0.12077973"

# Or try the newer version
export ANDROID_NDK_HOME="/mnt/c/Users/Admin/AppData/Local/Android/Sdk/ndk/27.1.12297006"

# Verify it's set correctly
echo $ANDROID_NDK_HOME
ls "$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/"

# Now run the build script
cd /mnt/e/capstone-xtranet-app/xtranetapp
./build_libwg.sh
```

## Alternative: Build on Windows Directly

If WSL has too many compatibility issues, you can build on Windows:

1. Install Go for Windows: https://golang.org/dl/
2. Use Windows Command Prompt or PowerShell
3. Use the Windows build script: `build_libwg.bat`

However, cross-compilation for Android from Windows is more complex and WSL is generally better.

## Recommended Approach

**For easiest setup:**
1. Use Linux NDK (Option 3)
2. Or ensure you're using the correct WSL path format (Option 1)
3. Set environment variable to avoid typing path each time (Option 2)
