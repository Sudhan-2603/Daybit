# Daybit releases

The current release is **[Daybit v0.4.0](v0.4/README.md)** (Android APK, Windows `.exe`, and GitHub Actions CI packages for Ubuntu `.deb`, Arch Linux `.pkg.tar.zst`/`.AppImage`, and Windows `.msi`/NSIS).

Live site: **https://daybit.sudhan.website/**

## Backend deployment

The API backend is deployed separately on Render via [`render.yaml`](../render.yaml) (`daybit-backend` Rust web service). Set `DATABASE_URL` to your MongoDB Atlas connection string. Health check endpoint: `/health`.
