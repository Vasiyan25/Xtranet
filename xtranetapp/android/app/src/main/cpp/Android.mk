# Android.mk for WireGuard JNI wrapper
# This file is optional if using CMake

LOCAL_PATH := $(call my-dir)

include $(CLEAR_VARS)
LOCAL_MODULE := wireguard-jni
LOCAL_SRC_FILES := wireguard_jni.c
LOCAL_LDLIBS := -llog -ldl
LOCAL_SHARED_LIBRARIES := wg
include $(BUILD_SHARED_LIBRARY)

include $(CLEAR_VARS)
LOCAL_MODULE := wg
LOCAL_SRC_FILES := ../jniLibs/$(TARGET_ARCH_ABI)/libwg.so
include $(PREBUILT_SHARED_LIBRARY)
