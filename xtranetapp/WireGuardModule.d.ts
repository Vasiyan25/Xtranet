/**
 * TypeScript definitions for WireGuard Native Module
 */

export interface WireGuardConfig {
  privateKey: string;      // Base64 encoded private key
  publicKey: string;       // Base64 encoded peer public key
  endpoint: string;        // Peer endpoint (e.g., "192.168.1.1:51820")
  allowedIPs: string;      // Allowed IPs (e.g., "0.0.0.0/0")
  localAddress: string;    // Local VPN IP (e.g., "10.0.0.2/32")
  dnsServers?: string[];   // Optional DNS servers (e.g., ["8.8.8.8", "1.1.1.1"])
}

export interface WireGuardStatus {
  running: boolean;
}

declare module 'react-native' {
  interface NativeModulesStatic {
    WireGuardModule: {
      /**
       * Start WireGuard VPN tunnel
       * @param config WireGuard configuration
       * @returns Promise that resolves with success status
       */
      startTunnel(config: WireGuardConfig): Promise<boolean>;
      
      /**
       * Stop WireGuard VPN tunnel
       * @returns Promise that resolves when tunnel is stopped
       */
      stopTunnel(): Promise<boolean>;
      
      /**
       * Get VPN tunnel status
       * @returns Promise that resolves with tunnel status
       */
      getStatus(): Promise<WireGuardStatus>;
    };
  }
}
