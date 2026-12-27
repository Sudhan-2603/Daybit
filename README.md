<div align="center">

<br />

<img src="frontend/public/app-icon.png" alt="Daybit App Icon" width="96" height="96" />

# Daybit

### Minimalist. Real-Time. Cross-Platform Task Workspace.

**Daybit** is a full-stack task manager and productivity suite crafted with **React 19 + TypeScript**, a high-speed **Rust (Axum)** backend, **MongoDB** persistence, **WebSocket** live synchronization, **Firebase Auth**, **Tauri 2** native desktop builds (**Windows**, **Ubuntu**, **Arch Linux**), and **Capacitor** mobile builds (**Android APK**).

<p>
  <a href="https://github.com/Sudhan-2603/Daybit/releases/tag/v0.4.1"><img src="https://img.shields.io/badge/Release-v0.4.1-000000?style=for-the-badge&logo=github&logoColor=white" alt="Release v0.4.1" /></a>
  <a href="https://sudhan-2603.github.io/Daybit/"><img src="https://img.shields.io/badge/Web%20App-Live-000000?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live Web App" /></a>
  <img src="https://img.shields.io/badge/React-19-000000?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Rust-Axum%200.7-000000?style=for-the-badge&logo=rust&logoColor=white" alt="Rust Axum" />
  <img src="https://img.shields.io/badge/Tauri%202-Win%20%7C%20Linux-000000?style=for-the-badge&logo=tauri&logoColor=white" alt="Tauri 2" />
  <img src="https://img.shields.io/badge/Android-APK-000000?style=for-the-badge&logo=android&logoColor=white" alt="Android APK" />
</p>

<p>
  <a href="#-interactive-downloads-v041"><strong>Downloads (v0.4.1)</strong></a> •
  <a href="#-interactive-screenshot-tour"><strong>Screenshots</strong></a> •
  <a href="#-feature-explorer"><strong>Features</strong></a> •
  <a href="#%EF%B8%8F-architecture--sync-flow"><strong>Architecture</strong></a> •
  <a href="#-interactive-setup-guide"><strong>Setup</strong></a> •
  <a href="#-api--websocket-reference"><strong>API</strong></a>
</p>

</div>

---

## 🚀 Interactive Downloads (`v0.4.1`)

Click your platform below to expand direct download links and install commands:

<details open>
<summary><strong>🪟 Windows (Daybit_0.4.1_x64-setup.exe &amp; MSI)</strong></summary>

<br />

