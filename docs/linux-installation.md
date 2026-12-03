# Linux Installation Guide

Bu Store is a web application. On Linux, you can use it in a browser, install it as a Progressive Web App (PWA), or create a standalone desktop launcher. The optional USB sync bridge is a separate, read-only diagnostic tool and is not required to use the app.

## Requirements

- A supported Linux distribution (the bundled desktop installer targets Linux Mint, but the web app works in current desktop browsers on other distributions too).
- A current version of Chromium, Google Chrome, Microsoft Edge, or Brave for the standalone app window. Firefox can be used to visit the website, but Chromium-based browsers have the broadest PWA and desktop-app support.
- The deployed Bu Store URL provided by your administrator or project host.

## Option 1: Use Bu Store in your browser

1. Open the Bu Store URL in your browser.
2. Bookmark the page if you want quick access.

No local installation or administrator privileges are required.

## Option 2: Install as a browser app (recommended)

1. Open the Bu Store URL using Chrome, Chromium, Edge, or Brave.
2. Open the browser's menu and choose **Install Bu Store** or **Install page as app**. The exact menu wording depends on the browser.
3. Confirm the installation. Launch Bu Store from your desktop environment's applications menu.

This installs a browser-managed web app; it is not a native Linux package. Updates are delivered by the hosted website and service worker.

## Option 3: Create a Linux Mint desktop launcher

The project provides a Linux Mint installer script at `<BU_STORE_URL>/api/installers/linux-mint.sh`. Download it first, inspect it, and then run it; do not pipe a remote script directly into a shell.

```bash
# Replace with the Bu Store URL supplied by your host (no trailing slash).
BU_STORE_URL='https://your-bustore-host.example'
curl -fsSL "$BU_STORE_URL/api/installers/linux-mint.sh" -o install-bustore-mint.sh
less install-bustore-mint.sh
bash install-bustore-mint.sh
```

If `curl` is unavailable, use `wget` to download the same URL, inspect the downloaded file, and run it with `bash`.

The script downloads the app icon and creates a per-user `.desktop` launcher under `~/.local/share/applications`. If a `~/Desktop` directory exists, it also copies a shortcut there. It prefers an installed Chrome/Chromium/Edge/Brave browser in app mode and falls back to opening the URL with the system default browser. It does not install a native APK or Linux package.

To remove the launcher, delete `~/.local/share/applications/bustore.desktop` and, if present, `~/Desktop/bustore.desktop`. The icon is stored at `~/.local/share/icons/hicolor/512x512/apps/bustore.png`.

## Optional: USB device sync on Linux Mint

USB sync is optional and separate from desktop app installation. It requires Android Platform Tools (`adb`), an Android device with USB debugging enabled, and explicit authorization of the connected computer on the device. Use the USB Sync panel in Bu Store and follow the session-specific instructions it displays. Download the script and its SHA-256 checksum, verify the checksum before running the script, and review the script before execution. The bridge performs diagnostics; any cleanup action is confirmation-gated. Do not run commands against paths outside the app's documented allowlist.

## Troubleshooting

- **The launcher opens a browser tab instead of an app window:** install a Chromium-based browser and rerun the launcher.
- **The downloaded icon is missing:** check network access to `<BU_STORE_URL>/pwa-512x512.png`; the app can still launch without the icon.
- **The desktop environment does not show the launcher:** log out and back in, or run `update-desktop-database ~/.local/share/applications` if that utility is installed.
- **USB device is not detected:** install `android-tools-adb` using your distribution's package manager, enable USB debugging, reconnect the device, and accept its authorization prompt. Follow the session's displayed checksum-verification instructions before starting its bridge script.

For development setup and environment variables, see the repository README.
