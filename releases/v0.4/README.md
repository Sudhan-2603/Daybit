# Daybit v0.4.0 — Cross-Platform Release

Live web app: **https://daybit.sudhan.website/**

## Available Platform Files

- **Android (`.apk`):** [android/Daybit.apk](android/Daybit.apk) (`android/Daybit-v0.4.0.apk`, ~9.7 MB)
  - Built directly from `frontend/android` with Capacitor 8 + Gradle.
- **Windows (`.exe`):** [windows/Daybit-v0.4.0.exe](windows/Daybit-v0.4.0.exe) (~22.5 KB)
  - Standalone launcher opening Daybit in app mode with the Daybit icon.
  - Full Tauri `.msi` and NSIS setup installers are built automatically in GitHub Actions on tag `v0.4.0`.
- **Ubuntu / Debian (`.deb`) & Arch Linux (`.pkg.tar.zst` / `.AppImage`):**
  - Built automatically by [build-all-platforms.yml](../../.github/workflows/build-all-platforms.yml) on Ubuntu runners when tag `v0.4.0` is pushed, and attached to the [GitHub Release](https://github.com/Sudhan-2603/Daybit/releases/tag/v0.4.0).

### Install Commands

**Ubuntu / Debian**
```bash
sudo dpkg -i daybit_0.4.0_amd64.deb
sudo apt-get install -f
```

**Arch Linux**
```bash
sudo pacman -U daybit-0.4.0-1-x86_64.pkg.tar.zst
```

**AppImage (Any Linux distro)**
```bash
chmod +x Daybit-0.4.0.AppImage
./Daybit-0.4.0.AppImage
```
