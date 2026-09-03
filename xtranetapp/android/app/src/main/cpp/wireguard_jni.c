/**
 * JNI wrapper for WireGuard Go backend
 * 
 * This file implements JNI functions that bridge Java/Kotlin calls to wireguard-go library.
 * 
 * Compile this with:
 * - libwg.so (WireGuard Go library)
 * - Android NDK
 * 
 * Expected JNI functions:
 * - Java_com_xtranetapp_vpn_wireguard_WireGuardJNI_wgNew
 * - Java_com_xtranetapp_vpn_wireguard_WireGuardJNI_wgSetConfig
 * - Java_com_xtranetapp_vpn_wireguard_WireGuardJNI_wgTurnOn
 * - Java_com_xtranetapp_vpn_wireguard_WireGuardJNI_wgTurnOff
 * - Java_com_xtranetapp_vpn_wireguard_WireGuardJNI_wgClose
 */

#include <jni.h>
#include <android/log.h>
#include <string.h>
#include <stdlib.h>
#include <errno.h>
#include <unistd.h>
#include <sys/socket.h>
#include <sys/types.h>
#include <netinet/in.h>
#include <arpa/inet.h>
#include <dlfcn.h>

#define LOG_TAG "WireGuardJNI"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, LOG_TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

// Forward declarations for WireGuard Go functions
// These functions should be exported by libwg.so
typedef long long (*wg_new_t)(void);
typedef int (*wg_set_config_t)(long long handle, const char* ifname, const char* private_key,
                               const char* public_key, const char* endpoint, const char* allowed_ips, int fd);
typedef int (*wg_turn_on_t)(long long handle, const char* ifname);
typedef int (*wg_turn_off_t)(long long handle, const char* ifname);
typedef void (*wg_close_t)(long long handle);

// Function pointers loaded from libwg.so
static wg_new_t wg_new = NULL;
static wg_set_config_t wg_set_config = NULL;
static wg_turn_on_t wg_turn_on = NULL;
static wg_turn_off_t wg_turn_off = NULL;
static wg_close_t wg_close = NULL;

static void* libwg_handle = NULL;

/**
 * Load WireGuard Go functions from libwg.so
 * Returns 0 on success, -1 on failure
 */
static int load_wireguard_functions() {
    if (libwg_handle != NULL) {
        return 0; // Already loaded
    }
    
    // Load libwg.so
    libwg_handle = dlopen("libwg.so", RTLD_LAZY);
    if (libwg_handle == NULL) {
        LOGE("Failed to load libwg.so: %s", dlerror());
        return -1;
    }
    
    // Load function pointers
    wg_new = (wg_new_t) dlsym(libwg_handle, "wgNew");
    wg_set_config = (wg_set_config_t) dlsym(libwg_handle, "wgSetConfig");
    wg_turn_on = (wg_turn_on_t) dlsym(libwg_handle, "wgTurnOn");
    wg_turn_off = (wg_turn_off_t) dlsym(libwg_handle, "wgTurnOff");
    wg_close = (wg_close_t) dlsym(libwg_handle, "wgClose");
    
    if (wg_new == NULL || wg_set_config == NULL || wg_turn_on == NULL || 
        wg_turn_off == NULL || wg_close == NULL) {
        LOGE("Failed to load WireGuard functions from libwg.so");
        dlclose(libwg_handle);
        libwg_handle = NULL;
        return -1;
    }
    
    LOGI("Successfully loaded WireGuard functions from libwg.so");
    return 0;
}

JNIEXPORT jlong JNICALL
Java_com_xtranetapp_vpn_wireguard_WireGuardJNI_wgNew(JNIEnv *env, jobject thiz) {
    if (load_wireguard_functions() != 0) {
        LOGE("Failed to load WireGuard functions");
        return 0;
    }
    
    if (wg_new == NULL) {
        LOGE("wg_new function is NULL");
        return 0;
    }
    
    long long handle = wg_new();
    LOGI("wgNew() returned handle: %lld", handle);
    return (jlong) handle;
}

