# CMakeLists.txt for WireGuard JNI wrapper
# This builds the JNI wrapper that links to libwg.so

cmake_minimum_required(VERSION 3.18.1)
project("wireguard-jni")

# Find required packages
find_library(log-lib log)
find_library(dl-lib dl)

# Add the JNI wrapper source
add_library(wireguard-jni SHARED
    wireguard_jni.c
)

# Link against system libraries
target_link_libraries(wireguard-jni
    ${log-lib}
    ${dl-lib}
    # Link to libwg.so (prebuilt)
    # This will be in jniLibs/armeabi-v7a/libwg.so and jniLibs/arm64-v8a/libwg.so
)

# Include directories
target_include_directories(wireguard-jni PRIVATE
    ${ANDROID_NDK}/sources/android/native_app_glue
)

# Compiler flags
target_compile_options(wireguard-jni PRIVATE
    -Wall
    -Wextra
    -Wno-unused-parameter
)
