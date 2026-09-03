import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Persistence file path
const DATA_FILE = path.join(__dirname, 'devices.json');

// Device registry: deviceId -> deviceConfig
let deviceRegistry = new Map();
let nextIP = 2;
const MAX_IP = 254;

// Load devices from file on startup
function loadDevices() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(data);
      deviceRegistry = new Map(Object.entries(parsed.devices || {}));
      nextIP = parsed.nextIP || 2;
      console.log(`✅ Loaded ${deviceRegistry.size} devices from storage`);
    }
  } catch (err) {
    console.error('❌ Error loading devices:', err.message);
  }
}

// Save devices to file
function saveDevices() {
  try {
    const data = {
      devices: Object.fromEntries(deviceRegistry),
      nextIP: nextIP
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('❌ Error saving devices:', err.message);
  }
}

// Initial load
loadDevices();

const SERVER_PRIVATE_KEY = 'eOf5NQcdF8eJUBrr3hyt/5saKHR/VMjoyYSf2QMw6nE=';

async function generateWireGuardKeys() {
  try {
    const { stdout: privateKey } = await execAsync('wg genkey');
    const { stdout: publicKey } = await execAsync(`echo "${privateKey.trim()}" | wg pubkey`);
    return { privateKey: privateKey.trim(), publicKey: publicKey.trim() };
  } catch (error) {
    return { privateKey: 'DEV_PRIVATE_KEY', publicKey: 'DEV_PUBLIC_KEY' };
  }
}

export async function getOrCreateDevice(deviceId, deviceName) {
  if (deviceRegistry.has(deviceId)) return deviceRegistry.get(deviceId);
  
  const keys = await generateWireGuardKeys();
  const ipAddress = `10.0.0.${nextIP}`;
  nextIP++;
  
  const deviceConfig = { 
    deviceId, 
    deviceName, 
    ipAddress, 
    privateKey: keys.privateKey, 
    publicKey: keys.publicKey, 
    registeredAt: new Date().toISOString(), 
    vpnConnected: false 
  };
  
  deviceRegistry.set(deviceId, deviceConfig);
  saveDevices();
  await updateServerWireGuardConfig();
  return deviceConfig;
}

export function getDeviceConfig(deviceId) { return deviceRegistry.get(deviceId); }
export function getAllDevices() { return Array.from(deviceRegistry.values()); }

export async function updateServerWireGuardConfig() {
  const serverConfigPath = path.join(__dirname, 'wg0.conf'); 
  let config = `[Interface]
PrivateKey = ${SERVER_PRIVATE_KEY}
Address = 10.0.0.1/24
ListenPort = 51820
PostUp = iptables -A FORWARD -i wg0 -j ACCEPT; iptables -t nat -A POSTROUTING -o wlan0 -j MASQUERADE
PostDown = iptables -D FORWARD -i wg0 -j ACCEPT; iptables -t nat -D POSTROUTING -o wlan0 -j MASQUERADE

`;
  for (const device of deviceRegistry.values()) {
    config += `[Peer]\nPublicKey = ${device.publicKey}\nAllowedIPs = ${device.ipAddress}/32\n\n`;
  }
  fs.writeFileSync(serverConfigPath, config);
}

export function setDeviceVpnStatus(deviceId, connected) {
  const device = deviceRegistry.get(deviceId);
  if (device) {
    device.vpnConnected = connected;
    saveDevices();
  }
}