JNIEXPORT jboolean JNICALL
Java_com_xtranetapp_vpn_wireguard_WireGuardJNI_wgSetConfig(JNIEnv *env, jobject thiz,
                                                           jlong handle, jstring ifname,
                                                           jstring private_key, jstring public_key,
                                                           jstring endpoint, jstring allowed_ips,
                                                           jint fd) {
    if (load_wireguard_functions() != 0) {
        LOGE("Failed to load WireGuard functions");
        return JNI_FALSE;
    }
    
    if (wg_set_config == NULL) {
        LOGE("wg_set_config function is NULL");
        return JNI_FALSE;
    }
    
    // Convert Java strings to C strings
    const char* ifname_str = (*env)->GetStringUTFChars(env, ifname, NULL);
    const char* private_key_str = (*env)->GetStringUTFChars(env, private_key, NULL);
    const char* public_key_str = (*env)->GetStringUTFChars(env, public_key, NULL);
    const char* endpoint_str = (*env)->GetStringUTFChars(env, endpoint, NULL);
    const char* allowed_ips_str = (*env)->GetStringUTFChars(env, allowed_ips, NULL);
    
    if (ifname_str == NULL || private_key_str == NULL || public_key_str == NULL ||
        endpoint_str == NULL || allowed_ips_str == NULL) {
        LOGE("Failed to get string from JNI");
        return JNI_FALSE;
    }
    
    LOGI("wgSetConfig: handle=%lld, ifname=%s, endpoint=%s, allowedIPs=%s, fd=%d",
         (long long)handle, ifname_str, endpoint_str, allowed_ips_str, fd);
    
    int result = wg_set_config((long long)handle, ifname_str, private_key_str, public_key_str,
                               endpoint_str, allowed_ips_str, (int)fd);
    
    // Release string references
    (*env)->ReleaseStringUTFChars(env, ifname, ifname_str);
    (*env)->ReleaseStringUTFChars(env, private_key, private_key_str);
    (*env)->ReleaseStringUTFChars(env, public_key, public_key_str);
    (*env)->ReleaseStringUTFChars(env, endpoint, endpoint_str);
    (*env)->ReleaseStringUTFChars(env, allowed_ips, allowed_ips_str);
    
    if (result == 0) {
        LOGI("wgSetConfig succeeded");
        return JNI_TRUE;
    } else {
        LOGE("wgSetConfig failed with result: %d", result);
        return JNI_FALSE;
    }
}

JNIEXPORT jboolean JNICALL
Java_com_xtranetapp_vpn_wireguard_WireGuardJNI_wgTurnOn(JNIEnv *env, jobject thiz,
                                                         jlong handle, jstring ifname) {
    if (load_wireguard_functions() != 0) {
        LOGE("Failed to load WireGuard functions");
        return JNI_FALSE;
    }
    
    if (wg_turn_on == NULL) {
        LOGE("wg_turn_on function is NULL");
        return JNI_FALSE;
    }
    
    const char* ifname_str = (*env)->GetStringUTFChars(env, ifname, NULL);
    if (ifname_str == NULL) {
        LOGE("Failed to get ifname string from JNI");
        return JNI_FALSE;
    }
    
    LOGI("wgTurnOn: handle=%lld, ifname=%s", (long long)handle, ifname_str);
    
    int result = wg_turn_on((long long)handle, ifname_str);
    
    (*env)->ReleaseStringUTFChars(env, ifname, ifname_str);
    
    if (result == 0) {
        LOGI("wgTurnOn succeeded");
        return JNI_TRUE;
    } else {
        LOGE("wgTurnOn failed with result: %d", result);
        return JNI_FALSE;
    }
}

JNIEXPORT jboolean JNICALL
Java_com_xtranetapp_vpn_wireguard_WireGuardJNI_wgTurnOff(JNIEnv *env, jobject thiz,
                                                          jlong handle, jstring ifname) {
    if (load_wireguard_functions() != 0) {
        LOGE("Failed to load WireGuard functions");
        return JNI_FALSE;
    }
    
    if (wg_turn_off == NULL) {
        LOGE("wg_turn_off function is NULL");
        return JNI_FALSE;
    }
    
    const char* ifname_str = (*env)->GetStringUTFChars(env, ifname, NULL);
    if (ifname_str == NULL) {
        LOGE("Failed to get ifname string from JNI");
        return JNI_FALSE;
    }
    
    LOGI("wgTurnOff: handle=%lld, ifname=%s", (long long)handle, ifname_str);
    
    int result = wg_turn_off((long long)handle, ifname_str);
    
    (*env)->ReleaseStringUTFChars(env, ifname, ifname_str);
    
    if (result == 0) {
        LOGI("wgTurnOff succeeded");
        return JNI_TRUE;
    } else {
        LOGE("wgTurnOff failed with result: %d", result);
        return JNI_FALSE;
    }
}

JNIEXPORT void JNICALL
Java_com_xtranetapp_vpn_wireguard_WireGuardJNI_wgClose(JNIEnv *env, jobject thiz, jlong handle) {
    if (load_wireguard_functions() != 0) {
        LOGE("Failed to load WireGuard functions");
        return;
    }
    
    if (wg_close == NULL) {
        LOGE("wg_close function is NULL");
        return;
    }
    
    LOGI("wgClose: handle=%lld", (long long)handle);
    wg_close((long long)handle);
    LOGI("wgClose completed");
}
