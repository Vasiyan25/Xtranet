package com.xtranetapp.vpn

import android.os.Parcel
import android.os.Parcelable

/**
 * WireGuard configuration data class
 * Implements Parcelable for Intent extra passing
 */
data class WireGuardConfig(
    val privateKey: String,      // Base64 encoded private key
    val publicKey: String,       // Base64 encoded peer public key
    val endpoint: String,        // Peer endpoint (e.g., "192.168.1.1:51820")
    val allowedIPs: String,      // Allowed IPs (e.g., "0.0.0.0/0")
    val localAddress: String,    // Local VPN IP (e.g., "10.0.0.2/32")
    val localPrefix: Int = 32,   // Local VPN prefix length
    val dnsServers: List<String>? = null  // DNS servers (e.g., ["8.8.8.8", "1.1.1.1"])
) : Parcelable {
    constructor(parcel: Parcel) : this(
        parcel.readString() ?: "",
        parcel.readString() ?: "",
        parcel.readString() ?: "",
        parcel.readString() ?: "",
        parcel.readString() ?: "",
        parcel.readInt(),
        parcel.createStringArrayList()
    )

    override fun writeToParcel(parcel: Parcel, flags: Int) {
        parcel.writeString(privateKey)
        parcel.writeString(publicKey)
        parcel.writeString(endpoint)
        parcel.writeString(allowedIPs)
        parcel.writeString(localAddress)
        parcel.writeInt(localPrefix)
        parcel.writeStringList(dnsServers)
    }

    override fun describeContents(): Int {
        return 0
    }

    companion object CREATOR : Parcelable.Creator<WireGuardConfig> {
        override fun createFromParcel(parcel: Parcel): WireGuardConfig {
            return WireGuardConfig(parcel)
        }

        override fun newArray(size: Int): Array<WireGuardConfig?> {
            return arrayOfNulls(size)
        }
    }
}
