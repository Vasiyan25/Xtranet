# Multi-Device VPN Fix

## Problem
- All devices were using the same WireGuard keys and IP address (10.0.0.2)
- When one device connected/disconnected, all devices were affected
- Internet routing wasn't working properly

## Solution

### 1. Device Registry System
Created `control-server/device-registry.js`:
- Each device gets unique WireGuard keys
- Each device gets unique IP address (10.0.0.2, 10.0.0.3, etc.)
- Server config automatically updated with all device peers

### 2. Device Registration API
Added endpoints to `control-server/server.js`:
- `POST /register-device` - Register device and get unique config
- `GET /device-config/:deviceId` - Get device-specific VPN config
- `POST /use-internet` - Connect VPN for specific device
- `POST /stop-internet` - Disconnect VPN for specific device

### 3. Android App Updates
Created `xtranetapp/DeviceManager.ts`:
- Generates unique device ID
- Registers device with server
- Gets device-specific WireGuard config
- Caches config locally

Updated `xtranetapp/App.tsx`:
- Registers device on first launch
- Uses device-specific VPN config
- Per-device VPN control

## How It Works

### Device Registration Flow
1. App launches → Generates unique device ID
2. App calls `POST /register-device` with deviceId and deviceName
3. Server generates unique WireGuard keys for device
4. Server assigns unique IP address (10.0.0.2, 10.0.0.3, etc.)
5. Server updates `wg0.conf` with new peer entry
6. Server returns device config to app
7. App caches config locally

### VPN Connection Flow
1. User taps "Connect" → App calls `VpnModule.connectVpn()` with device-specific config
2. Android VPN permission dialog appears
3. VPN connects using device's unique keys and IP
4. App notifies server: `POST /use-internet` with deviceId
5. Server tracks device VPN status

### VPN Disconnection Flow
1. User taps "Disconnect" → App calls `VpnModule.disconnectVpn()`
2. VPN disconnects
3. App notifies server: `POST /stop-internet` with deviceId
4. Server updates device VPN status

## Server WireGuard Config Structure

After devices register, `laptop-agent/wg0.conf` looks like:

```ini
[Interface]
PrivateKey = eOf5NQcdF8eJUBrr3hyt/5saKHR/VMjoyYSf2QMw6nE=
Address = 10.0.0.1/24
ListenPort = 51820

PostUp = netsh interface ip set interface "wg0" forwarding=enabled
PostUp = netsh routing ip nat add interface "wg0"
PostDown = netsh routing ip nat delete interface "wg0"

[Peer]
PublicKey = <DEVICE1_PUBLIC_KEY>
AllowedIPs = 10.0.0.2/32

[Peer]
PublicKey = <DEVICE2_PUBLIC_KEY>
AllowedIPs = 10.0.0.3/32

[Peer]
PublicKey = <DEVICE3_PUBLIC_KEY>
AllowedIPs = 10.0.0.4/32
```

## Internet Routing Fix

### Server Side
- IP forwarding enabled: `netsh interface ip set interface "wg0" forwarding=enabled`
- NAT enabled: `netsh routing ip nat add interface "wg0"`
- Each device has unique IP and peer entry

### Client Side
- Each device uses its unique IP address
- Routes all traffic: `0.0.0.0/0` and `::/0`
- DNS: `8.8.8.8`

## Testing

1. **Register Multiple Devices:**
   - Install app on Device 1 → Register → Gets IP 10.0.0.2
   - Install app on Device 2 → Register → Gets IP 10.0.0.3
   - Install app on Device 3 → Register → Gets IP 10.0.0.4

2. **Test Independent Connection:**
   - Connect Device 1 → Only Device 1 connects
   - Connect Device 2 → Only Device 2 connects
   - Disconnect Device 1 → Only Device 1 disconnects

3. **Test Internet Routing:**
   - Connect Device 1
   - Visit whatismyip.com → Should show server IP
   - Disconnect Device 1
   - Visit whatismyip.com → Should show Device 1's original IP

## Installation Steps

1. **Install AsyncStorage:**
   ```bash
   cd xtranetapp
   npm install @react-native-async-storage/async-storage
   ```

2. **Update Server:**
   - Server code already updated
   - Restart control server

3. **Rebuild Android App:**
   ```bash
   cd xtranetapp/android
   ./gradlew clean assembleDebug
   ```

4. **Test:**
   - Install app on multiple devices
   - Register each device
   - Test independent VPN connections
   - Verify internet routing

## Notes

- Device config is cached locally (AsyncStorage)
- Server config (`wg0.conf`) is automatically updated when devices register
- Each device must reload WireGuard service after new peer is added (manual or automated)
- Device IDs are persistent (stored in AsyncStorage)
- IP addresses are assigned sequentially (10.0.0.2, 10.0.0.3, etc.)
