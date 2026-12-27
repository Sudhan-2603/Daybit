# Daybit v0.4.1 — Cross-Platform Release

Live web app: **https://daybit.sudhan.website/**

## What's New in v0.4.1
- **Native Android Google Sign-In:** Replaced the Android WebView sign-in block with a native Android Credential Manager (`GetSignInWithGoogleOption`) + Firebase Auth Capacitor bridge (`GoogleAuthPlugin`).
- **Unified Version Alignment:** Aligned version strings across Web, Tauri desktop, Rust backend, and Android (`versionCode 4`, `versionName "0.4.1"`).

## Available Platform Packages

All platform packages are built automatically by [build-all-platforms.yml](../../.github/workflows/build-all-platforms.yml) when tag `v0.4.1` is pushed and attached to the [GitHub Release](https://github.com/Sudhan-2603/Daybit/releases/tag/v0.4.1):

- **Android (`.apk`):** `Daybit.apk` / `Daybit-v0.4.1.apk`
- **Windows (`.exe` / `.msi`):** `Daybit.exe`, `Daybit_0.4.1_x64-setup.exe`, `Daybit_0.4.1_x64_en-US.msi`
- **Ubuntu / Debian (`.deb`):** `daybit_0.4.1_amd64.deb`
- **Arch Linux (`.pkg.tar.zst` / `.AppImage`):** `daybit-0.4.1-1-x86_64.pkg.tar.zst`, `Daybit_0.4.1_amd64.AppImage`

### Install Commands

**Ubuntu / Debian**
```bash
sudo dpkg -i daybit_0.4.1_amd64.deb
sudo apt-get install -f
```

**Arch Linux**
```bash
sudo pacman -U daybit-0.4.1-1-x86_64.pkg.tar.zst
```

**AppImage (Any Linux distro)**
```bash
chmod +x Daybit_0.4.1_amd64.AppImage
./Daybit_0.4.1_amd64.AppImage
```
