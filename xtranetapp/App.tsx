import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import axios from "axios";
import { KeyboardAvoidingView, Platform } from "react-native";
import { NativeModules } from "react-native";
import { registerDevice, getDeviceConfig, connectDeviceVpn, disconnectDeviceVpn, DeviceConfig } from "./DeviceManager";

const { VpnModule } = NativeModules;

// 🔹 CHANGE THIS TO YOUR SERVER URL
const SERVER_URL = "https://anciently-noisome-rosamaria.ngrok-free.dev";

// ---------------- TYPES ----------------
type Device = {
  deviceId?: string;
  deviceName: string;
  ipAddress?: string; // Raspberry Pi uses 'ip', other devices use 'ipAddress'
  ip?: string;
  registeredAt: string;
  vpnConnected?: boolean;
};

type LoginResponse = {
  success: boolean;
};

type StatusResponse = {
  status: "connected" | "disconnected" | "connecting" | "tailscale-connected";
};

// -------------------------------------

export default function App() {
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);
  const [vpnStatus, setVpnStatus] = useState<StatusResponse["status"]>(
    "disconnected"
  );
  const [deviceConfig, setDeviceConfig] = useState<DeviceConfig | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  // ---------------- LOGIN ----------------
  const login = async () => {
  try {
    console.log("Trying login to:", SERVER_URL);

    const res = await axios.post(`${SERVER_URL}/login`, {
      userId,
      password,
    });

    console.log("Login response:", res.data);

    if (res.data.success) {
      setLoggedIn(true);
    } else {
      Alert.alert("Login failed", "Invalid credentials");
    }
  } catch (err: any) {
    console.log("LOGIN ERROR FULL:", err);
    console.log("LOGIN ERROR MESSAGE:", err.message);
    console.log("LOGIN ERROR RESPONSE:", err.response);

    Alert.alert(
      "Login Error",
      err.response?.data?.message || err.message || "Unknown error"
    );
  }
};

  // ---------------- FETCH DEVICES ----------------
  const fetchDevices = async (): Promise<Device[]> => {
    try {
      const res = await axios.get<Device[]>(`${SERVER_URL}/devices`);
      
      let filteredDevices = res.data.filter(d => d.deviceId !== undefined);
      
      // If this device is registered, only show THIS device in the list
      if (deviceConfig) {
        filteredDevices = filteredDevices.filter(d => d.deviceId === deviceConfig.deviceId);
      }

      setDevices(filteredDevices);
      return filteredDevices;
    } catch (err) {
      console.log("Device fetch error", err);
      return [];
    }
  };

  // ---------------- FETCH VPN STATUS ----------------
  const fetchVpnStatus = async (latestDevices?: Device[]) => {
    try {
      const devicesToUse = latestDevices || devices;
      
      // 1. Get global status
      const res = await axios.get<StatusResponse>(
        `${SERVER_URL}/vpn-status`
      );
      
      // 2. If we have a local device registered, check its specific status from the devices list
      if (deviceConfig) {
        const currentDevice = devicesToUse.find(d => d.deviceId === deviceConfig.deviceId);
        if (currentDevice && currentDevice.vpnConnected !== undefined) {
          setVpnStatus(currentDevice.vpnConnected ? "connected" : "disconnected");
          return;
        }
      }

      setVpnStatus(res.data.status);
    } catch {
      setVpnStatus("disconnected");
    }
  };

  // ---------------- REGISTER DEVICE ----------------
  const handleRegisterDevice = async () => {
    setIsRegistering(true);
    try {
      const config = await registerDevice();
      setDeviceConfig(config);
      Alert.alert("Success", `Device registered!\nIP: ${config.ipAddress}`);
    } catch (error: any) {
      Alert.alert("Error", `Failed to register device: ${error.message}`);
    } finally {
      setIsRegistering(false);
    }
  };

  // ---------------- CONNECT VPN ----------------
  const connectVpn = async (deviceName: string) => {
    try {
      // If this is the current device, use device-specific VPN
      if (deviceConfig) {
        // Connect via Android VPN module
        await VpnModule.connectVpn({
          privateKey: deviceConfig.privateKey,
          publicKey: deviceConfig.serverPublicKey,
          endpoint: deviceConfig.endpoint,
          allowedIPs: '0.0.0.0/0',
          localAddress: deviceConfig.ipAddress,
          localPrefix: 24, // Changed from 32 to 24 for VPN subnet compatibility
          dnsServers: ['8.8.8.8']
        });
        
        // Notify server
        await connectDeviceVpn(deviceConfig.deviceId);
        setVpnStatus("connected");
      } else {
        // Legacy: Control other devices
        const res = await axios.post<{ success: boolean }>(
          `${SERVER_URL}/use-internet`,
          { deviceName }
        );
        if (res.data.success) setVpnStatus("connected");
      }
    } catch (error: any) {
      Alert.alert("Error", `Failed to connect VPN: ${error.message}`);
      setVpnStatus("disconnected");
    }
  };

  // ---------------- DISCONNECT VPN ----------------
  const disconnectVpn = async () => {
    try {
      if (deviceConfig) {
        // Disconnect via Android VPN module
        await VpnModule.disconnectVpn();
        
        // Notify server
        await disconnectDeviceVpn(deviceConfig.deviceId);
        setVpnStatus("disconnected");
      } else {
        // Legacy: Control other devices
        const res = await axios.post<{ success: boolean }>(
          `${SERVER_URL}/stop-internet`
        );
        if (res.data.success) setVpnStatus("disconnected");
      }
    } catch (error: any) {
      Alert.alert("Error", `Failed to disconnect VPN: ${error.message}`);
    }
  };

  // ---------------- AUTO REFRESH ----------------
  useEffect(() => {
    if (loggedIn) {
      const refreshData = async () => {
        const latestDevices = await fetchDevices();
        await fetchVpnStatus(latestDevices);
      };

      refreshData();
      
      // Load device config
      getDeviceConfig().then(config => {
        if (config) {
          setDeviceConfig(config);
        }
      });
      
      const timer = setInterval(refreshData, 5000);
      return () => clearInterval(timer);
    }
  }, [loggedIn, devices.length]); // Add devices.length to help with initial sync

  // ---------------- LOGIN UI ----------------
