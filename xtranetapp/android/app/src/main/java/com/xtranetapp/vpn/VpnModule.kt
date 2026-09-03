package com.xtranetapp.vpn

import android.util.Log
import com.facebook.react.bridge.*
import com.xtranetapp.MainActivity

/**
 * React Native native module for VPN functionality
 * Exposes connectVpn() and disconnectVpn() methods to JavaScript
 */
class VpnModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    
    companion object {
        private const val TAG = "VpnModule"
    }
    
    override fun getName(): String {
        return "VpnModule"
    }
    
    /**
     * Connect to VPN with provided configuration
     * This will request VPN permission if not already granted
     * 
     * @param config ReadableMap containing VPN configuration:
     *   - privateKey (String, required): Base64 encoded private key
     *   - publicKey (String, required): Base64 encoded peer public key
     *   - endpoint (String, required): Peer endpoint (e.g., "192.168.1.1:51820")
     *   - allowedIPs (String, required): Allowed IPs (e.g., "0.0.0.0/0")
     *   - localAddress (String, required): Local VPN IP (e.g., "10.0.0.2")
     *   - localPrefix (Number, optional): Local VPN prefix length (default: 32)
     *   - dnsServers (ReadableArray, optional): DNS servers array (e.g., ["8.8.8.8", "1.1.1.1"])
     * 
     * @param promise Promise that resolves when VPN connection is initiated
     */
    @ReactMethod
    fun connectVpn(config: ReadableMap, promise: Promise) {
        try {
            Log.d(TAG, "connectVpn called")
            
            // Validate required parameters
            if (!config.hasKey("privateKey") || !config.hasKey("publicKey") ||
                !config.hasKey("endpoint") || !config.hasKey("allowedIPs") ||
                !config.hasKey("localAddress")) {
                promise.reject("INVALID_CONFIG", "Missing required configuration parameters. Required: privateKey, publicKey, endpoint, allowedIPs, localAddress")
                return
            }
            
            // Extract configuration values
            val privateKey = config.getString("privateKey") ?: ""
            val publicKey = config.getString("publicKey") ?: ""
            val endpoint = config.getString("endpoint") ?: ""
            val allowedIPs = config.getString("allowedIPs") ?: ""
            val localAddressRaw = config.getString("localAddress") ?: ""
            
            // Validate non-empty values
            if (privateKey.isEmpty() || publicKey.isEmpty() || endpoint.isEmpty() || 
                allowedIPs.isEmpty() || localAddressRaw.isEmpty()) {
                promise.reject("INVALID_CONFIG", "Configuration parameters cannot be empty")
                return
            }
            
            // Parse local address and prefix
            val (localAddress, localPrefix) = parseLocalAddress(localAddressRaw, config)
            
            // Parse DNS servers if provided, default to 8.8.8.8
            val dnsServers = if (config.hasKey("dnsServers")) {
                val dnsArray = config.getArray("dnsServers")
                val dnsList = mutableListOf<String>()
                for (i in 0 until dnsArray!!.size()) {
                    val dns = dnsArray.getString(i)
                    if (!dns.isNullOrEmpty()) {
                        dnsList.add(dns)
                    }
                }
                if (dnsList.isEmpty()) listOf("8.8.8.8") else dnsList
            } else {
                // Default DNS to 8.8.8.8 if not provided
                listOf("8.8.8.8")
            }
            
            // Create WireGuard configuration
            val wireGuardConfig = WireGuardConfig(
                privateKey = privateKey,
                publicKey = publicKey,
                endpoint = endpoint,
                allowedIPs = allowedIPs,
                localAddress = localAddress,
                localPrefix = localPrefix,
                dnsServers = dnsServers
            )
            
            Log.d(TAG, "VPN config created: endpoint=$endpoint, localAddress=$localAddress/$localPrefix")
            
            // Get MainActivity instance to request VPN permission
            val currentActivity = reactApplicationContext.currentActivity
            if (currentActivity is MainActivity) {
                // Request VPN permission and start VPN through MainActivity
                // This will show the VPN permission popup if not already granted
                currentActivity.requestVpnPermissionAndStart(wireGuardConfig)
                Log.d(TAG, "VPN permission request initiated")
                promise.resolve(true)
            } else {
                Log.e(TAG, "Current activity is not MainActivity: ${currentActivity?.javaClass?.name}")
                promise.reject("ACTIVITY_ERROR", "Unable to access MainActivity. VPN permission cannot be requested.")
            }
            
        } catch (e: Exception) {
            Log.e(TAG, "Error in connectVpn", e)
            promise.reject("CONNECT_VPN_ERROR", "Failed to connect VPN: ${e.message}", e)
        }
    }
    
    /**
     * Disconnect VPN
     * 
     * @param promise Promise that resolves when VPN disconnection is initiated
     */
    @ReactMethod
    fun disconnectVpn(promise: Promise) {
        try {
            Log.d(TAG, "disconnectVpn called")
            
            // Stop VPN service
            val intent = android.content.Intent(reactApplicationContext, WireGuardVpnService::class.java)
            intent.putExtra("action", "stop")
            
            if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
                reactApplicationContext.startForegroundService(intent)
            } else {
                reactApplicationContext.startService(intent)
            }
            
            Log.d(TAG, "VPN disconnect initiated")
            promise.resolve(true)
            
        } catch (e: Exception) {
            Log.e(TAG, "Error in disconnectVpn", e)
            promise.reject("DISCONNECT_VPN_ERROR", "Failed to disconnect VPN: ${e.message}", e)
        }
    }
    
    /**
     * Get VPN connection status
     * 
     * @param promise Promise that resolves with VPN status
     */
    @ReactMethod
    fun getStatus(promise: Promise) {
        try {
            val isRunning = WireGuardVpnService.isVpnRunning()
            val statusMap = Arguments.createMap()
            statusMap.putBoolean("connected", isRunning)
            statusMap.putBoolean("running", isRunning) // Alias for compatibility
            
            Log.d(TAG, "VPN status: connected=$isRunning")
            promise.resolve(statusMap)
            
        } catch (e: Exception) {
            Log.e(TAG, "Error in getStatus", e)
            promise.reject("STATUS_ERROR", "Failed to get VPN status: ${e.message}", e)
        }
    }
    
    /**
     * Parse local address string and extract IP and prefix
     * Supports formats: "10.0.0.2", "10.0.0.2/32", or uses localPrefix from config
     */
    private fun parseLocalAddress(address: String, config: ReadableMap): Pair<String, Int> {
        // Check if address contains prefix (e.g., "10.0.0.2/32")
        val parts = address.split("/")
        val ip = parts[0].trim()
        
        // Get prefix from address or config
        val prefix = when {
            parts.size > 1 -> {
                // Prefix in address (e.g., "10.0.0.2/32")
                parts[1].toIntOrNull() ?: 32
            }
            config.hasKey("localPrefix") -> {
                // Prefix from config
                config.getInt("localPrefix")
            }
            else -> {
                // Default prefix - use 24 for VPN subnet compatibility
                24
            }
        }
        
        // Validate prefix range
        val validPrefix = when {
            prefix < 0 -> 32
            prefix > 128 -> 32
            else -> prefix
        }
        
        return Pair(ip, validPrefix)
    }
}
