import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const SERVER_URL = 'https://anciently-noisome-rosamaria.ngrok-free.dev';
const DEVICE_ID_KEY = '@device_id';
const DEVICE_CONFIG_KEY = '@device_config';

export interface DeviceConfig {
  deviceId: string;
  deviceName: string;
  ipAddress: string;
  privateKey: string;
  publicKey: string;
  serverPublicKey: string;
  endpoint: string;
}

/**
 * Get or generate unique device ID
 */
async function getDeviceId(): Promise<string> {
  try {
    let deviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);
    
    if (!deviceId) {
      // Generate unique device ID
      deviceId = `${Platform.OS}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);
    }
    
    return deviceId;
  } catch (error) {
    console.error('Error getting device ID:', error);
    // Fallback device ID
    return `${Platform.OS}-fallback-${Date.now()}`;
  }
}

/**
 * Get device name
 */
function getDeviceName(): string {
  return "raspberrypi";
}

/**
 * Register device with server and get WireGuard configuration
 */
export async function registerDevice(): Promise<DeviceConfig> {
  try {
    // Check if config already exists
    const cachedConfig = await AsyncStorage.getItem(DEVICE_CONFIG_KEY);
    if (cachedConfig) {
      return JSON.parse(cachedConfig);
    }
    
    const deviceId = await getDeviceId();
    const deviceName = getDeviceName();
    
    // Register device with server
    const registerResponse = await axios.post(`${SERVER_URL}/register-device`, {
      deviceId,
      deviceName
    });
    
    if (!registerResponse.data.success) {
      throw new Error('Failed to register device');
    }
    
    const device = registerResponse.data.device;
    
    // Get VPN configuration
    const configResponse = await axios.get(`${SERVER_URL}/device-config/${deviceId}`);
    
    if (!configResponse.data.success) {
      throw new Error('Failed to get device config');
    }
    
    const config: DeviceConfig = {
      deviceId: device.deviceId,
      deviceName: device.deviceName,
      ipAddress: device.ipAddress,
      privateKey: configResponse.data.config.privateKey,
      publicKey: configResponse.data.config.publicKey,
      serverPublicKey: configResponse.data.config.serverPublicKey,
      endpoint: configResponse.data.config.endpoint
    };
    
    // Cache config
    await AsyncStorage.setItem(DEVICE_CONFIG_KEY, JSON.stringify(config));
    
    return config;
  } catch (error) {
    console.error('Error registering device:', error);
    throw error;
  }
}

/**
 * Get cached device configuration
 */
export async function getDeviceConfig(): Promise<DeviceConfig | null> {
  try {
    const cachedConfig = await AsyncStorage.getItem(DEVICE_CONFIG_KEY);
    if (cachedConfig) {
      return JSON.parse(cachedConfig);
    }
    return null;
  } catch (error) {
    console.error('Error getting device config:', error);
    return null;
  }
}

/**
 * Connect VPN for this device
 */
export async function connectDeviceVpn(deviceId: string): Promise<boolean> {
  try {
    const response = await axios.post(`${SERVER_URL}/use-internet`, { deviceId });
    return response.data.success;
  } catch (error) {
    console.error('Error connecting device VPN:', error);
    return false;
  }
}

/**
 * Disconnect VPN for this device
 */
export async function disconnectDeviceVpn(deviceId: string): Promise<boolean> {
  try {
    const response = await axios.post(`${SERVER_URL}/stop-internet`, { deviceId });
    return response.data.success;
  } catch (error) {
    console.error('Error disconnecting device VPN:', error);
    return false;
  }
}
