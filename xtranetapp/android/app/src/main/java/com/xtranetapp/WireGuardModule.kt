package com.xtranetapp

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.os.IBinder
import android.os.Build
import com.facebook.react.bridge.*
import com.xtranetapp.vpn.WireGuardConfig
import com.xtranetapp.vpn.WireGuardVpnService

/**
 * React Native module for WireGuard VPN
 * Exposes startTunnel() and stopTunnel() methods to JavaScript
 */
class WireGuardModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    
    private var vpnService: WireGuardVpnService? = null
    private var serviceBound = false
    
    private val serviceConnection = object : ServiceConnection {
        override fun onServiceConnected(name: ComponentName?, service: IBinder?) {
            val binder = service as? WireGuardVpnService.LocalBinder
            vpnService = binder?.getService()
            serviceBound = true
        }
        
        override fun onServiceDisconnected(name: ComponentName?) {
            serviceBound = false
            vpnService = null
        }
    }
    
    override fun getName(): String {
        return "WireGuardModule"
    }
    
    /**
     * Start WireGuard VPN tunnel
     * @param config ReadableMap containing WireGuard configuration:
     *   - privateKey (String): Base64 encoded private key
     *   - publicKey (String): Base64 encoded peer public key
     *   - endpoint (String): Peer endpoint (e.g., "192.168.1.1:51820")
     *   - allowedIPs (String): Allowed IPs (e.g., "0.0.0.0/0")
     *   - localAddress (String): Local VPN IP (e.g., "10.0.0.2/32")
     *   - dnsServers (ReadableArray, optional): DNS servers array
     * @return Promise that resolves with success status
     */
    @ReactMethod
    fun startTunnel(config: ReadableMap, promise: Promise) {
        try {
            // Validate required parameters
            if (!config.hasKey("privateKey") || !config.hasKey("publicKey") ||
                !config.hasKey("endpoint") || !config.hasKey("allowedIPs") ||
                !config.hasKey("localAddress")) {
                promise.reject("INVALID_CONFIG", "Missing required configuration parameters")
                return
            }
            
            val privateKey = config.getString("privateKey") ?: ""
            val publicKey = config.getString("publicKey") ?: ""
            val endpoint = config.getString("endpoint") ?: ""
            val allowedIPs = config.getString("allowedIPs") ?: ""
            val localAddressFull = config.getString("localAddress") ?: ""
            
            // Parse local address and prefix
            val (localAddress, localPrefix) = parseLocalAddress(localAddressFull)
            
            // Parse DNS servers if provided
            val dnsServers = if (config.hasKey("dnsServers")) {
                val dnsArray = config.getArray("dnsServers")
                val dnsList = mutableListOf<String>()
                for (i in 0 until dnsArray!!.size()) {
                    dnsList.add(dnsArray.getString(i) ?: "")
                }
                dnsList
            } else {
                null
            }
            
            // Create WireGuard config
            val wireGuardConfig = WireGuardConfig(
                privateKey = privateKey,
                publicKey = publicKey,
                endpoint = endpoint,
                allowedIPs = allowedIPs,
                localAddress = localAddress,
                localPrefix = localPrefix,
                dnsServers = dnsServers
            )
            
            // Get MainActivity instance to request VPN permission
            val currentActivity = reactApplicationContext.currentActivity
            if (currentActivity is MainActivity) {
                // Request VPN permission and start VPN through MainActivity
                currentActivity.requestVpnPermissionAndStart(wireGuardConfig)
                promise.resolve(true)
            } else {
                // Fallback: try to start service directly (may fail without permission)
                // Note: This won't request VPN permission, so it may fail
                val intent = Intent(reactApplicationContext, WireGuardVpnService::class.java)
                intent.putExtra("action", "start")
                intent.putExtra("config", wireGuardConfig)
                
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    reactApplicationContext.startForegroundService(intent)
                } else {
                    reactApplicationContext.startService(intent)
                }
                
                promise.resolve(true)
            }
            
        } catch (e: Exception) {
            promise.reject("START_TUNNEL_ERROR", "Failed to start tunnel: ${e.message}", e)
        }
    }
    
    /**
     * Stop WireGuard VPN tunnel
     * @return Promise that resolves when tunnel is stopped
     */
    @ReactMethod
    fun stopTunnel(promise: Promise) {
        try {
            val intent = Intent(reactApplicationContext, WireGuardVpnService::class.java)
            intent.putExtra("action", "stop")
            reactApplicationContext.startService(intent)
            
            if (serviceBound) {
                reactApplicationContext.unbindService(serviceConnection)
                serviceBound = false
            }
            
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("STOP_TUNNEL_ERROR", "Failed to stop tunnel: ${e.message}", e)
        }
    }
    
    /**
     * Get tunnel status
     * @return Promise that resolves with tunnel status (running: boolean)
     */
    @ReactMethod
    fun getStatus(promise: Promise) {
        try {
            val isRunning = WireGuardVpnService.isVpnRunning()
            val statusMap = Arguments.createMap()
            statusMap.putBoolean("running", isRunning)
            promise.resolve(statusMap)
        } catch (e: Exception) {
            promise.reject("STATUS_ERROR", "Failed to get status: ${e.message}", e)
        }
    }
    
    private fun parseLocalAddress(address: String): Pair<String, Int> {
        val parts = address.split("/")
        val ip = parts[0]
        val prefix = if (parts.size > 1) {
            parts[1].toIntOrNull() ?: 32
        } else {
            32
        }
        return Pair(ip, prefix)
    }
}
