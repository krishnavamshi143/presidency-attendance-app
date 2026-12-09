#!/bin/bash
# Build script for both Windows and Android

set -e

echo "🚀 Building Presidency Attendance & Bunk Manager for all platforms..."

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check prerequisites
check_command() {
    if ! command -v $1 &> /dev/null; then
        echo -e "${RED}❌ $1 not found. Please install it first.${NC}"
        exit 1
    fi
}

echo -e "${YELLOW}📋 Checking prerequisites...${NC}"
check_command "pnpm"
check_command "cargo"
check_command "rustc"

# Install dependencies
echo -e "${YELLOW}📦 Installing dependencies...${NC}"
pnpm install

# Build frontend
echo -e "${YELLOW}🔨 Building frontend...${NC}"
pnpm build

# Build Windows
echo -e "${YELLOW}🪟 Building Windows installer...${NC}"
if [[ "$OSTYPE" == "msys" || "$OSTYPE" == "win32" ]]; then
    pnpm tauri build
    echo -e "${GREEN}✅ Windows build complete!${NC}"
    echo "   Output: src-tauri/target/release/bundle/msi/ or .exe"
else
    echo -e "${YELLOW}⚠️  Skipping Windows build (not on Windows)${NC}"
    echo "   Run on Windows or use GitHub Actions for cross-compilation"
fi

# Build Android
echo -e "${YELLOW}🤖 Building Android APK...${NC}"
if [ -d "src-tauri/gen/android" ]; then
    pnpm tauri android build --apk
    echo -e "${GREEN}✅ Android build complete!${NC}"
    echo "   Output: src-tauri/gen/android/app/build/outputs/apk/release/app-release.apk"
else
    echo -e "${YELLOW}⚠️  Android project not initialized. Run 'pnpm tauri android init' first.${NC}"
fi

echo -e "${GREEN}🎉 All builds completed!${NC}"