| Package | Format | Link |
| :--- | :--- | :--- |
| **Installer (Recommended)** | `Daybit_0.4.1_x64-setup.exe` | [Download Windows EXE](https://github.com/Sudhan-2603/Daybit/releases/download/v0.4.1/Daybit_0.4.1_x64-setup.exe) |
| **Enterprise Installer** | `Daybit_0.4.1_x64_en-US.msi` | [Download Windows MSI](https://github.com/Sudhan-2603/Daybit/releases/download/v0.4.1/Daybit_0.4.1_x64_en-US.msi) |

- Includes embedded **Daybit** rounded-square app icon, direct Login screen, Email/Password auth, and automatic local workspace fallback.

</details>

<details>
<summary><strong>🐧 Ubuntu / Debian (daybit_0.4.1_amd64.deb)</strong></summary>

<br />

- **Download:** [`daybit_0.4.1_amd64.deb`](https://github.com/Sudhan-2603/Daybit/releases/download/v0.4.1/daybit_0.4.1_amd64.deb)
- **Install:**
  ```bash
  sudo dpkg -i daybit_0.4.1_amd64.deb
  sudo apt-get install -f
  ```

</details>

<details>
<summary><strong>🐧 Arch Linux &amp; Universal Linux (AppImage)</strong></summary>

<br />

- **Download:** [`Daybit_0.4.1_amd64.AppImage`](https://github.com/Sudhan-2603/Daybit/releases/download/v0.4.1/Daybit_0.4.1_amd64.AppImage)
- **Run on Arch / Fedora / Any Distro:**
  ```bash
  chmod +x Daybit_0.4.1_amd64.AppImage
  ./Daybit_0.4.1_amd64.AppImage
  ```

</details>

<details>
<summary><strong>📱 Android Mobile (Daybit.apk)</strong></summary>

<br />

- **Download:** [`Daybit.apk`](https://github.com/Sudhan-2603/Daybit/releases/download/v0.4.1/Daybit.apk) (or [`Daybit-v0.4.1.apk`](https://github.com/Sudhan-2603/Daybit/releases/download/v0.4.1/Daybit-v0.4.1.apk))
- Configured with `daybit.app`, `google-services:4.6.0`, `firebase-bom:35.2.0`, native Credential Manager Google Sign-In bridge, `https://localhost` Capacitor origin, adaptive Daybit launcher icon, and mobile-aligned layouts across every screen.

</details>

<details>
<summary><strong>🌐 Web Application (GitHub Pages)</strong></summary>

<br />

- **Live URL:** [https://sudhan-2603.github.io/Daybit/](https://sudhan-2603.github.io/Daybit/)
- Automatically deployed on every push to `main` via [`.github/workflows/deploy-frontend.yml`](.github/workflows/deploy-frontend.yml).

</details>

---

## 📸 Interactive Screenshot Tour

Expand any workspace view below to inspect **Light** and **Dark** themes side-by-side:

<details open>
<summary><strong>📊 1. Dashboard Overview &amp; 52-Week Tasks Completed Trends</strong></summary>

<br />

> Tracks Active, Overdue, Completed, and Unscheduled tasks alongside the **GitHub-style 52-week Tasks Completed Trends** heatmap marked by login status.

<table>
  <tr>
    <td width="50%" align="center"><strong>Light Theme</strong></td>
    <td width="50%" align="center"><strong>Dark Theme</strong></td>
  </tr>
  <tr>
    <td><img src="Screenshots/Screenshot 2026-12-04 203619.png" alt="Daybit Dashboard Light Theme" /></td>
    <td><img src="Screenshots/Screenshot 2026-12-04 203834.png" alt="Daybit Dashboard Dark Theme" /></td>
  </tr>
</table>

</details>

<details>
<summary><strong>📋 2. Kanban Board (Light &amp; Dark Themes)</strong></summary>

<br />

> Drag-and-drop cards across <em>To Do</em>, <em>In Progress</em>, <em>Review</em>, and <em>Complete</em>, or customize Create/Edit form fields (including custom **Text** &amp; **Number** placeholders).

<table>
  <tr>
    <td width="60%" align="center"><strong>Kanban Columns &amp; Place Badges</strong></td>
    <td width="40%" align="center"><strong>Create / Edit Task Modal</strong></td>
  </tr>
  <tr>
    <td><img src="Screenshots/Screenshot 2026-12-04 203610.png" alt="Daybit Tasks Kanban Workflow" /></td>
    <td><img src="Screenshots/Screenshot 2026-12-04 203826.png" alt="Create New Task Modal" /></td>
  </tr>
</table>

</details>

<details>
<summary><strong>📅 3. Calendar Timeline &amp; Built-In Calculator</strong></summary>

<br />

> Full-month deadline timeline paired with a keyboard-ready calculator.

<table>
  <tr>
    <td width="50%" align="center"><strong>Light Theme</strong></td>
  
  </tr>
  <tr>
    <td><img src="Screenshots/Screenshot 2026-12-04 203633.png" alt="Daybit Calendar Light Theme" /></td>
   
  </tr>
</table>

</details>

<details>
<summary><strong>✉️ 3. Mail &amp; Gmail API Workspace (Light &amp; Dark Themes)</strong></summary>

<br />

> Dynamic Mail sidebar (Inbox, Today, Upcoming, Filters &amp; Labels, Reporting) with Gmail API integration to turn emails into tasks.

<table>
  <tr>
    <td width="50%" align="center"><strong>Light Theme</strong></td>
    <td width="50%" align="center"><strong>Dark Theme</strong></td>
  </tr>
  <tr>
    <td><img src="Screenshots/mail-light.png" alt="Daybit Mail Light Theme" /></td>
    <td><img src="Screenshots/mail-dark.png" alt="Daybit Mail Dark Theme" /></td>
  </tr>
</table>

</details>

<details>
<summary><strong>📅 4. Calendar, Calculator &amp; Focus Timer</strong></summary>

<br />

> Full-month deadline timeline paired with a keyboard-ready Calculator and Countdown Timer / Stopwatch modal.

<table>
  <tr>
    <td width="50%" align="center"><strong>Calendar &amp; Calculator (Dark)</strong></td>
    <td width="50%" align="center"><strong>Focus Timer (Light &amp; Dark)</strong></td>
  </tr>
  <tr>
    <td><img src="Screenshots/calendar-dark.png" alt="Daybit Calendar Dark Theme" /></td>
    <td>
      <img src="Screenshots/timer-light.png" alt="Daybit Timer Light" width="48%" />
      <img src="Screenshots/timer-dark.png" alt="Daybit Timer Dark" width="48%" />
    </td>
  </tr>
</table>

</details>

<details>
<summary><strong>🎨 5. Appearance Settings, Custom Themes, Quick Add &amp; Productivity</strong></summary>

<br />

> Full-screen Appearance sidebar with **Custom Hex Themes**, **Sidebar**, **Quick Add Customizer** (drag-and-drop + custom Text/Number fields), and **Productivity** (Goal Celebrations, Days Off, Vacation Mode).

<table>
  <tr>
    <td width="50%" align="center"><strong>Theme &amp; Custom Colors (Light)</strong></td>
    <td width="50%" align="center"><strong>Theme &amp; Custom Colors (Dark)</strong></td>
  </tr>
  <tr>
    <td><img src="Screenshots/settings-appearance-light.png" alt="Settings Appearance Light" /></td>
    <td><img src="Screenshots/settings-appearance-dark.png" alt="Settings Appearance Dark" /></td>
  </tr>
  <tr>
    <td width="50%" align="center"><strong>Quick Add Form Customizer</strong></td>
    <td width="50%" align="center"><strong>Productivity &amp; Days Off</strong></td>
  </tr>
  <tr>
    <td><img src="Screenshots/settings-quickadd-light.png" alt="Settings Quick Add Customizer" /></td>
    <td><img src="Screenshots/settings-productivity-light.png" alt="Settings Productivity" /></td>
  </tr>
</table>

<p align="center">
  <img src="Screenshots/settings-sidebar-light.png" alt="Settings Sidebar Preferences" width="100%" />
  <br />
  <em>Mail Sidebar Customization &amp; Task Count Toggles</em>
</p>

</details>

---

## ✨ Feature Explorer

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>📋 Task &amp; Mail Workspace</h3>
      <ul>
        <li><strong>Direct Login Screen:</strong> Opens directly to authentication (Email/Password, Google Sign-In, or 1-click Offline Local Workspace).</li>
        <li><strong>Kanban, Board &amp; List Views:</strong> Drag-and-drop workflow with <code>@dnd-kit</code>, mobile card layouts, and 0ms optimistic checkboxes.</li>
        <li><strong>Mail &amp; Gmail API Sidebar:</strong> Dynamic Inbox, Today, Upcoming, Filters &amp; Labels, and Reporting sections.</li>
        <li><strong>Task Attachments &amp; Invites:</strong> Attach files, assign teammates, and collaborate via email invites.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>📊 Trends, Tools &amp; Reminders</h3>
      <ul>
        <li><strong>52-Week Completion Heatmap:</strong> Marks daily completed tasks and login activity based on your signed-in account.</li>
        <li><strong>Productivity Controls:</strong> Daily/weekly task goals, completion celebrations, Days Off, and Vacation Mode reminder skipping.</li>
        <li><strong>Built-In Focus Suite:</strong> Countdown Timer &amp; Stopwatch, Keyboard Calculator, and 5 Web Audio ringtones.</li>
        <li><strong>WhatsApp Cloud Bot:</strong> Manage tasks with <code>add</code>, <code>list today</code>, and <code>done &lt;id&gt;</code>.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🎨 Custom Themes &amp; Quick Add</h3>
      <ul>
        <li><strong>Module-Level Hex Theme Editor:</strong> Customize colors for each module, card, and UI element.</li>
        <li><strong>Quick Add Form Customizer:</strong> Drag-and-drop or long-press placeholders to reorder Create/Edit forms, plus create custom <strong>Text</strong> or <strong>Number</strong> fields.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🌍 Typography, i18n &amp; Mobile</h3>
      <ul>
        <li><strong>9 Font Families:</strong> Inter, Roboto, Outfit, Plus Jakarta Sans, JetBrains Mono, Poppins, Tamil, Telugu, Devanagari.</li>
        <li><strong>8 Languages:</strong> English, தமிழ், తెలుగు, हिन्दी, Spanish, French, German, Japanese.</li>
        <li><strong>Mobile-Aligned Everywhere:</strong> Responsive grids, collapsible tables, and touch-friendly drag-and-drop.</li>
      </ul>
    </td>
  </tr>
</table>

<details open>
<summary><strong>✨ What's New in v0.4.1 (Changelog)</strong></summary>

- **Native Android Google Sign-In:** Added Android Credential Manager (`GetSignInWithGoogleOption`) + Firebase Auth Capacitor bridge (`GoogleAuthPlugin`), replacing the Android WebView block.
- **Unified Version Alignment:** Bumped Web, Tauri desktop, Rust backend, and Android (`versionCode 4`, `versionName "0.4.1"`) to `0.4.1`.
- Includes all v0.4.0 features (Connect Day API key generator, mobile-optimized layouts, live MongoDB Atlas + Axum sync).

</details>

<details>
<summary><strong>✨ What's New in v0.3.0 (Changelog)</strong></summary>

- Removed landing page so Web, Desktop, and Mobile apps open directly to the Login screen.
- Embedded high-contrast dark rounded-square **Daybit** app icon across Windows EXE, Linux `.deb`/`.AppImage`, Android APK, and Web.
- Added **login-based Tasks Completed Trends** tracking in the Dashboard 52-week heatmap.
- Added **Custom Field (Text / Number)** creator in **Appearance → Quick Add → Customize Create & Edit**.
- Aligned all views (`ListView`, `DashboardView`, `CalendarView`, `ProfileView`, `SettingsView`) for mobile screens.
- Integrated `google-services.json` (`daybit.app`), `google-services:4.6.0`, `firebase-bom:35.2.0`, 8s auth timeout, and automatic local workspace fallback.

</details>

---

## 🏗️ Architecture & Sync Flow

```mermaid
flowchart LR
    UI["React 19 + TypeScript (Web / Tauri 2 / Capacitor)"]
    API["Rust Axum Server (JWT Auth & REST)"]
    WS["WebSocket Broadcast (/ws Live Sync)"]
    CRON["Tokio Cron Scheduler (Reminders)"]
    WA["WhatsApp Cloud API (Webhook Bot)"]
    DB[("MongoDB (daybit_state)")]

    UI <-->|HTTPS REST| API
    UI <-->|WebSocket| WS
    API --> DB
    API --> WS
    CRON --> DB
    CRON --> WS
    WA <-->|Webhook Events| API
```

---

## 🛠️ Interactive Setup Guide

<details>
<summary><strong>1. Local Development (Rust Backend + React Frontend)</strong></summary>

<br />

```bash
# Clone the repository
git clone https://github.com/Sudhan-2603/Daybit.git
cd Daybit
```

Create `backend/.env`:
```env
PORT=4000
DATABASE_URL=mongodb+srv://<username>:<db_password>@<cluster>.mongodb.net/daybit?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret
```

Start both servers:
```bash
# Terminal 1 — Rust API Server (http://localhost:4000)
cd backend
cargo run

# Terminal 2 — React + Vite Client (http://localhost:5173)
cd frontend
npm install
npm run dev
```

</details>

<details>
<summary><strong>2. Build Desktop &amp; Mobile Packages Locally</strong></summary>

<br />

```bash
# Desktop (Windows / Linux via Tauri 2)
cd frontend && npm run build
cd .. && npx @tauri-apps/cli build

# Android APK (Capacitor + Gradle)
cd frontend && npm run build:android
cd android && ./gradlew assembleDebug
```

</details>

<details>
<summary><strong>3. Deploy Backend (Render) &amp; Frontend (GitHub Pages)</strong></summary>

<br />

- **Backend (Render):** Use [`render.yaml`](render.yaml) and provide `DATABASE_URL` (MongoDB Atlas). Health check runs on `/health`.
- **Frontend (GitHub Pages):** [`.github/workflows/deploy-frontend.yml`](.github/workflows/deploy-frontend.yml) automatically builds and publishes `frontend/dist` on every push to `main`.
- **Automated Multi-Platform CI:** [`.github/workflows/build-all-platforms.yml`](.github/workflows/build-all-platforms.yml) compiles Windows, Ubuntu, Arch Linux, and Android APK packages and publishes tagged releases (`v*`).

</details>

---

## 🔌 API & WebSocket Reference

<details>
<summary><strong>Click to expand all REST &amp; WebSocket endpoints</strong></summary>

<br />

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/auth/register` | Register a new account (Argon2 password hashing) |
| `POST` | `/auth/login` | Sign in and obtain JWT access &amp; refresh tokens |
| `POST` | `/auth/firebase` | Exchange Firebase ID token for Daybit JWT session |
| `POST` | `/auth/refresh` | Refresh an expired access token |
| `GET` | `/auth/me` | Fetch the current authenticated user |
| `GET` / `POST` | `/tasks` | List all user tasks or create a new task |
| `PUT` / `DELETE` | `/tasks/:id` | Update task status/details or remove a task |
| `POST` | `/tasks/:id/respond` | Respond to a reminder (`accept`, `remind`, `reject`) |
| `POST` | `/tasks/:id/invite` | Invite a collaborator to a task |
| `GET` | `/invites` | Retrieve task invitations |
| `GET` | `/dashboard` | Fetch completion stats, status counts &amp; place metrics |
| `GET` | `/ws` | Live WebSocket stream for multi-device sync |
| `GET` / `POST` | `/whatsapp/webhook` | Meta WhatsApp webhook verification &amp; bot commands |

</details>

---

## 📂 Project Structure

<details>
<summary><strong>Click to expand repository layout</strong></summary>

<br />

```text
Daybit/
├── .github/workflows/    # GitHub Pages & multi-platform CI (Win, Ubuntu, Arch, Android)
├── backend/              # Rust Axum API, Tokio cron scheduler, WebSockets & MongoDB store
├── frontend/             # React 19 + TypeScript + Tailwind UI workspace & PWA
│   └── android/          # Native Android Gradle project (daybit.app + Firebase)
├── Screenshots/          # Light & dark theme application previews
└── src-tauri/            # Tauri 2 native desktop shell & multi-platform icons
```

</details>

---

<div align="center">
  <sub>Built with Rust, React 19, TypeScript, Tauri 2 &amp; Capacitor · <a href="https://github.com/Sudhan-2603/Daybit/releases/tag/v0.4.1">Daybit v0.4.1</a></sub>
</div>
