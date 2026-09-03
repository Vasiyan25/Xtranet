/**
 * Example React Native component demonstrating WireGuard VPN integration
 * 
 * This file shows how to use the WireGuardModule in your React Native app.
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Button,
  StyleSheet,
  Alert,
  Platform,
  Linking,
  ActivityIndicator,
  PermissionsAndroid,
} from 'react-native';
import { NativeModules } from 'react-native';

const { WireGuardModule } = NativeModules;

interface WireGuardConfig {
  privateKey: string;
  publicKey: string;
  endpoint: string;
  allowedIPs: string;
  localAddress: string;
  dnsServers?: string[];
}

interface WireGuardStatus {
  running: boolean;
}

const WireGuardExample: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [status, setStatus] = useState<WireGuardStatus>({ running: false });

  // Example WireGuard configuration
  // Replace with your actual WireGuard configuration
  const wireGuardConfig: WireGuardConfig = {
    privateKey: 'YOUR_PRIVATE_KEY_BASE64',  // Replace with your Base64 private key
    publicKey: 'PEER_PUBLIC_KEY_BASE64',    // Replace with peer's public key
    endpoint: '192.168.1.100:51820',        // Replace with your WireGuard server endpoint
    allowedIPs: '0.0.0.0/0',                // Route all traffic through VPN
    localAddress: '10.0.0.2/32',            // VPN interface IP
    dnsServers: ['8.8.8.8', '1.1.1.1'],     // DNS servers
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
      if (WireGuardModule) {
        const currentStatus = await WireGuardModule.getStatus();
        setStatus(currentStatus);
        setIsConnected(currentStatus.running);
      }
    } catch (error) {
      console.error('Failed to get VPN status:', error);
    }
  };

  const requestVPNPermission = async () => {
    if (Platform.OS !== 'android') {
      Alert.alert('Error', 'VPN is only supported on Android');
      return false;
    }

    try {
      // Request POST_NOTIFICATIONS permission for Android 13+
      if (Platform.Version >= 33) {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
          {
            title: 'Notification Permission',
            message: 'VPN service requires notification permission',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );

        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert('Permission Required', 'Notification permission is required for VPN service');
          return false;
        }
      }

      // VPN permission must be granted through Android settings
      Alert.alert(
        'VPN Permission Required',
        'Please grant VPN permission in Android settings. The settings will open automatically.',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Open Settings',
            onPress: async () => {
              await Linking.openSettings();
            },
          },
        ]
      );

      return true;
    } catch (error) {
      console.error('Error requesting VPN permission:', error);
      Alert.alert('Error', 'Failed to request VPN permission');
      return false;
    }
  };

  const startVPN = async () => {
    if (isConnected) {
      Alert.alert('Already Connected', 'VPN is already running');
      return;
    }

    setIsConnecting(true);

    try {
      // Request VPN permission first
      const permissionGranted = await requestVPNPermission();
      if (!permissionGranted) {
        setIsConnecting(false);
        return;
      }

      // Validate configuration
      if (!wireGuardConfig.privateKey || !wireGuardConfig.publicKey || 
          !wireGuardConfig.endpoint || !wireGuardConfig.localAddress) {
        Alert.alert('Invalid Configuration', 'Please provide all required WireGuard configuration values');
        setIsConnecting(false);
        return;
      }

      // Start VPN tunnel
      if (WireGuardModule) {
        const success = await WireGuardModule.startTunnel(wireGuardConfig);
        
        if (success) {
          setIsConnected(true);
          setStatus({ running: true });
          Alert.alert('Success', 'VPN tunnel started successfully');
        } else {
          Alert.alert('Error', 'Failed to start VPN tunnel. Check your configuration and ensure VPN permission is granted.');
        }
      } else {
        Alert.alert('Error', 'WireGuard module is not available');
      }
    } catch (error: any) {
      console.error('Error starting VPN:', error);
      Alert.alert(
        'Error',
        `Failed to start VPN: ${error.message || 'Unknown error'}\n\nMake sure:\n1. VPN permission is granted\n2. Configuration is valid\n3. libwg.so is included in the app`
      );
    } finally {
      setIsConnecting(false);
    }
  };

  const stopVPN = async () => {
    if (!isConnected) {
      Alert.alert('Not Connected', 'VPN is not running');
      return;
    }

    try {
      if (WireGuardModule) {
        await WireGuardModule.stopTunnel();
        setIsConnected(false);
        setStatus({ running: false });
        Alert.alert('Success', 'VPN tunnel stopped');
      } else {
        Alert.alert('Error', 'WireGuard module is not available');
      }
    } catch (error: any) {
      console.error('Error stopping VPN:', error);
      Alert.alert('Error', `Failed to stop VPN: ${error.message || 'Unknown error'}`);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>WireGuard VPN</Text>
      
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
        <Text style={styles.infoValue}>{wireGuardConfig.endpoint}</Text>
      </View>

      <View style={styles.infoContainer}>
        <Text style={styles.infoLabel}>Local Address:</Text>
        <Text style={styles.infoValue}>{wireGuardConfig.localAddress}</Text>
      </View>

      <View style={styles.infoContainer}>
        <Text style={styles.infoLabel}>Allowed IPs:</Text>
        <Text style={styles.infoValue}>{wireGuardConfig.allowedIPs}</Text>
      </View>

      <View style={styles.buttonContainer}>
        {isConnecting ? (
          <ActivityIndicator size="large" color="#007AFF" />
        ) : (
          <>
            {!isConnected ? (
              <Button
                title="Start VPN"
                onPress={startVPN}
                color="#007AFF"
                disabled={isConnecting}
              />
            ) : (
              <Button
                title="Stop VPN"
                onPress={stopVPN}
                color="#FF3B30"
              />
            )}
          </>
        )}
      </View>

      <View style={styles.noteContainer}>
        <Text style={styles.noteText}>
          Note: Make sure to replace the example configuration with your actual WireGuard server details.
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

export default WireGuardExample;
