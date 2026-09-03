package com.xtranetapp.vpn.wireguard

import android.util.Log

/**
 * JNI wrapper for WireGuard Go backend (libwg.so)
 * 
 * This class provides native methods to interact with wireguard-go library.
 * The native library must be loaded before using these methods.
 * 
 * Expected JNI functions in libwg.so:
 * - wgNew() -> creates a new WireGuard handle
 * - wgSetConfig(handle, ifname, privateKey, publicKey, endpoint, allowedIPs, fd) -> configures device
 * - wgTurnOn(handle, ifname) -> starts the tunnel
 * - wgTurnOff(handle, ifname) -> stops the tunnel
 * - wgClose(handle) -> closes and frees the handle
 */
object WireGuardJNI {
    private const val TAG = "WireGuardJNI"
    
    // Native library name (without lib prefix and .so extension)
    private const val LIBRARY_NAME = "wg"
    
    init {
        try {
            System.loadLibrary(LIBRARY_NAME)
            Log.i(TAG, "Successfully loaded lib${LIBRARY_NAME}.so")
        } catch (e: UnsatisfiedLinkError) {
            Log.e(TAG, "Failed to load lib${LIBRARY_NAME}.so", e)
            throw RuntimeException("Failed to load WireGuard native library", e)
        }
    }
    
    /**
     * Create a new WireGuard tunnel handle
     * @return Handle to the WireGuard tunnel (0 on failure)
     */
    external fun wgNew(): Long
    
    /**
     * Configure WireGuard device
     * @param handle WireGuard tunnel handle
     * @param ifName Interface name (e.g., "wg0")
     * @param privateKey Base64 encoded private key
     * @param publicKey Base64 encoded peer public key
     * @param endpoint Peer endpoint (e.g., "192.168.1.1:51820")
     * @param allowedIPs Allowed IPs (e.g., "0.0.0.0/0")
     * @param fd File descriptor of the VPN interface
     * @return true if configuration succeeded
     */
    external fun wgSetConfig(
        handle: Long,
        ifName: String,
        privateKey: String,
        publicKey: String,
        endpoint: String,
        allowedIPs: String,
        fd: Int
    ): Boolean
    
    /**
     * Turn on WireGuard tunnel
     * @param handle WireGuard tunnel handle
     * @param ifName Interface name
     * @return true if tunnel started successfully
     */
    external fun wgTurnOn(handle: Long, ifName: String): Boolean
    
    /**
     * Turn off WireGuard tunnel
     * @param handle WireGuard tunnel handle
     * @param ifName Interface name
     * @return true if tunnel stopped successfully
     */
    external fun wgTurnOff(handle: Long, ifName: String): Boolean
    
    /**
     * Close and free WireGuard tunnel handle
     * @param handle WireGuard tunnel handle
     */
    external fun wgClose(handle: Long)
}
