/**
 * Example usage of VpnModule in React Native
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Button,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { NativeModules } from 'react-native';

const { VpnModule } = NativeModules;

interface VpnConfig {
  privateKey: string;
  publicKey: string;
  endpoint: string;
  allowedIPs: string;
  localAddress: string;
  localPrefix?: number;
  dnsServers?: string[];
}

const VpnModuleExample: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  // Example VPN configuration
  // Replace with your actual WireGuard server configuration
  const vpnConfig: VpnConfig = {
    privateKey: 'YOUR_PRIVATE_KEY_BASE64',  // Replace with your Base64 private key
    publicKey: 'PEER_PUBLIC_KEY_BASE64',     // Replace with peer's public key
    endpoint: '192.168.1.100:51820',        // Replace with your WireGuard server endpoint
    allowedIPs: '0.0.0.0/0',                // Route all traffic through VPN
    localAddress: '10.0.0.2',               // VPN interface IP
    localPrefix: 32,                        // Optional: subnet prefix (default: 32)
    dnsServers: ['8.8.8.8', '1.1.1.1'],     // Optional: DNS servers
  };

  useEffect(() => {
    // Check VPN status on component mount
    checkStatus();
    
    // Poll status every 5 seconds
    const interval = setInterval(() => {
      checkStatus();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const checkStatus = async () => {
    try {
      if (VpnModule) {
        const status = await VpnModule.getStatus();
        setIsConnected(status.connected || status.running);
      }
    } catch (error) {
      console.error('Failed to get VPN status:', error);
    }
  };

  const handleConnect = async () => {
    if (isConnected) {
      Alert.alert('Already Connected', 'VPN is already running');
      return;
    }

    setIsConnecting(true);

    try {
      // Validate configuration
      if (!vpnConfig.privateKey || !vpnConfig.publicKey || 
          !vpnConfig.endpoint || !vpnConfig.localAddress) {
        Alert.alert('Invalid Configuration', 'Please provide all required VPN configuration values');
        setIsConnecting(false);
        return;
      }

      // Connect VPN
      // This will trigger VPN permission popup if not already granted
      if (VpnModule) {
        await VpnModule.connectVpn(vpnConfig);
        
        // Wait a moment for connection to establish
        setTimeout(() => {
          checkStatus();
          setIsConnecting(false);
        }, 1000);
      } else {
        Alert.alert('Error', 'VpnModule is not available');
        setIsConnecting(false);
      }
    } catch (error: any) {
      console.error('Error connecting VPN:', error);
      Alert.alert(
        'Connection Error',
        `Failed to connect VPN: ${error.message || 'Unknown error'}\n\nMake sure:\n1. VPN permission is granted\n2. Configuration is valid\n3. Server is reachable`
      );
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!isConnected) {
      Alert.alert('Not Connected', 'VPN is not running');
      return;
    }

    try {
      if (VpnModule) {
        await VpnModule.disconnectVpn();
        setIsConnected(false);
        Alert.alert('Success', 'VPN disconnected');
      } else {
        Alert.alert('Error', 'VpnModule is not available');
      }
    } catch (error: any) {
      console.error('Error disconnecting VPN:', error);
      Alert.alert('Error', `Failed to disconnect VPN: ${error.message || 'Unknown error'}`);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>VPN Connection</Text>
      
      <View style={styles.statusContainer}>
        <Text style={styles.statusLabel}>Status:</Text>
        <View style={[styles.statusIndicator, isConnected && styles.statusConnected]}>
          <Text style={styles.statusText}>
            {isConnected ? 'Connected' : 'Disconnected'}
          </Text>
        </View>
      </View>

      <View style={styles.infoContainer}>
        <Text style={styles.infoLabel}>Endpoint:</Text>
        <Text style={styles.infoValue}>{vpnConfig.endpoint}</Text>
      </View>

      <View style={styles.infoContainer}>
        <Text style={styles.infoLabel}>Local Address:</Text>
        <Text style={styles.infoValue}>
          {vpnConfig.localAddress}/{vpnConfig.localPrefix || 32}
        </Text>
      </View>

      <View style={styles.infoContainer}>
        <Text style={styles.infoLabel}>Allowed IPs:</Text>
        <Text style={styles.infoValue}>{vpnConfig.allowedIPs}</Text>
      </View>

      <View style={styles.buttonContainer}>
        {isConnecting ? (
          <ActivityIndicator size="large" color="#007AFF" />
        ) : (
          <>
            {!isConnected ? (
              <Button
                title="Connect VPN"
                onPress={handleConnect}
                color="#007AFF"
              />
            ) : (
              <Button
                title="Disconnect VPN"
                onPress={handleDisconnect}
                color="#FF3B30"
              />
            )}
          </>
        )}
      </View>

      <View style={styles.noteContainer}>
        <Text style={styles.noteText}>
          Note: When you press Connect, Android will show a VPN permission popup.
          You must grant permission for the VPN to connect.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#F5F5F5',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 30,
    textAlign: 'center',
    color: '#333',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
  },
  statusLabel: {
    fontSize: 18,
    marginRight: 10,
    color: '#666',
  },
  statusIndicator: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#E0E0E0',
  },
  statusConnected: {
    backgroundColor: '#4CAF50',
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  infoContainer: {
    marginBottom: 15,
    padding: 15,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 5,
  },
  infoValue: {
    fontSize: 16,
    color: '#333',
  },
  buttonContainer: {
    marginTop: 30,
    marginBottom: 20,
  },
  noteContainer: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#FFF3CD',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FFC107',
  },
  noteText: {
    fontSize: 12,
    color: '#856404',
    lineHeight: 18,
  },
});

export default VpnModuleExample;
