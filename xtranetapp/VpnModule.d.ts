/**
 * TypeScript definitions for VpnModule Native Module
 */

export interface VpnConfig {
  privateKey: string;      // Base64 encoded private key (required)
  publicKey: string;       // Base64 encoded peer public key (required)
  endpoint: string;        // Peer endpoint, e.g., "192.168.1.1:51820" (required)
  allowedIPs: string;      // Allowed IPs, e.g., "0.0.0.0/0" (required)
  localAddress: string;    // Local VPN IP, e.g., "10.0.0.2" or "10.0.0.2/32" (required)
  localPrefix?: number;   // Local VPN prefix length (optional, default: 32)
  dnsServers?: string[];   // DNS servers array, e.g., ["8.8.8.8", "1.1.1.1"] (optional)
}

export interface VpnStatus {
  connected: boolean;
  running: boolean;  // Alias for connected
}

declare module 'react-native' {
  interface NativeModulesStatic {
    VpnModule: {
      /**
       * Connect to VPN with provided configuration
       * This will request VPN permission if not already granted
       * 
       * @param config VPN configuration object
       * @returns Promise that resolves when VPN connection is initiated
       */
      connectVpn(config: VpnConfig): Promise<boolean>;
      
      /**
       * Disconnect VPN
       * 
       * @returns Promise that resolves when VPN disconnection is initiated
       */
      disconnectVpn(): Promise<boolean>;
      
      /**
       * Get VPN connection status
       * 
       * @returns Promise that resolves with VPN status
       */
      getStatus(): Promise<VpnStatus>;
    };
  }
}