if (!loggedIn) {
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "android" ? undefined : "padding"}
    >
      <View style={{ flex: 1, padding: 20, justifyContent: "center" }}>
        <Text style={{ fontSize: 22, fontWeight: "bold", marginBottom: 15 }}>
          Xtranet
        </Text>

        <TextInput
          style={{
            borderWidth: 1,
            borderColor: "#ccc",
            borderRadius: 8,
            padding: 10,
            marginBottom: 12,
          }}
          placeholder="User ID"
          value={userId}
          onChangeText={setUserId}
        />

        <TextInput
          style={{
            borderWidth: 1,
            borderColor: "#ccc",
            borderRadius: 8,
            padding: 10,
            marginBottom: 12,
          }}
          placeholder="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity
          style={{
            backgroundColor: "blue",
            padding: 15,
            borderRadius: 10,
            marginTop: 10,
          }}
          onPress={login}
        >
          <Text style={{ color: "#fff", textAlign: "center", fontSize: 16 }}>
            Login
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

  // ---------------- DASHBOARD ----------------
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Available Devices</Text>
      
      {deviceConfig && (
        <View style={styles.deviceInfo}>
          <Text style={styles.deviceInfoText}>Your Registered Name: {deviceConfig.deviceName}</Text>
          <Text style={styles.deviceInfoText}>IP: {deviceConfig.ipAddress}</Text>
        </View>
      )}

      {!deviceConfig && (
        <View style={styles.registerContainer}>
          <Text style={styles.registerText}>Register this device as 'raspberrypi'</Text>
          <Button
            title={isRegistering ? "Registering..." : "Register Device"}
            onPress={handleRegisterDevice}
            disabled={isRegistering}
          />
        </View>
      )}

      <FlatList
        data={devices}
        keyExtractor={(item) => item.deviceId || item.deviceName}
        renderItem={({ item }) => {
          // Check if this item is the current device
          const isLocalDevice = deviceConfig && item.deviceId === deviceConfig.deviceId;
          const isConnected = isLocalDevice ? (vpnStatus === "connected") : item.vpnConnected;

          // Only show devices that have a deviceId (registered clients)
          if (!item.deviceId) return null;

          return (
            <View style={styles.deviceItem}>
              <View>
                <Text style={styles.deviceText}>{item.deviceName}</Text>
                <Text style={{fontSize: 12, color: '#666'}}>
                  {item.ipAddress || item.ip} {isLocalDevice ? '(You)' : ''}
                </Text>
              </View>

              {isConnected ? (
                <TouchableOpacity
                  style={styles.disconnectButton}
                  onPress={disconnectVpn}
                >
                  <Text style={styles.buttonText}>Disconnect</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.connectButton}
                  onPress={() => connectVpn(item.deviceName)}
                >
                  <Text style={styles.buttonText}>Connect</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        }}
      />

      <View style={styles.statusRow}>
        <View
          style={[
            styles.statusDot,
            {
              backgroundColor:
                vpnStatus === "connected"
                  ? "green"
                  : vpnStatus === "connecting"
                  ? "orange"
                  : "red",
            },
          ]}
        />
        <Text style={styles.statusText}>Status: {vpnStatus}</Text>
      </View>
    </View>
  );
}

// ---------------- STYLES ----------------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f4f6f8",
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  deviceItem: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  deviceText: {
    fontSize: 16,
    fontWeight: "500",
  },
  connectButton: {
    backgroundColor: "#28a745",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  disconnectButton: {
    backgroundColor: "#dc3545",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
  statusRow: {
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  statusDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 10,
  },
  statusText: {
    fontSize: 16,
  },
  registerContainer: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  registerText: {
    fontSize: 14,
    marginBottom: 10,
    color: "#666",
  },
  deviceInfo: {
    backgroundColor: "#e7f3ff",
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  deviceInfoText: {
    fontSize: 14,
    color: "#333",
    marginBottom: 5,
  },
});

function alert(message: string) {
  Alert.alert("Alert", message);
}