# Native Libraries Directory

Place your compiled WireGuard native libraries here:

```
jniLibs/
├── arm64-v8a/
│   └── libwg.so
└── armeabi-v7a/
    └── libwg.so
```

## Building libwg.so

See `WIREGUARD_INTEGRATION.md` for detailed build instructions.

### Quick Build (Linux/WSL):

1. Clone wireguard-go:
```bash
git clone https://git.zx2c4.com/wireguard-go
cd wireguard-go
```

2. Copy `wireguard_wrapper.go` to the wireguard-go directory

3. Build for ARM64:
```bash
export GOOS=android
export GOARCH=arm64
export CGO_ENABLED=1
export CC=aarch64-linux-android21-clang
go build -buildmode=c-shared -o libwg.so
```

4. Copy to this directory:
```bash
mkdir -p ../../jniLibs/arm64-v8a
cp libwg.so ../../jniLibs/arm64-v8a/
```

5. Repeat for ARMv7:
```bash
export GOARCH=arm
export GOARM=7
export CC=armv7a-linux-androideabi21-clang
go build -buildmode=c-shared -o libwg.so
mkdir -p ../../jniLibs/armeabi-v7a
cp libwg.so ../../jniLibs/armeabi-v7a/
```

## Note

The `wireguard_wrapper.go` file is a template that shows how to export C functions from Go.
You'll need to integrate it with wireguard-go's actual device APIs.

For a working implementation, consider using the wireguard-android project's native library
or modifying wireguard-go's main.go to export these functions.
