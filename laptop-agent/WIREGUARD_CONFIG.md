# WireGuard Configuration

## Server Configuration (Laptop/Raspberry Pi)

**File:** `wg0.conf`

```ini
[Interface]
PrivateKey = eOf5NQcdF8eJUBrr3hyt/5saKHR/VMjoyYSf2QMw6nE=
Address = 10.0.0.1/24
ListenPort = 51820

PostUp = netsh interface ip set interface "wg0" forwarding=enabled
PostUp = netsh routing ip nat add interface "wg0"
PostDown = netsh routing ip nat delete interface "wg0"

[Peer]
PublicKey = SGCZLJ8IsR+xoK6vuE3NXIiOuaL2SkqzgLUMgFktWCw=
AllowedIPs = 10.0.0.2/32
```

**Key Points:**
- ✅ Interface Address: `10.0.0.1/24`
- ✅ No Endpoint in [Peer] section (server doesn't need endpoint)
- ✅ AllowedIPs for phone: `10.0.0.2/32`
- ✅ IP forwarding and NAT enabled

## Phone Client Configuration

**File:** `phone-client.conf` (template)

```ini
[Interface]
PrivateKey = <PHONE_PRIVATE_KEY_BASE64>
Address = 10.0.0.2/32
DNS = 8.8.8.8

[Peer]
PublicKey = eOf5NQcdF8eJUBrr3hyt/5saKHR/VMjoyYSf2QMw6nE=
Endpoint = <SERVER_PUBLIC_IP>:51820
AllowedIPs = 0.0.0.0/0
PersistentKeepalive = 25
```

**Key Points:**
- ✅ Interface Address: `10.0.0.2/32`
- ✅ DNS: `8.8.8.8`
- ✅ Endpoint: Server PUBLIC IP (not private IP)
- ✅ AllowedIPs: `0.0.0.0/0` (route all traffic)
- ✅ PersistentKeepalive: `25` (keep connection alive)

## Android App Configuration

When calling `VpnModule.connectVpn()` from JavaScript:

```typescript
await VpnModule.connectVpn({
  privateKey: '<PHONE_PRIVATE_KEY_BASE64>',
  publicKey: 'eOf5NQcdF8eJUBrr3hyt/5saKHR/VMjoyYSf2QMw6nE=',
  endpoint: '<SERVER_PUBLIC_IP>:51820',
  allowedIPs: '0.0.0.0/0',
  localAddress: '10.0.0.2',
  localPrefix: 32,
  dnsServers: ['8.8.8.8']
});
```

## Verification Checklist

- [ ] Server config has no Endpoint in [Peer] section
- [ ] Server AllowedIPs = 10.0.0.2/32
- [ ] Phone config has Endpoint with PUBLIC IP
- [ ] Phone AllowedIPs = 0.0.0.0/0
- [ ] Phone PersistentKeepalive = 25
- [ ] Android routes 0.0.0.0/0 and ::/0
- [ ] VPN permission dialog appears
- [ ] Foreground service starts
- [ ] Tunnel handshake succeeds
- [ ] Phone internet routes through server
- [ ] whatismyip.com shows server IP
