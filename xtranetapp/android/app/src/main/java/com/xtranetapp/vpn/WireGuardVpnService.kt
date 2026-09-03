package com.xtranetapp.vpn

import android.app.*
import android.content.Context
import android.content.Intent
import android.net.VpnService
import android.os.Binder
import android.os.Build
import android.os.IBinder
import android.os.ParcelFileDescriptor
import android.util.Log
import androidx.core.app.NotificationCompat
import com.xtranetapp.MainActivity
import com.xtranetapp.vpn.wireguard.WireGuardJNI

/**
 * WireGuard VPN Service implementation using Android VpnService API
 * Routes all traffic through WireGuard tunnel (0.0.0.0/0)
 */
class WireGuardVpnService : VpnService() {
    
    inner class LocalBinder : Binder() {
        fun getService(): WireGuardVpnService = this@WireGuardVpnService
    }
    
    private val binder = LocalBinder()
    
    companion object {
        private const val TAG = "WireGuardVpnService"
        private const val VPN_INTERFACE_NAME = "wg0"
        private const val VPN_MTU = 1420
        private const val NOTIFICATION_ID = 1
        private const val NOTIFICATION_CHANNEL_ID = "wireguard_vpn_channel"
        
        @Volatile
        private var vpnInterface: ParcelFileDescriptor? = null
        
        @Volatile
        private var vpnTunnelHandle: Long = 0
        
        @Volatile
        private var isRunning = false
        
        fun isVpnRunning(): Boolean = isRunning
    }
    
    private var builder: Builder? = null
    
    /**
     * Public function to start VPN tunnel
     * This assumes VPN permission has already been granted
     * @param config WireGuard configuration
     * @return true if tunnel started successfully
     */
    fun startVpn(config: WireGuardConfig): Boolean {
        return startTunnel(config)
    }
    
    /**
     * Start WireGuard VPN tunnel
     * @param config WireGuard configuration (private key, public key, endpoint, allowed IPs)
     * @return true if tunnel started successfully
     */
    private fun startTunnel(config: WireGuardConfig): Boolean {
        if (isRunning) {
            Log.w(TAG, "VPN tunnel is already running")
            return false
        }
        
        try {
            // VPN permission should already be granted before calling this
            
            // Create VPN interface builder
            builder = Builder()
                .setSession("WireGuard VPN")
                .setMtu(VPN_MTU)
                .addAddress(config.localAddress, config.localPrefix)
            
            // Add DNS servers if provided
            config.dnsServers?.forEach { dns ->
                try {
                    builder?.addDnsServer(dns)
                } catch (e: Exception) {
                    Log.e(TAG, "Failed to add DNS server: $dns", e)
                }
            }
            
            // Route all traffic through VPN (0.0.0.0/0)
            builder?.addRoute("0.0.0.0", 0)
            builder?.addRoute("::", 0)
            
            // Configure VPN interface
            builder?.setBlocking(false)
            
            // CRITICAL: Start foreground service BEFORE establishing VPN interface
            // This ensures Android recognizes the VPN service and shows the key icon
            startForegroundService()
            
            // Create the VPN interface
            // This MUST be done after starting foreground service for Android to recognize VPN
            vpnInterface = builder?.establish()
            if (vpnInterface == null) {
                Log.e(TAG, "Failed to establish VPN interface")
                stopForeground(true)
                return false
            }
            
            Log.i(TAG, "VPN interface established successfully, fd=${vpnInterface!!.fd}")
            
            // Get file descriptor for the VPN interface
            val fd = vpnInterface!!.fd
            
            // Initialize WireGuard with configuration
            vpnTunnelHandle = WireGuardJNI.wgNew()
            if (vpnTunnelHandle == 0L) {
                Log.e(TAG, "Failed to create WireGuard tunnel handle")
                closeVpnInterface()
                stopForeground(true)
                return false
            }
            
            // Configure WireGuard device
            val success = WireGuardJNI.wgSetConfig(
                vpnTunnelHandle,
                VPN_INTERFACE_NAME,
                config.privateKey,
                config.publicKey,
                config.endpoint,
                config.allowedIPs,
                fd
            )
            
            if (!success) {
                Log.e(TAG, "Failed to configure WireGuard device")
                WireGuardJNI.wgClose(vpnTunnelHandle)
                vpnTunnelHandle = 0
                closeVpnInterface()
                stopForeground(true)
                return false
            }
            
            // Start the tunnel
            val tunnelStarted = WireGuardJNI.wgTurnOn(vpnTunnelHandle, VPN_INTERFACE_NAME)
            if (!tunnelStarted) {
                Log.e(TAG, "Failed to turn on WireGuard tunnel")
                WireGuardJNI.wgClose(vpnTunnelHandle)
                vpnTunnelHandle = 0
                closeVpnInterface()
                stopForeground(true)
                return false
            }
            
            Log.i(TAG, "WireGuard tunnel started, VPN interface active")
            
            isRunning = true
            Log.i(TAG, "WireGuard VPN tunnel started successfully")
            return true
            
        } catch (e: Exception) {
            Log.e(TAG, "Error starting VPN tunnel", e)
            cleanup()
            return false
        }
    }
    
