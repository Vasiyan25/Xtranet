# Fix: "Unable to load script" Metro Bundler Error

## Quick Fix Steps

### Step 1: Start Metro Bundler

Open a terminal in your project directory and run:

```bash
cd xtranetapp
npm start
```

Or:

```bash
yarn start
```

**Keep this terminal open!** Metro needs to keep running.

You should see:
```
┌──────────────────────────────────────────────────────────────────────────────┐
│                                                                              │
│  Metro is running on port 8081                                              │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Step 2: Connect Your Device

#### If using USB (Physical Device):

Run this command in a **new terminal** (keep Metro running in the first terminal):

```bash
adb reverse tcp:8081 tcp:8081
```

This forwards port 8081 from your device to your computer.

**Verify device is connected:**
```bash
adb devices
```

Should show your device listed.

#### If using Emulator:

Emulator usually connects automatically. Just make sure:
- Emulator is running
- Metro bundler is running on your computer
- Both are on the same network (they should be by default)

#### If using Wi-Fi (Physical Device):

1. Find your computer's IP address:
   ```bash
   # Windows
   ipconfig
   # Look for IPv4 Address (e.g., 192.168.1.100)
   
   # Linux/Mac
   ifconfig
   # or
   ip addr show
   ```

2. Shake your device or press `Ctrl+M` (Android) to open Dev Menu
3. Go to "Settings" → "Debug server host & port for device"
4. Enter: `YOUR_COMPUTER_IP:8081` (e.g., `192.168.1.100:8081`)

### Step 3: Reload the App

#### Option A: Press Reload Button
On your device, press the **"RELOAD (R, R)"** button shown in the error screen.

#### Option B: Use Keyboard Shortcuts
- **Android Emulator:** Press `R` twice quickly
- **Physical Device:** Shake device → Tap "Reload"

#### Option C: Use ADB Command
```bash
adb shell input keyevent 82  # Opens Dev Menu
# Then tap Reload, or:
adb shell input text "RR"     # Sends double R for reload
```

### Step 4: Verify Connection

After reloading, you should see Metro bundler activity in the terminal where it's running. It should show bundle requests.

## Common Issues & Solutions

### Issue: "Metro bundler is already running"

**Solution:**
```bash
# Kill existing Metro process
npx react-native start --reset-cache

# Or find and kill the process
# Windows:
netstat -ano | findstr :8081
taskkill /PID <PID_NUMBER> /F

# Linux/Mac:
lsof -ti:8081 | xargs kill -9
```

### Issue: "Port 8081 is already in use"

**Solution:**
```bash
# Use a different port
npx react-native start --port 8082

# Then set device to use port 8082:
adb reverse tcp:8082 tcp:8082
```

### Issue: "ADB reverse command fails"

**Solution:**
1. Make sure ADB is installed and in PATH
2. Verify device is connected: `adb devices`
3. Try restarting ADB server:
   ```bash
   adb kill-server
   adb start-server
   adb devices
   adb reverse tcp:8081 tcp:8081
   ```

### Issue: "Device can't connect over Wi-Fi"

**Solution:**
1. Make sure device and computer are on the same Wi-Fi network
2. Check firewall isn't blocking port 8081
3. Try USB connection instead (more reliable)

### Issue: "Metro bundler keeps crashing"

**Solution:**
```bash
# Clear Metro cache and restart
cd xtranetapp
rm -rf node_modules
npm install
npm start -- --reset-cache
```

## Quick Command Reference

```bash
# Terminal 1: Start Metro
cd xtranetapp
npm start

# Terminal 2: Run Android app (in a separate terminal)
cd xtranetapp
npm run android

# Terminal 2: Setup USB reverse proxy (if using USB device)
adb reverse tcp:8081 tcp:8081

# Terminal 2: Check connected devices
adb devices

# Terminal 2: Reload app
adb shell input keyevent 82  # Open dev menu
```

## Expected Flow

1. ✅ Start Metro bundler (`npm start`)
2. ✅ Connect device/emulator
3. ✅ Run app (`npm run android` or build from Android Studio)
4. ✅ App connects to Metro and loads JavaScript bundle
5. ✅ App runs successfully

## Still Having Issues?

1. **Check Metro is actually running:**
   - Open browser: http://localhost:8081/status
   - Should show: `{"status":"packager-status:running"}`

2. **Check app is trying to connect:**
   - Look at Metro terminal for connection attempts
   - Should see requests like: `GET /index.bundle?...`

3. **Verify build is in DEBUG mode:**
   - Release builds don't use Metro
   - Make sure you're running debug build

4. **Check network configuration:**
   - Firewall settings
   - Antivirus blocking port 8081
   - VPN interfering with connection

## Alternative: Build Release Bundle

If Metro keeps causing issues, you can build a release bundle:

```bash
cd xtranetapp/android
./gradlew assembleRelease

# This creates a standalone APK with bundled JavaScript
# But you lose hot-reload and fast refresh
```
