import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Device storage (in production, use a database)
const devices = new Map();

// IP address pool (10.0.0.2 to 10.0.0.254)
let nextIP = 2;
const MAX_IP = 254;

/**
 * Generate WireGuard keys for a device
 */
async function generateWireGuardKeys() {
  try {
    // Generate private key
    const { stdout: privateKey } = await execAsync('wg genkey');
    
    // Generate public key from private key
    const { stdout: publicKey } = await execAsync(`echo "${privateKey.trim()}" | wg pubkey`);
    
    return {
      privateKey: privateKey.trim(),
      publicKey: publicKey.trim()
    };
  } catch (error) {
    console.error('Error generating WireGuard keys:', error);
    throw error;
  }
}

/**
 * Register a new device and assign WireGuard configuration
 */
async function registerDevice(deviceName, deviceId) {
  // Check if device already exists
  if (devices.has(deviceId)) {
    return devices.get(deviceId);
  }
  
  // Generate keys
  const keys = await generateWireGuardKeys();
  
  // Assign IP address
  const ipAddress = `10.0.0.${nextIP}`;
  nextIP++;
  
  if (nextIP > MAX_IP) {
    throw new Error('IP address pool exhausted');
  }
  
  // Create device config
  const deviceConfig = {
    deviceId,
    deviceName,
    ipAddress,
    privateKey: keys.privateKey,
    publicKey: keys.publicKey,
    registeredAt: new Date().toISOString(),
    vpnEnabled: false
  };
  
  devices.set(deviceId, deviceConfig);
  
  // Update server WireGuard config
  await updateServerConfig();
  
  return deviceConfig;
}

/**
 * Get device configuration
 */
function getDeviceConfig(deviceId) {
  return devices.get(deviceId);
}

/**
 * Get all devices
 */
function getAllDevices() {
  return Array.from(devices.values());
}

/**
 * Update server WireGuard configuration file
 */
async function updateServerConfig() {
  const serverConfigPath = path.join(__dirname, '../laptop-agent/wg0.conf');
  
  let config = `[Interface]
PrivateKey = eOf5NQcdF8eJUBrr3hyt/5saKHR/VMjoyYSf2QMw6nE=
Address = 10.0.0.1/24
ListenPort = 51820

PostUp = netsh interface ip set interface "wg0" forwarding=enabled
PostUp = netsh routing ip nat add interface "wg0"
PostDown = netsh routing ip nat delete interface "wg0"

`;

  // Add peer entry for each registered device
  for (const device of devices.values()) {
    config += `[Peer]
PublicKey = ${device.publicKey}
AllowedIPs = ${device.ipAddress}/32

`;
  }
  
  // Write updated config
  fs.writeFileSync(serverConfigPath, config);
  
  // Reload WireGuard service (Windows)
  try {
    await execAsync('wg-quick down wg0');
    await execAsync('wg-quick up wg0');
  } catch (error) {
    console.warn('Could not reload WireGuard config:', error.message);
  }
}

/**
 * Enable VPN for specific device
 */
async function enableDeviceVpn(deviceId) {
  const device = devices.get(deviceId);
  if (!device) {
    throw new Error('Device not found');
  }
  
  device.vpnEnabled = true;
  await updateServerConfig();
  
  return device;
}

/**
 * Disable VPN for specific device
 */
async function disableDeviceVpn(deviceId) {
  const device = devices.get(deviceId);
  if (!device) {
    throw new Error('Device not found');
  }
  
  device.vpnEnabled = false;
  await updateServerConfig();
  
  return device;
}

export {
  registerDevice,
  getDeviceConfig,
  getAllDevices,
  enableDeviceVpn,
  disableDeviceVpn,
  updateServerConfig
};
