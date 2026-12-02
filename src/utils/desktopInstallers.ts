export type DesktopPlatform = 'windows11' | 'linux-mint' | 'macos' | 'mobile' | 'other';

export function detectDesktopPlatform(): DesktopPlatform {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent.toLowerCase();
  const navWithUad = navigator as Navigator & {
    userAgentData?: { platform?: string };
  };
  const platform = (navWithUad.userAgentData?.platform || navigator.platform || '').toLowerCase();

  if (/android|iphone|ipad|ipod/.test(ua)) return 'mobile';
  if (platform.includes('win') || ua.includes('windows')) return 'windows11';
  if (platform.includes('linux') || ua.includes('linux') || ua.includes('x11')) return 'linux-mint';
  if (platform.includes('mac') || ua.includes('macintosh')) return 'macos';
  return 'other';
}

export function getAppBaseOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://bustore.web.app';
}

export function buildLinuxMintInstallScript(originUrl: string): string {
  const safeOrigin = originUrl.replace(/["$`\\]/g, '');
  return `#!/usr/bin/env bash
set -euo pipefail

APP_NAME="Bu Store"
APP_URL="${safeOrigin}"
ICON_DIR="$HOME/.local/share/icons/hicolor/512x512/apps"
APPS_DIR="$HOME/.local/share/applications"
ICON_PATH="$ICON_DIR/bustore.png"
DESKTOP_FILE="$APPS_DIR/bustore.desktop"

echo "==> Installing Bu Store for Linux Mint..."
mkdir -p "$ICON_DIR" "$APPS_DIR"

if command -v curl >/dev/null 2>&1; then
  curl -fsSL "$APP_URL/pwa-512x512.png" -o "$ICON_PATH" || true
elif command -v wget >/dev/null 2>&1; then
  wget -qO "$ICON_PATH" "$APP_URL/pwa-512x512.png" || true
fi

EXEC_CMD=""
for BROWSER in google-chrome chromium chromium-browser microsoft-edge brave-browser; do
  if command -v "$BROWSER" >/dev/null 2>&1; then
    EXEC_CMD="$BROWSER --app=$APP_URL --class=BuStoreDesktop"
    break
  fi
done

if [ -z "$EXEC_CMD" ]; then
  EXEC_CMD="xdg-open $APP_URL"
fi

cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=Bu Store
GenericName=Android Policy Guard & Update Hub
Comment=Bu Store Desktop App (Policy Guard, Brand Status & Gemini Shield)
Exec=$EXEC_CMD
Icon=$ICON_PATH
Terminal=false
Categories=Network;Development;Security;Utility;
StartupWMClass=BuStoreDesktop
StartupNotify=true
EOF

chmod +x "$DESKTOP_FILE"

if [ -d "$HOME/Desktop" ]; then
  cp "$DESKTOP_FILE" "$HOME/Desktop/bustore.desktop"
  chmod +x "$HOME/Desktop/bustore.desktop"
  if command -v gio >/dev/null 2>&1; then
    gio set "$HOME/Desktop/bustore.desktop" metadata::trusted true 2>/dev/null || true
  fi
fi

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true
fi

echo "Done! Launch 'Bu Store' from Linux Mint Menu or Desktop."
`;
}

export function buildLinuxDesktopEntry(originUrl: string): string {
  const safeOrigin = originUrl.replace(/["$`\\]/g, '');
  return `[Desktop Entry]
Version=1.0
Type=Application
Name=Bu Store
GenericName=Android Policy Guard & Update Hub
Comment=Bu Store Desktop App (Linux Mint · Chrome/Chromium App Mode)
Exec=sh -c 'for b in google-chrome chromium chromium-browser microsoft-edge brave-browser; do if command -v "$b" >/dev/null 2>&1; then exec "$b" --app="${safeOrigin}" --class=BuStoreDesktop; fi; done; exec xdg-open "${safeOrigin}"'
Icon=bustore
Terminal=false
Categories=Network;Development;Security;Utility;
StartupWMClass=BuStoreDesktop
StartupNotify=true
`;
}

export function buildWindows11PowerShellScript(originUrl: string): string {
  const safeOrigin = originUrl.replace(/["`$]/g, '');
  return `# Bu Store Desktop Installer for Windows 11 (Edge / Chrome App Mode)
$ErrorActionPreference = 'Stop'
$AppName = 'Bu Store'
$AppUrl = '${safeOrigin}'
$AppDir = Join-Path $env:LOCALAPPDATA 'BuStoreDesktop'
New-Item -ItemType Directory -Force -Path $AppDir | Out-Null

$IconPng = Join-Path $AppDir 'bustore.png'
try {
  Invoke-WebRequest -Uri "$AppUrl/pwa-512x512.png" -OutFile $IconPng -UseBasicParsing
} catch {}

$Candidates = @(
  "$env:ProgramFiles (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe",
  "$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe",
  "$env:LOCALAPPDATA\\Google\\Chrome\\Application\\chrome.exe",
  "$env:ProgramFiles\\BraveSoftware\\Brave-Browser\\Application\\brave.exe"
)

$BrowserExe = $Candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $BrowserExe) {
  Start-Process $AppUrl
  Write-Host "Opened $AppUrl in default browser. Use Browser Menu -> Apps -> Install this site as an app."
  exit 0
}

$Shell = New-Object -ComObject WScript.Shell
$DesktopLnk = Join-Path ([Environment]::GetFolderPath('Desktop')) "$AppName.lnk"
$StartMenuLnk = Join-Path "$env:APPDATA\\Microsoft\\Windows\\Start Menu\\Programs" "$AppName.lnk"

foreach ($TargetLnk in @($DesktopLnk, $StartMenuLnk)) {
  $Shortcut = $Shell.CreateShortcut($TargetLnk)
  $Shortcut.TargetPath = $BrowserExe
  $Shortcut.Arguments = "--app=$AppUrl --new-window"
  $Shortcut.WorkingDirectory = $AppDir
  $Shortcut.Description = "Bu Store - Android Policy Guard & Update Hub"
  $Shortcut.IconLocation = "$BrowserExe,0"
  $Shortcut.Save()
}

Write-Host "Installed Bu Store to Desktop and Windows 11 Start Menu!"
Start-Process $BrowserExe "--app=$AppUrl --new-window"
`;
}

export function buildWindows11BatchScript(originUrl: string): string {
  const safeOrigin = originUrl.replace(/["^&|<>%]/g, '');
  return `@echo off
setlocal
set "APP_URL=${safeOrigin}"
set "APP_NAME=Bu Store"

set "BROWSER="
if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"
if not defined BROWSER if exist "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER=%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe"

if not defined BROWSER (
  start "" "%APP_URL%"
  exit /b 0
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=New-Object -ComObject WScript.Shell; foreach($p in @([Environment]::GetFolderPath('Desktop')+'\\Bu Store.lnk', $env:APPDATA+'\\Microsoft\\Windows\\Start Menu\\Programs\\Bu Store.lnk')){$k=$s.CreateShortcut($p); $k.TargetPath='%BROWSER%'; $k.Arguments='--app=%APP_URL% --new-window'; $k.IconLocation='%BROWSER%,0'; $k.Save()}"

start "" "%BROWSER%" "--app=%APP_URL% --new-window"
exit /b 0
`;
}

export function triggerTextDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
