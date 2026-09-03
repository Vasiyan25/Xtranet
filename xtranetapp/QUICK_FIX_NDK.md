# Quick Fix: NDK Path Issue

## Problem
You entered: `"C:\Users\Admin\AppData\Local\Android\Sdk\ndk\27.0.12077973"`
But got error: `toolchain not found at: "C:UsersAdminAppData..."`

## Solution

### Method 1: Use Correct WSL Path Format (Quick Fix)

Run these commands in WSL:

```bash
# Set NDK path using WSL format (no quotes, forward slashes, /mnt/c prefix)
export ANDROID_NDK_HOME="/mnt/c/Users/Admin/AppData/Local/Android/Sdk/ndk/27.0.12077973"

# Verify it works
ls "$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/"

# Should show: windows-x86_64
```

### Method 2: Let Script Auto-Convert (Easier)

The updated script should now auto-convert Windows paths. Just enter:

```
C:\Users\Admin\AppData\Local\Android\Sdk\ndk\27.0.12077973
```

(Without quotes, or the script will try to handle it)

### Method 3: Use Newer NDK Version

You have two NDK versions. Try the newer one:

```bash
export ANDROID_NDK_HOME="/mnt/c/Users/Admin/AppData/Local/Android/Sdk/ndk/27.1.12297006"
```

## Run Build Again

After setting the path correctly:

```bash
cd /mnt/e/capstone-xtranet-app/xtranetapp
./build_libwg.sh
```

When prompted, enter (using WSL format):
```
/mnt/c/Users/Admin/AppData/Local/Android/Sdk/ndk/27.0.12077973
```

Or just press Enter if you already set `ANDROID_NDK_HOME`.

## Important Notes

⚠️ **Windows NDK Compatibility:** 
- Windows NDK uses `.cmd` files which may not work perfectly in WSL
- If build fails, consider using Linux NDK or building on Windows directly

✅ **Path Format Rules:**
- Use forward slashes `/` not backslashes `\`
- Use `/mnt/c/` prefix for C: drive
- No quotes needed
- No spaces in path (if your username has spaces, you may need to escape or quote differently)

## Test Path

Test if your path is correct:

```bash
export ANDROID_NDK_HOME="/mnt/c/Users/Admin/AppData/Local/Android/Sdk/ndk/27.0.12077973"
ls "$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/"
```

Should show: `windows-x86_64`