    /**
     * Stop WireGuard VPN tunnel
     */
    fun stopTunnel() {
        if (!isRunning) {
            Log.w(TAG, "VPN tunnel is not running")
            return
        }
        
        try {
            Log.i(TAG, "Stopping WireGuard VPN tunnel")
            
            // Turn off WireGuard tunnel
            if (vpnTunnelHandle != 0L) {
                WireGuardJNI.wgTurnOff(vpnTunnelHandle, VPN_INTERFACE_NAME)
                WireGuardJNI.wgClose(vpnTunnelHandle)
                vpnTunnelHandle = 0
            }
            
            // Close VPN interface
            closeVpnInterface()
            
            // Stop foreground service
            stopForeground(true)
            stopSelf()
            
            isRunning = false
            Log.i(TAG, "WireGuard VPN tunnel stopped")
            
        } catch (e: Exception) {
            Log.e(TAG, "Error stopping VPN tunnel", e)
        }
    }
    
    private fun closeVpnInterface() {
        try {
            vpnInterface?.close()
            vpnInterface = null
        } catch (e: Exception) {
            Log.e(TAG, "Error closing VPN interface", e)
        }
        builder = null
    }
    
    private fun startForegroundService() {
        val notificationIntent = Intent(this, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            this, 0, notificationIntent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        
        val notification = NotificationCompat.Builder(this, NOTIFICATION_CHANNEL_ID)
            .setContentTitle("WireGuard VPN")
            .setContentText("VPN tunnel is active")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT) // Changed from LOW to DEFAULT for VPN icon visibility
            .build()
        
        // Start foreground service
        // Note: VPN services don't require a specific foregroundServiceType
        startForeground(NOTIFICATION_ID, notification)
    }
    
    private fun cleanup() {
        if (vpnTunnelHandle != 0L) {
            WireGuardJNI.wgClose(vpnTunnelHandle)
            vpnTunnelHandle = 0
        }
        closeVpnInterface()
        isRunning = false
    }
    
    override fun onBind(intent: Intent?): IBinder {
        return binder
    }
    
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent != null) {
            when (intent.getStringExtra("action")) {
                "start" -> {
                    val config = intent.getParcelableExtra<WireGuardConfig>("config")
                    if (config != null) {
                        Thread {
                            val success = startTunnel(config)
                            if (!success) {
                                Log.e(TAG, "Failed to start tunnel from Intent")
                            }
                        }.start()
                    }
                }
                "stop" -> {
                    Thread {
                        stopTunnel()
                    }.start()
                }
            }
        }
        return START_STICKY
    }
    
    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                NOTIFICATION_CHANNEL_ID,
                "WireGuard VPN Channel",
                NotificationManager.IMPORTANCE_DEFAULT // Changed from LOW to DEFAULT for VPN icon visibility
            ).apply {
                description = "Notifications for WireGuard VPN service"
                setShowBadge(false)
            }
            val notificationManager = getSystemService(NotificationManager::class.java)
            notificationManager.createNotificationChannel(channel)
        }
    }
    
    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }
    
    override fun onDestroy() {
        super.onDestroy()
        cleanup()
    }
    
    override fun onRevoke() {
        super.onRevoke()
        cleanup()
    }
}

