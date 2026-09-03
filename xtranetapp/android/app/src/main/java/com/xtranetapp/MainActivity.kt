package com.xtranetapp

import android.app.Activity
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.net.VpnService
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.util.Log
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.xtranetapp.vpn.WireGuardConfig
import com.xtranetapp.vpn.WireGuardVpnService

class MainActivity : ReactActivity() {
    
    companion object {
        private const val TAG = "MainActivity"
        private const val VPN_REQUEST_CODE = 1001
    }
    
    private var vpnService: WireGuardVpnService? = null
    private var serviceBound = false
    private var pendingConfig: WireGuardConfig? = null
    
    private val serviceConnection = object : ServiceConnection {
        override fun onServiceConnected(name: ComponentName?, service: IBinder?) {
            val binder = service as? WireGuardVpnService.LocalBinder
            vpnService = binder?.getService()
            serviceBound = true
            Log.d(TAG, "VPN service connected")
            
            // Start VPN if config is pending
            pendingConfig?.let { config ->
                startVpn(config)
                pendingConfig = null
            }
        }
        
        override fun onServiceDisconnected(name: ComponentName?) {
            vpnService = null
            serviceBound = false
            Log.d(TAG, "VPN service disconnected")
        }
    }

    /**
     * Returns the name of the main component registered from JavaScript. This is used to schedule
     * rendering of the component.
     */
    override fun getMainComponentName(): String = "xtranetapp"

    /**
     * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
     * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
     */
    override fun createReactActivityDelegate(): ReactActivityDelegate =
        DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
    
    /**
     * Request VPN permission and start VPN service
     * This should be called when user wants to connect VPN
     */
    fun requestVpnPermissionAndStart(config: WireGuardConfig) {
        Log.d(TAG, "Requesting VPN permission")
        
        // Check VPN permission
        val intent = VpnService.prepare(this)
        if (intent != null) {
            // Permission not granted, request it
            Log.d(TAG, "VPN permission not granted, requesting...")
            pendingConfig = config
            startActivityForResult(intent, VPN_REQUEST_CODE)
        } else {
            // Permission already granted, start VPN directly
            Log.d(TAG, "VPN permission already granted, starting VPN")
            startVpn(config)
        }
    }
    
    /**
     * Start VPN service and tunnel
     * Assumes VPN permission has been granted
     */
    private fun startVpn(config: WireGuardConfig) {
        Log.d(TAG, "Starting VPN service")
        
        val serviceIntent = Intent(this, WireGuardVpnService::class.java)
        serviceIntent.putExtra("action", "start")
        serviceIntent.putExtra("config", config)
        
        // Start foreground service (required for VPN services)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(serviceIntent)
        } else {
            startService(serviceIntent)
        }
        
        // Bind to service to get instance (optional, for direct service access)
        bindService(serviceIntent, serviceConnection, Context.BIND_AUTO_CREATE)
    }
    
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        
        if (requestCode == VPN_REQUEST_CODE) {
            if (resultCode == Activity.RESULT_OK) {
                Log.d(TAG, "VPN permission granted by user")
                // Permission granted, start VPN
                pendingConfig?.let { config ->
                    startVpn(config)
                    pendingConfig = null
                }
            } else {
                Log.w(TAG, "VPN permission denied by user")
                pendingConfig = null
            }
        }
    }
    
    override fun onDestroy() {
        super.onDestroy()
        if (serviceBound) {
            unbindService(serviceConnection)
            serviceBound = false
        }
    }
}
