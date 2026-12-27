# Daybit releases

The current release is **[Daybit v0.4.1](v0.4.1/README.md)** (Android APK, Windows `.exe`/`.msi`/NSIS, Ubuntu `.deb`, and Arch Linux `.pkg.tar.zst`/`.AppImage` built automatically in GitHub Actions).

Live site: **https://daybit.sudhan.website/**

## Backend deployment

The API backend is deployed separately on Render via [`render.yaml`](../render.yaml) (`daybit-backend` Rust web service). Set `DATABASE_URL` to your MongoDB Atlas connection string. Health check endpoint: `/health`.
