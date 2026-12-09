# Presidency Attendance & Bunk Manager

A cross-platform native app for Presidency University students to track attendance, calculate safe bunks, and plan their schedule. Built with **Tauri v2 + React + TypeScript + Tailwind CSS**.

## Features

- 🔐 **Secure Linways Sync** - Native Rust HTTP engine syncs directly from https://presidencyuniversity.linways.com
- 📊 **Real-time Attendance Tracking** - Overall %, safe bunks remaining, subjects below 75%
- 🎯 **75% Bunk Calculator** - Exact guidance: "You can bunk X more" or "Attend Y classes to recover"
- 📅 **Timetable & Day-Bunk Simulator** - Map classes and simulate bunking entire days
- 🌙 **Dark/Light Mode** - Beautiful responsive UI for desktop and mobile
- 💾 **Offline-First** - Works completely offline after first sync
- 📦 **Cross-Platform** - Windows (.msi/.exe) and Android (.apk) from single codebase

## Quick Start

### Prerequisites

- **Node.js 20+** and **pnpm 9+**
- **Rust 1.75+** (`curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`)
- **Tauri CLI** (`cargo install tauri-cli --version 2.0.0`)

#### For Android Builds:
- **Android Studio** with SDK (API 24+), NDK, and Build Tools
- **JDK 17** (included with Android Studio)
- Environment variables:
  ```bash
  export ANDROID_HOME=$HOME/Android/Sdk
  export PATH=$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/tools:$ANDROID_HOME/tools/bin:$ANDROID_HOME/platform-tools
  ```

### Installation

```bash
# Clone and install dependencies
git clone <repository-url>
cd presidency-attendance-bunk-manager
pnpm install

# Install Rust dependencies
cd src-tauri
cargo build
cd ..

# Development
pnpm tauri dev
```

## Building

### Windows Installer (.msi / .exe)

```bash
# Build for Windows
pnpm tauri build

# Output: src-tauri/target/release/bundle/msi/ or .exe
```

### Android APK

```bash
# Initialize Android project (first time only)
pnpm tauri android init

# Build APK
pnpm tauri android build --apk

# Output: src-tauri/gen/android/app/build/outputs/apk/release/app-release.apk
```

### Build Both Platforms

```bash
# Build Windows + Android
pnpm run build:all
```

## Installation Guide

### Windows

1. Run the `.msi` or `.exe` installer
2. Follow the installation wizard
3. Launch from Start Menu or Desktop shortcut
4. On first launch, enter your Presidency Roll Number and Linways password

### Android (Sideload APK)

#### Option 1: ADB (Recommended)
```bash
# Enable USB debugging on phone
# Connect phone via USB
adb install src-tauri/gen/android/app/build/outputs/apk/release/app-release.apk
```

#### Option 2: Direct File Transfer
1. Copy `app-release.apk` to phone (USB, WhatsApp, email, cloud)
2. On phone: Settings → Security → Enable "Install unknown apps" for your file manager
3. Open the APK file and install

#### Option 3: Chrome/Files App
1. Download APK on phone browser
2. Tap to install (may need to allow "Install unknown apps" for Chrome)

## Configuration

### Linways Credentials
- Roll Number format: `2024CSE0001` (Year + Branch + Number)
- Password: Your Linways portal password
- Check "Remember my credentials" for 1-click sync
- Credentials stored securely in OS keychain/app storage (never hardcoded)

### Attendance Threshold
- **Default**: 75% (Presidency University requirement)
- **Personal Buffer**: +3% (78%) or +5% (80%) for extra safety
- Toggle in Settings

### Demo Mode
- Click "Load Demo Data (Test Offline)" on login screen
- Tests all UI and 75% bunk math without real credentials

## Project Structure

```
├── src/                    # React frontend
│   ├── components/         # Reusable UI components
│   ├── hooks/              # Custom React hooks
│   ├── pages/              # Page components
│   ├── types/              # TypeScript types
│   ├── utils/              # Utility functions
│   └── styles/             # Tailwind CSS
├── src-tauri/              # Rust backend
│   ├── src/
│   │   ├── main.rs         # Entry point
│   │   ├── commands.rs     # Tauri commands
│   │   ├── linways_sync.rs # HTTP sync engine
│   │   ├── attendance_cache.rs # Local storage
│   │   └── models.rs       # Data models
│   ├── Cargo.toml
│   └── tauri.conf.json
├── src-tauri/gen/android/  # Android project
└── README.md
```

## Development

### Run in Development Mode
```bash
pnpm tauri dev
```

### Run Tests
```bash
# Unit tests for bunk calculator
pnpm test

# Watch mode
pnpm test:watch
```

### Linting
```bash
pnpm lint
```

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS
- **Backend**: Rust, Tauri v2, reqwest, scraper, serde
- **Desktop**: WebView2 (Windows), WebKitGTK (Linux)
- **Mobile**: WebView (Android), WebKit (iOS)
- **Storage**: Tauri Plugin FS, Store
- **Build**: Vite, Cargo, Gradle, WiX

## Troubleshooting

### Android Build Fails
```bash
# Clean and rebuild
cd src-tauri/gen/android
./gradlew clean
cd ../..
pnpm tauri android build --apk
```

### Linways Sync Fails
- Check internet connection
- Verify credentials on https://presidencyuniversity.linways.com
- Check console logs for detailed error messages
- Falls back to cached data automatically

### Windows Build Fails
- Install Visual Studio Build Tools
- Install WiX Toolset v3.11+
- Run `cargo install tauri-cli` if not found

## License

MIT License - Built for Presidency University students.

## Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Run tests and linting
5. Submit PR

## Support

- **Issues**: GitHub Issues
- **Linways Portal**: https://presidencyuniversity.linways.com/ams/student/login
- **Documentation**: See inline code comments