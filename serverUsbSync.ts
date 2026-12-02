import crypto from 'node:crypto';
import type { Express, Request, Response } from 'express';

export type UsbHostOs = 'linux_mint' | 'windows_11' | 'webusb';
export type UsbSessionPhase =
  | 'waiting_terminal'
  | 'waiting_usb'
  | 'device_connected'
  | 'root_checked'
  | 'scan_complete'
  | 'error';

export type UsbRootTier =
  | 'adb_root'
  | 'su_magisk'
  | 'su_kernelsu'
  | 'su_apatch'
  | 'su_generic'
  | 'unrooted';

export type DeviceTrustTier = 'Trusted' | 'Known' | 'Unknown' | 'Suspicious';

export type UsbArtifactCategory =
  | 'expired_file'
  | 'mdm_policy'
  | 'bot_schedule'
  | 'fake_license'
  | 'root_path'
  | 'system_package';

export interface UsbDeviceInfo {
  serialHash: string;
  manufacturer: string;
  brand: string;
  model: string;
  androidVersion: string;
  securityPatch: string;
  buildId: string;
  buildFingerprint: string;
  sdkInt: number;
  kernel: string;
  bootloader: string;
  selinuxMode: string;
}

export interface UsbRootStatus {
  rooted: boolean;
  rootTier: UsbRootTier;
  uidOutput: string;
  suBinaryPath: string;
  magiskVersion: string;
  note: string;
}

export interface UsbInspectedArtifact {
  id: string;
  path: string;
  category: UsbArtifactCategory;
  sizeBytes: number;
  ageDays: number;
  permissions: string;
  owner: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  summary: string;
  removableSafe: boolean;
  recommendedAction: string;
  status?: 'active' | 'queued' | 'deleted' | 'failed';
}

export interface UsbPendingAction {
  actionId: string;
  artifactId: string;
  actionType: 'delete_file' | 'uninstall_user_pkg';
  target: string;
  reason: string;
  commandPreview: string;
  status: 'pending_confirm' | 'executed' | 'failed';
}

export interface UsbSyncSessionState {
  sessionId: string;
  pairingCode: string;
  hostOs: UsbHostOs;
  phase: UsbSessionPhase;
  statusMessage: string;
  errorDetail: string;
  createdAtIso: string;
  updatedAtIso: string;
  expiresAtMs: number;
  device: UsbDeviceInfo | null;
  rootStatus: UsbRootStatus | null;
  deviceTrustTier: DeviceTrustTier;
  artifacts: UsbInspectedArtifact[];
  policyFlags: string[];
  logExcerpt: string;
  pendingActions: UsbPendingAction[];
}

const SESSION_TTL_MS = 15 * 60 * 1000; // Ephemeral 15-minute pairing TTL
const MAX_SESSIONS = 500;
const MAX_TELEMETRY_BYTES = 256 * 1024;
const TOKEN_REGEX = /^[a-f0-9]{16,48}$/;
const PACKAGE_REGEX = /^[a-zA-Z0-9_.]{3,120}$/;

const BLOCKED_SYSTEM_PREFIXES = [
  '/system',
  '/vendor',
  '/product',
  '/odm',
  '/apex',
  '/system_ext',
  '/boot',
  '/recovery',
  '/proc',
  '/sys',
  '/dev',
  '/sbin',
  '/init',
  '/data/system',
  '/data/misc',
  '/data/adb',
];

const ALLOWLIST_CLEANUP_PREFIXES = [
  '/data/local/tmp/',
  '/sdcard/Download/',
  '/sdcard/Android/data/',
  '/sdcard/DCIM/',
  '/storage/emulated/0/Download/',
  '/storage/emulated/0/Android/data/',
  '/storage/emulated/0/DCIM/',
];

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, maxLen).trim();
}

function clampInt(val: unknown, min: number, max: number, fallback = 0): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function isBlockedSystemPath(rawPath: string): boolean {
  const normalized = rawPath.replace(/\/+/g, '/').trim();
  return BLOCKED_SYSTEM_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

export function isSafeCleanupPath(rawPath: string): boolean {
  const normalized = rawPath.replace(/\/+/g, '/').trim();
  if (
    !normalized ||
    normalized.includes('..') ||
    /[;|`$&'"\\<>()\n\r]/.test(normalized)
  ) {
    return false;
  }
  if (isBlockedSystemPath(normalized)) {
    return false;
  }
  return ALLOWLIST_CLEANUP_PREFIXES.some((prefix) => normalized.startsWith(prefix)) && normalized.length > 12;
}

export function evaluateDeviceTrustTier(
  device: UsbDeviceInfo | null,
  rootStatus: UsbRootStatus | null,
  policyFlags: string[],
  artifacts: UsbInspectedArtifact[]
): DeviceTrustTier {
  if (!device) return 'Unknown';
  const fpLower = (device.buildFingerprint || '').toLowerCase();
  const selinuxLower = (device.selinuxMode || '').toLowerCase();
  const hasCriticalFlag = artifacts.some((a) => a.severity === 'critical');

  if (
    fpLower.includes('test-keys') ||
    fpLower.includes('dev-keys') ||
    selinuxLower === 'permissive' ||
    hasCriticalFlag
  ) {
    return 'Suspicious';
  }
  if (policyFlags.length > 0 || (rootStatus && rootStatus.rooted)) {
    return 'Known';
  }
  if (device.serialHash && fpLower.includes('release-keys')) {
    return 'Trusted';
  }
  return 'Known';
}

class UsbSyncHubStore {
  private sessions = new Map<string, UsbSyncSessionState>();
  private subscribers = new Map<string, Set<Response>>();

  public cleanupExpired(): void {
    const now = Date.now();
    for (const [id, session] of this.sessions.entries()) {
      if (session.expiresAtMs <= now) {
        this.sessions.delete(id);
        const subs = this.subscribers.get(id);
        if (subs) {
          for (const res of subs) {
            try {
              res.end();
            } catch {
              // ignore closed stream
            }
          }
          this.subscribers.delete(id);
        }
      }
    }
    if (this.sessions.size > MAX_SESSIONS) {
      const oldestKey = this.sessions.keys().next().value;
      if (oldestKey) {
        this.sessions.delete(oldestKey);
        this.subscribers.delete(oldestKey);
      }
    }
  }

  public createSession(hostOs: UsbHostOs = 'linux_mint'): UsbSyncSessionState {
    this.cleanupExpired();
    const sessionId = crypto.randomBytes(12).toString('hex');
    const codeNum = crypto.randomInt(1000, 9999);
    const prefix = hostOs === 'windows_11' ? 'WIN' : hostOs === 'webusb' ? 'USB' : 'MINT';
    const nowIso = new Date().toISOString();

    const session: UsbSyncSessionState = {
      sessionId,
      pairingCode: `${prefix}-${codeNum}`,
      hostOs,
      phase: 'waiting_terminal',
      statusMessage:
        hostOs === 'linux_mint'
          ? 'Waiting for verified Linux Mint Terminal script execution...'
          : hostOs === 'windows_11'
            ? 'Waiting for verified Windows 11 PowerShell bridge...'
            : 'Waiting for Browser WebUSB fallback handshake...',
      errorDetail: '',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      expiresAtMs: Date.now() + SESSION_TTL_MS,
      device: null,
      rootStatus: null,
      deviceTrustTier: 'Unknown',
      artifacts: [],
      policyFlags: [],
      logExcerpt: '',
      pendingActions: [],
    };

    this.sessions.set(sessionId, session);
    return session;
  }

  public getSession(token: string): UsbSyncSessionState | null {
    if (!TOKEN_REGEX.test(token)) return null;
    const session = this.sessions.get(token);
    if (!session) return null;
    if (session.expiresAtMs <= Date.now()) {
      this.sessions.delete(token);
      return null;
    }
    return session;
  }

  public subscribe(token: string, res: Response): void {
    let subs = this.subscribers.get(token);
    if (!subs) {
      subs = new Set();
      this.subscribers.set(token, subs);
    }
    subs.add(res);
  }

  public unsubscribe(token: string, res: Response): void {
    const subs = this.subscribers.get(token);
    if (!subs) return;
    subs.delete(res);
    if (subs.size === 0) {
      this.subscribers.delete(token);
    }
  }

  public broadcast(token: string, session: UsbSyncSessionState): void {
    const subs = this.subscribers.get(token);
    if (!subs || subs.size === 0) return;
    const data = `event: session_state\ndata: ${JSON.stringify(session)}\n\n`;
    for (const res of subs) {
      try {
        res.write(data);
      } catch {
        subs.delete(res);
      }
    }
  }
}

const VALID_PHASES = new Set<UsbSessionPhase>([
  'waiting_terminal',
  'waiting_usb',
  'device_connected',
  'root_checked',
  'scan_complete',
  'error',
]);

const VALID_ROOT_TIERS = new Set<UsbRootTier>([
  'adb_root',
  'su_magisk',
  'su_kernelsu',
  'su_apatch',
  'su_generic',
  'unrooted',
]);

const VALID_CATEGORIES = new Set<UsbArtifactCategory>([
  'expired_file',
  'mdm_policy',
  'bot_schedule',
  'fake_license',
  'root_path',
  'system_package',
]);

function applyTelemetryToSession(
  session: UsbSyncSessionState,
  raw: unknown
): UsbSyncSessionState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw Object.assign(new Error('Invalid telemetry JSON payload.'), { statusCode: 400 });
  }
  const serializedLen = Buffer.byteLength(JSON.stringify(raw), 'utf8');
  if (serializedLen > MAX_TELEMETRY_BYTES) {
    throw Object.assign(
      new Error(`Telemetry payload exceeds ${MAX_TELEMETRY_BYTES / 1024} KB cap.`),
      { statusCode: 413 }
    );
  }

  const body = raw as Record<string, unknown>;

  if (
    typeof body.hostOs === 'string' &&
    (body.hostOs === 'linux_mint' || body.hostOs === 'windows_11' || body.hostOs === 'webusb')
  ) {
    session.hostOs = body.hostOs;
  }
  if (typeof body.phase === 'string' && VALID_PHASES.has(body.phase as UsbSessionPhase)) {
    session.phase = body.phase as UsbSessionPhase;
  }
  if (typeof body.statusMessage === 'string') {
    session.statusMessage = sanitizeText(body.statusMessage, 240);
  }
  if (typeof body.errorDetail === 'string') {
    session.errorDetail = sanitizeText(body.errorDetail, 400);
  }

  if (body.device && typeof body.device === 'object' && !Array.isArray(body.device)) {
    const d = body.device as Record<string, unknown>;
    const rawHash = sanitizeText(d.serialHash, 24).replace(/[^a-zA-Z0-9_-]/g, '');
    session.device = {
      serialHash: rawHash.length >= 4 ? rawHash : 'usbhash0000',
      manufacturer: sanitizeText(d.manufacturer, 60) || 'Android OEM',
      brand: sanitizeText(d.brand, 60) || 'Android',
      model: sanitizeText(d.model, 80) || 'USB Device',
      androidVersion: sanitizeText(d.androidVersion, 24) || '15',
      securityPatch: sanitizeText(d.securityPatch, 32) || 'Unknown',
      buildId: sanitizeText(d.buildId, 80) || 'Unknown',
      buildFingerprint: sanitizeText(d.buildFingerprint, 180) || 'Unknown',
      sdkInt: clampInt(d.sdkInt, 21, 40, 35),
      kernel: sanitizeText(d.kernel, 120) || 'Linux Android Kernel',
      bootloader: sanitizeText(d.bootloader, 60) || 'unknown',
      selinuxMode: sanitizeText(d.selinuxMode, 32) || 'Enforcing',
    };
  }

  if (body.rootStatus && typeof body.rootStatus === 'object' && !Array.isArray(body.rootStatus)) {
    const r = body.rootStatus as Record<string, unknown>;
    const tier =
      typeof r.rootTier === 'string' && VALID_ROOT_TIERS.has(r.rootTier as UsbRootTier)
        ? (r.rootTier as UsbRootTier)
        : r.rooted
          ? 'su_generic'
          : 'unrooted';
    session.rootStatus = {
      rooted: Boolean(r.rooted),
      rootTier: tier,
      uidOutput: sanitizeText(r.uidOutput, 120) || (r.rooted ? 'uid=0(root)' : 'uid=2000(shell)'),
      suBinaryPath: sanitizeText(r.suBinaryPath, 120),
      magiskVersion: sanitizeText(r.magiskVersion, 80),
      note: sanitizeText(r.note, 220),
    };
  }

  if (Array.isArray(body.artifacts)) {
    session.artifacts = body.artifacts
      .slice(0, 120)
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .filter((item) => !isBlockedSystemPath(sanitizeText(item.path, 220)))
      .map((item, idx) => {
        const cleanPath = sanitizeText(item.path, 220) || `/data/local/tmp/item_${idx}`;
        const category =
          typeof item.category === 'string' && VALID_CATEGORIES.has(item.category as UsbArtifactCategory)
            ? (item.category as UsbArtifactCategory)
            : 'root_path';
        const severity =
          item.severity === 'critical' ||
          item.severity === 'high' ||
          item.severity === 'medium' ||
          item.severity === 'low' ||
          item.severity === 'info'
            ? item.severity
            : 'info';
        // MDM / Family Link packages are never auto-marked removableSafe here
        const removableSafe = Boolean(item.removableSafe) && isSafeCleanupPath(cleanPath);

        return {
          id: sanitizeText(item.id, 64) || `art_${idx}_${crypto.randomBytes(3).toString('hex')}`,
          path: cleanPath,
          category,
          sizeBytes: clampInt(item.sizeBytes, 0, 10_000_000_000, 0),
          ageDays: clampInt(item.ageDays, 0, 3650, 0),
          permissions: sanitizeText(item.permissions, 32) || '-rw-------',
          owner: sanitizeText(item.owner, 48) || 'root',
          severity,
          summary: sanitizeText(item.summary, 240) || cleanPath,
          removableSafe,
          recommendedAction: sanitizeText(item.recommendedAction, 200) || 'Read-only inspection',
          status: 'active',
        };
      });
  }

  if (Array.isArray(body.policyFlags)) {
    session.policyFlags = body.policyFlags
      .slice(0, 40)
      .map((f) => sanitizeText(f, 200))
      .filter(Boolean);
  }

  if (typeof body.logExcerpt === 'string') {
    session.logExcerpt = sanitizeText(body.logExcerpt, 8000);
  }

  session.deviceTrustTier = evaluateDeviceTrustTier(
    session.device,
    session.rootStatus,
    session.policyFlags,
    session.artifacts
  );
  session.updatedAtIso = new Date().toISOString();
  return session;
}

export function generateLinuxMintUsbSyncScript(originUrl: string, presetToken = ''): string {
  return `#!/usr/bin/env bash
# ==============================================================================
# Bu Store v1.1 — Linux Mint Terminal USB & Read-Only Root Inspector Bridge
# Strict Allowlist: /data/local/tmp, /sdcard/Download, /sdcard/Android/data, /sdcard/DCIM
# Blocked Paths:    /system, /vendor, /product, /odm, /apex
# Audit Log Dir:    ~/.bustore/audit/
# ==============================================================================
set -uo pipefail

ORIGIN_URL="${originUrl}"
TOKEN="${presetToken}"
AUTO_INSTALL_ADB="\${AUTO_INSTALL_ADB:-1}"
AUDIT_DIR="$HOME/.bustore/audit"
mkdir -p "$AUDIT_DIR"
AUDIT_FILE="$AUDIT_DIR/audit_$(date +%Y%m%d_%H%M%S).json"

while [ "$#" -gt 0 ]; do
  case "$1" in
    --token)
      TOKEN="\${2:-}"
      shift 2
      ;;
    --origin)
      ORIGIN_URL="\${2:-$ORIGIN_URL}"
      shift 2
      ;;
    *)
      shift
      ;;
  esac
done

echo "=============================================================="
echo "  Bu Store v1.1 — Linux Mint USB & Read-Only Root Inspector"
echo "=============================================================="

if [ -z "$TOKEN" ]; then
  read -r -p "Enter Ephemeral Pairing Token from Bu Store UI: " TOKEN
fi

if ! printf '%s' "$TOKEN" | grep -Eq '^[a-f0-9]{16,48}$'; then
  echo "[ERROR] Invalid pairing token format."
  exit 1
fi

# 1. Verify or install android-tools-adb + usbutils on Linux Mint
if ! command -v adb >/dev/null 2>&1; then
  echo "[STEP 1] 'adb' not found on Linux Mint."
  if command -v apt-get >/dev/null 2>&1 && [ "$AUTO_INSTALL_ADB" = "1" ]; then
    echo "Installing android-tools-adb and usbutils via apt..."
    if command -v sudo >/dev/null 2>&1; then
      sudo apt-get update && sudo apt-get install -y android-tools-adb usbutils || true
    else
      apt-get update && apt-get install -y android-tools-adb usbutils || true
    fi
  fi
  if ! command -v adb >/dev/null 2>&1; then
    echo "[ERROR] Please run: sudo apt install android-tools-adb usbutils"
    exit 1
  fi
fi

# 2. Configure Linux Mint Android USB udev rules if missing
UDEV_FILE="/etc/udev/rules.d/51-android.rules"
if [ ! -f "$UDEV_FILE" ]; then
  echo "[STEP 2] Configuring USB udev rules ($UDEV_FILE)..."
  RULE_CONTENT='# Bu Store Android USB udev rules
SUBSYSTEM=="usb", ATTR{idVendor}=="18d1", MODE="0666", GROUP="plugdev"
SUBSYSTEM=="usb", ATTR{idVendor}=="04e8", MODE="0666", GROUP="plugdev"
SUBSYSTEM=="usb", ATTR{idVendor}=="2717", MODE="0666", GROUP="plugdev"
SUBSYSTEM=="usb", ATTR{idVendor}=="22d9", MODE="0666", GROUP="plugdev"
SUBSYSTEM=="usb", ATTR{idVendor}=="2d95", MODE="0666", GROUP="plugdev"
SUBSYSTEM=="usb", ATTR{idVendor}=="2a70", MODE="0666", GROUP="plugdev"
SUBSYSTEM=="usb", ATTR{idVendor}=="2e17", MODE="0666", GROUP="plugdev"'
  if command -v sudo >/dev/null 2>&1; then
    printf '%s\n' "$RULE_CONTENT" | sudo tee "$UDEV_FILE" >/dev/null 2>&1 || true
    sudo chmod a+r "$UDEV_FILE" 2>/dev/null || true
    sudo usermod -aG plugdev "$USER" 2>/dev/null || true
    sudo udevadm control --reload-rules 2>/dev/null || true
    sudo udevadm trigger 2>/dev/null || true
  fi
fi

post_json() {
  local endpoint="$1"
  local json_payload="$2"
  curl -fsS -X POST -H "Content-Type: application/json" -d "$json_payload" "$ORIGIN_URL/api/usb-sync/session/$TOKEN/$endpoint" >/dev/null 2>&1 || true
}

echo "[STEP 3] Starting ADB daemon & waiting for USB Android phone..."
adb start-server >/dev/null 2>&1 || true
post_json "telemetry" '{"hostOs":"linux_mint","phase":"waiting_usb","statusMessage":"Linux Mint Terminal bridge active. Plug in Android phone via USB."}'

SERIAL=""
while true; do
  RAW_DEVS="$(adb devices | awk 'NR>1 && NF>=2 {print $1":"$2}')"
  if printf '%s' "$RAW_DEVS" | grep -q ':unauthorized'; then
    echo "[WAIT] Tap 'Allow USB debugging' on your phone screen..."
    post_json "telemetry" '{"hostOs":"linux_mint","phase":"waiting_usb","statusMessage":"USB detected! Tap Allow USB Debugging on phone screen."}'
    sleep 2
    continue
  fi
  SERIAL="$(printf '%s\n' "$RAW_DEVS" | awk -F: '$2=="device"{print $1; exit}')"
  if [ -n "$SERIAL" ]; then
    break
  fi
  sleep 2
done

# Privacy-preserving truncated SHA-256 serial hash (never send raw serial or IMEI)
SERIAL_HASH="$(printf '%s' "$SERIAL" | sha256sum | awk '{print substr($1,1,16)}')"
echo "[OK] USB Connected (serialHash=$SERIAL_HASH)"

MFR="$(adb -s "$SERIAL" shell getprop ro.product.manufacturer 2>/dev/null | tr -d '\\r')"
BRAND="$(adb -s "$SERIAL" shell getprop ro.product.brand 2>/dev/null | tr -d '\\r')"
MODEL="$(adb -s "$SERIAL" shell getprop ro.product.model 2>/dev/null | tr -d '\\r')"
ANDROID_VER="$(adb -s "$SERIAL" shell getprop ro.build.version.release 2>/dev/null | tr -d '\\r')"
SEC_PATCH="$(adb -s "$SERIAL" shell getprop ro.build.version.security_patch 2>/dev/null | tr -d '\\r')"
BUILD_ID="$(adb -s "$SERIAL" shell getprop ro.build.display.id 2>/dev/null | tr -d '\\r')"
BUILD_FP="$(adb -s "$SERIAL" shell getprop ro.build.fingerprint 2>/dev/null | tr -d '\\r')"
SDK_INT="$(adb -s "$SERIAL" shell getprop ro.build.version.sdk 2>/dev/null | tr -d '\\r' | grep -Eo '^[0-9]+' || echo 35)"
KERNEL="$(adb -s "$SERIAL" shell uname -r 2>/dev/null | tr -d '\\r')"
BOOTLOADER="$(adb -s "$SERIAL" shell getprop ro.boot.verifiedbootstate 2>/dev/null | tr -d '\\r')"
SELINUX="$(adb -s "$SERIAL" shell getenforce 2>/dev/null | tr -d '\\r')"

export BU_MFR="$MFR" BU_BRAND="$BRAND" BU_MODEL="$MODEL" BU_VER="$ANDROID_VER" BU_PATCH="$SEC_PATCH" BU_BUILD="$BUILD_ID" BU_FP="$BUILD_FP" BU_SDK="$SDK_INT" BU_KERNEL="$KERNEL" BU_BOOT="$BOOTLOADER" BU_SELINUX="$SELINUX" BU_SHASH="$SERIAL_HASH"

DEVICE_JSON="$(python3 - <<'PY'
import json, os
print(json.dumps({
  "hostOs": "linux_mint",
  "phase": "device_connected",
  "statusMessage": f"USB Connected: {os.environ.get('BU_BRAND','Android')} {os.environ.get('BU_MODEL','')}",
  "device": {
    "serialHash": os.environ.get("BU_SHASH","usbhash0000"),
    "manufacturer": os.environ.get("BU_MFR","Android"),
    "brand": os.environ.get("BU_BRAND","Android"),
    "model": os.environ.get("BU_MODEL","Android Device"),
    "androidVersion": os.environ.get("BU_VER","15"),
    "securityPatch": os.environ.get("BU_PATCH","Unknown"),
    "buildId": os.environ.get("BU_BUILD","Unknown"),
    "buildFingerprint": os.environ.get("BU_FP","Unknown"),
    "sdkInt": int(os.environ.get("BU_SDK") or 35),
    "kernel": os.environ.get("BU_KERNEL","Linux"),
    "bootloader": os.environ.get("BU_BOOT","unknown"),
    "selinuxMode": os.environ.get("BU_SELINUX","Enforcing")
  }
}))
PY
)"
post_json "telemetry" "$DEVICE_JSON"

# 4. Exact v1.1 Root Detection Chain:
#    adb root -> fail -> adb shell su -c id -> Magisk / KernelSU / APatch Detection -> Root Verified
echo "[STEP 4] Detecting Root Privilege (adb root -> su -c id -> Magisk/KernelSU/APatch)..."
ROOTED="false"
ROOT_TIER="unrooted"
UID_OUT="$(adb -s "$SERIAL" shell id 2>/dev/null | tr -d '\\r')"
SU_BIN="$(adb -s "$SERIAL" shell "which su 2>/dev/null" 2>/dev/null | tr -d '\\r')"
MAGISK_VER=""
ROOT_NOTE="Standard non-root ADB (read-only allowlist inspection)."

# Step 4a: Try adb root first
if adb -s "$SERIAL" root 2>/dev/null | grep -qiE "already running as root|restarting adbd as root"; then
  sleep 1
  ADB_ID="$(adb -s "$SERIAL" shell id 2>/dev/null | tr -d '\\r' || true)"
  if printf '%s' "$ADB_ID" | grep -q "uid=0"; then
    ROOTED="true"
    ROOT_TIER="adb_root"
    UID_OUT="$ADB_ID"
    ROOT_NOTE="Root Verified via adb root (uid=0). Read-Only Allowlist active."
  fi
fi

# Step 4b: Fallback to adb shell su -c id -> Magisk / KernelSU / APatch Detection
if [ "$ROOTED" = "false" ]; then
  SU_ID="$(adb -s "$SERIAL" shell "su -c id 2>/dev/null" 2>/dev/null | tr -d '\\r' || true)"
  if printf '%s' "$SU_ID" | grep -q "uid=0"; then
    ROOTED="true"
    UID_OUT="$SU_ID"
    MAGISK_VER="$(adb -s "$SERIAL" shell "su -v 2>/dev/null" 2>/dev/null | tr -d '\\r' || true)"
    if printf '%s' "$MAGISK_VER" | grep -qi "magisk" || adb -s "$SERIAL" shell "su -c 'ls /data/adb/magisk 2>/dev/null'" 2>/dev/null | grep -q "."; then
      ROOT_TIER="su_magisk"
      ROOT_NOTE="Root Verified via Magisk ($MAGISK_VER). Read-Only Allowlist active."
    elif adb -s "$SERIAL" shell "su -c 'ls /data/adb/ksu 2>/dev/null'" 2>/dev/null | grep -q "." || printf '%s' "$MAGISK_VER" | grep -qi "kernelsu"; then
      ROOT_TIER="su_kernelsu"
      ROOT_NOTE="Root Verified via KernelSU. Read-Only Allowlist active."
    elif adb -s "$SERIAL" shell "su -c 'ls /data/adb/ap 2>/dev/null'" 2>/dev/null | grep -q "." || printf '%s' "$MAGISK_VER" | grep -qi "apatch"; then
      ROOT_TIER="su_apatch"
      ROOT_NOTE="Root Verified via APatch. Read-Only Allowlist active."
    else
      ROOT_TIER="su_generic"
      ROOT_NOTE="Root Verified via su -c id ($UID_OUT). Read-Only Allowlist active."
    fi
  fi
fi

echo " -> Root Detection Result: $ROOT_TIER ($UID_OUT)"

# 5. Read-Only Strict Allowlist Inspection
#    Allowed: /data/local/tmp, /sdcard/Download, /sdcard/Android/data, /sdcard/DCIM
#    Blocked: /system, /vendor, /product, /odm, /apex
echo "[STEP 5] Running Read-Only Allowlist Inspection (blocked: /system /vendor /product /odm /apex)..."

run_ro_probe() {
  local cmd="$1"
  if [ "$ROOTED" = "true" ] && [ "$ROOT_TIER" != "adb_root" ]; then
    adb -s "$SERIAL" shell su -c "$cmd" 2>/dev/null | tr -d '\\r' || true
  else
    adb -s "$SERIAL" shell "$cmd" 2>/dev/null | tr -d '\\r' || true
  fi
}

TMP_FILES="$(run_ro_probe "ls -la /data/local/tmp 2>/dev/null | head -n 30")"
ALLOW_FIND="$(run_ro_probe "find /data/local/tmp /sdcard/Download /sdcard/Android/data /sdcard/DCIM -maxdepth 2 -type f \\( -name '*.tmp' -o -name '*.bak' -o -name '*.log' -o -name '*.lic' -o -name '*.xml' -o -mtime +30 \\) 2>/dev/null | head -n 35")"
DEVICE_POLICY_DUMP="$(run_ro_probe "dumpsys device_policy 2>/dev/null | head -n 75")"
JOB_SCHEDULE_DUMP="$(run_ro_probe "dumpsys jobscheduler 2>/dev/null | grep -E 'JOB #|Period:|Interval:|pkg=' | head -n 45")"
FAMILY_OR_MDM_PKGS="$(adb -s "$SERIAL" shell "pm list packages 2>/dev/null | grep -iE 'familylink|kids|mdm|knox|enterprise|admin|policy|bot|cron'" 2>/dev/null | tr -d '\\r' || true)"

export BU_ROOTED="$ROOTED" BU_RTIER="$ROOT_TIER" BU_UID="$UID_OUT" BU_SUBIN="$SU_BIN" BU_MAGISK="$MAGISK_VER" BU_RNOTE="$ROOT_NOTE"
export BU_TMP="$TMP_FILES" BU_EXP="$ALLOW_FIND" BU_POL="$DEVICE_POLICY_DUMP" BU_JOB="$JOB_SCHEDULE_DUMP" BU_PKGS="$FAMILY_OR_MDM_PKGS"

FULL_PAYLOAD="$(python3 - <<'PY'
import json, os, re

rooted = os.environ.get("BU_ROOTED") == "true"
artifacts = []
policy_flags = []

ALLOW_PREFIXES = ("/data/local/tmp/", "/sdcard/Download/", "/sdcard/Android/data/", "/sdcard/DCIM/")
BLOCKED_PREFIXES = ("/system", "/vendor", "/product", "/odm", "/apex")

def is_allowed(p):
    return not any(p == b or p.startswith(b + "/") for b in BLOCKED_PREFIXES)

def add_art(aid, path, cat, sev, summary, safe_del, rec):
    if not is_allowed(path):
        return
    artifacts.append({
        "id": aid,
        "path": path[:220],
        "category": cat,
        "sizeBytes": 0,
        "ageDays": 31 if cat == "expired_file" else 0,
        "permissions": "-rw-r--r--" if path.startswith("/sdcard") else "-rw-------",
        "owner": "root" if rooted and path.startswith("/data/") else "shell",
        "severity": sev,
        "summary": summary[:240],
        "removableSafe": safe_del and any(path.startswith(ap) for ap in ALLOW_PREFIXES),
        "recommendedAction": rec[:200]
    })

for idx, p in enumerate([l.strip() for l in os.environ.get("BU_EXP","").splitlines() if l.strip()]):
    lower = p.lower()
    is_lic = lower.endswith(".lic") or "license" in lower or "cert" in lower
    is_pol = lower.endswith(".xml") and ("policy" in lower or "privacy" in lower)
    cat = "fake_license" if is_lic else ("mdm_policy" if is_pol else "expired_file")
    sev = "high" if (is_lic or is_pol) else "medium"
    add_art(f"mint_exp_{idx}", p, cat, sev, f"Allowlisted artifact: {p}", True, "Queue for confirmed user cleanup")

for idx, line in enumerate([l.strip() for l in os.environ.get("BU_TMP","").splitlines() if l.strip() and not l.startswith("total ")]):
    parts = line.split()
    if len(parts) >= 8 and parts[-1] not in (".", ".."):
        full_p = f"/data/local/tmp/{parts[-1]}"
        if any(a["path"] == full_p for a in artifacts):
            continue
        perms = parts[0]
        owner = parts[2]
        is_exec = "x" in perms
        add_art(f"mint_tmp_{idx}", full_p, "root_path" if is_exec else "expired_file", "high" if is_exec else "low",
                f"Allowlisted /data/local/tmp entry owned by {owner} ({perms})", True, "Inspect before queueing cleanup")

for idx, pkg in enumerate([l.strip().replace("package:", "") for l in os.environ.get("BU_PKGS","").splitlines() if l.strip()]):
    lower = pkg.lower()
    if "familylink" in lower or "kids" in lower:
        policy_flags.append(f"Family Link / Supervision detected: {pkg} (Read-only diagnostic; never auto-removed)")
    elif "mdm" in lower or "enterprise" in lower or "knox" in lower or "admin" in lower:
        policy_flags.append(f"Enterprise / Device Admin policy package: {pkg} (Read-only diagnostic; never auto-removed)")
    else:
        policy_flags.append(f"Automation / background keyword package: {pkg}")

pol_dump = os.environ.get("BU_POL","")
if "Device Owner" in pol_dump or "Profile Owner" in pol_dump:
    policy_flags.append("Active Device Owner / Profile Owner found in dumpsys device_policy (No auto-removal)")

job_dump = os.environ.get("BU_JOB","")
if job_dump.strip():
    jobs = re.findall(r"(pkg=[^\s]+)", job_dump)
    if jobs:
        policy_flags.append(f"Scheduled background jobs detected ({len(jobs)} entries in dumpsys jobscheduler)")

log_excerpt = "\\n".join([
    "=== DEVICE_POLICY (READ-ONLY) ===",
    pol_dump[:2500],
    "=== JOBSCHEDULER (READ-ONLY) ===",
    job_dump[:2500],
    "=== ALLOWLIST_PATHS (/data/local/tmp, /sdcard/Download, /sdcard/Android/data, /sdcard/DCIM) ===",
    os.environ.get("BU_EXP","")[:2200],
])[:7800]

print(json.dumps({
    "hostOs": "linux_mint",
    "phase": "scan_complete",
    "statusMessage": f"Read-only audit complete ({len(artifacts)} allowlist items, Root: {os.environ.get('BU_RTIER')})",
    "rootStatus": {
        "rooted": rooted,
        "rootTier": os.environ.get("BU_RTIER","unrooted"),
        "uidOutput": os.environ.get("BU_UID",""),
        "suBinaryPath": os.environ.get("BU_SUBIN",""),
        "magiskVersion": os.environ.get("BU_MAGISK",""),
        "note": os.environ.get("BU_RNOTE","")
    },
    "artifacts": artifacts,
    "policyFlags": policy_flags,
    "logExcerpt": log_excerpt
}))
PY
)"

# Save local audit log to ~/.bustore/audit/
printf '%s\n' "$FULL_PAYLOAD" > "$AUDIT_FILE"
echo "[AUDIT] Local audit log saved to: $AUDIT_FILE"

post_json "telemetry" "$FULL_PAYLOAD"
echo "[SYNC] Telemetry streamed to Bu Store SSE Dashboard."
echo "Waiting for Confirmation Queue items from Bu Store UI (Ctrl+C to exit)..."

# 6. Confirmation-Gated Cleanup Queue Listener (Zero Auto Cleanup, Preview Before Execute)
while true; do
  ACTIONS_JSON="$(curl -fsS "$ORIGIN_URL/api/usb-sync/session/$TOKEN/pending-actions" 2>/dev/null || echo '{"actions":[]}')"
  PENDING_LINES="$(BU_ACT="$ACTIONS_JSON" python3 - <<'PY'
import json, os
try:
    data = json.loads(os.environ.get("BU_ACT","{}"))
    for a in data.get("actions", []):
        if a.get("status") == "pending_confirm":
            print(f"{a.get('actionId','')}\t{a.get('actionType','')}\t{a.get('target','')}\t{a.get('commandPreview','')}")
except Exception:
    pass
PY
)"
  if [ -n "$PENDING_LINES" ]; then
    echo ""
    echo "[CONFIRMATION QUEUE] Review command preview before execution:"
    printf '%s\n' "$PENDING_LINES" | while IFS=$'\t' read -r AID ATYPE ATARGET APREVIEW; do
      [ -z "$AID" ] && continue
      echo " -> Target:  $ATARGET"
      echo "    Command: $APREVIEW"
      read -r -p "    Confirm execute? [y/N]: " CONFIRM </dev/tty
      if [ "$CONFIRM" = "y" ] || [ "$CONFIRM" = "Y" ]; then
        if [ "$ATYPE" = "delete_file" ]; then
          if ! printf '%s' "$ATARGET" | grep -Eq '^[a-zA-Z0-9_./ -]+$'; then
            echo "    [BLOCKED] Invalid characters in target path."
            post_json "action-result" "{\"actionId\":\"$AID\",\"status\":\"failed\"}"
            continue
          fi
          case "$ATARGET" in
            /data/local/tmp/*|/sdcard/Download/*|/sdcard/Android/data/*|/sdcard/DCIM/*|/storage/emulated/0/Download/*|/storage/emulated/0/Android/data/*|/storage/emulated/0/DCIM/*)
              if run_ro_probe "rm -f -- '$ATARGET'"; then
                printf '{"actionId":"%s","target":"%s","status":"executed","at":"%s"}\n' "$AID" "$ATARGET" "$(date -Iseconds)" >> "$AUDIT_DIR/actions.log"
                post_json "action-result" "{\"actionId\":\"$AID\",\"status\":\"executed\"}"
                echo "    [OK] Deleted $ATARGET"
              else
                post_json "action-result" "{\"actionId\":\"$AID\",\"status\":\"failed\"}"
                echo "    [FAIL] Failed to delete $ATARGET"
              fi
              ;;
            *)
              echo "    [BLOCKED] Protected or non-allowlisted path rejected: $ATARGET"
              post_json "action-result" "{\"actionId\":\"$AID\",\"status\":\"failed\"}"
              ;;
          esac
        fi
      else
        echo "    [SKIPPED] Left untouched."
      fi
    done
  fi
  sleep 4
done
`;
}

export function generateWindows11UsbSyncScript(originUrl: string, presetToken = ''): string {
  return `# ==============================================================================
# Bu Store v1.1 — Windows 11 PowerShell USB & Read-Only Root Inspector Bridge
# Audit Log Dir: %USERPROFILE%\\.bustore\\audit\\
# ==============================================================================
param(
  [string]$Token = '${presetToken}',
  [string]$OriginUrl = '${originUrl}'
)

$ErrorActionPreference = 'Continue'
$AuditDir = Join-Path $env:USERPROFILE '.bustore\\audit'
New-Item -ItemType Directory -Force -Path $AuditDir | Out-Null
$AuditFile = Join-Path $AuditDir ("audit_" + (Get-Date -Format 'yyyyMMdd_HHmmss') + ".json")

Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host "  Bu Store v1.1 - Windows 11 USB & Read-Only Root Inspector" -ForegroundColor Cyan
Write-Host "==============================================================" -ForegroundColor Cyan

if ([string]::IsNullOrWhiteSpace($Token)) {
  $Token = Read-Host "Enter Ephemeral Pairing Token from Bu Store UI"
}
if ($Token -notmatch '^[a-f0-9]{16,48}$') {
  Write-Host "[ERROR] Invalid pairing token format." -ForegroundColor Red
  exit 1
}

function Find-Adb {
  $cmd = Get-Command adb -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $candidates = @(
    "$env:LOCALAPPDATA\\Android\\Sdk\\platform-tools\\adb.exe",
    "$env:ProgramFiles\\Android\\platform-tools\\adb.exe",
    "$env:USERPROFILE\\platform-tools\\adb.exe"
  )
  foreach ($c in $candidates) { if (Test-Path $c) { return $c } }
  return $null
}

$AdbExe = Find-Adb
if (-not $AdbExe) {
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    winget install --id Google.PlatformTools -e --accept-package-agreements --accept-source-agreements | Out-Null
    $AdbExe = Find-Adb
  }
}
if (-not $AdbExe) {
  Write-Host "[ERROR] Install Android Platform Tools (adb.exe) and rerun." -ForegroundColor Red
  exit 1
}

function Post-Telemetry($endpoint, $obj) {
  try {
    $json = $obj | ConvertTo-Json -Depth 6 -Compress
    Invoke-RestMethod -Uri "$OriginUrl/api/usb-sync/session/$Token/$endpoint" -Method Post -ContentType "application/json" -Body $json | Out-Null
  } catch {}
}

& $AdbExe start-server | Out-Null
Post-Telemetry "telemetry" @{ hostOs = "windows_11"; phase = "waiting_usb"; statusMessage = "Windows 11 bridge active. Connect Android phone via USB." }

$Serial = $null
while (-not $Serial) {
  $lines = & $AdbExe devices | Select-Object -Skip 1
  foreach ($ln in $lines) {
    if ($ln -match '^(\\S+)\\s+unauthorized') {
      Post-Telemetry "telemetry" @{ hostOs = "windows_11"; phase = "waiting_usb"; statusMessage = "Tap Allow USB Debugging on phone screen." }
    } elseif ($ln -match '^(\\S+)\\s+device$') {
      $Serial = $Matches[1]
      break
    }
  }
  if (-not $Serial) { Start-Sleep -Seconds 2 }
}

$Sha = [System.Security.Cryptography.SHA256]::Create()
$SerialBytes = [System.Text.Encoding]::UTF8.GetBytes($Serial)
$SerialHash = ([System.BitConverter]::ToString($Sha.ComputeHash($SerialBytes)) -replace '-', '').ToLower().Substring(0, 16)

$Brand = (& $AdbExe -s $Serial shell getprop ro.product.brand).Trim()
$Model = (& $AdbExe -s $Serial shell getprop ro.product.model).Trim()
$Mfr   = (& $AdbExe -s $Serial shell getprop ro.product.manufacturer).Trim()
$Ver   = (& $AdbExe -s $Serial shell getprop ro.build.version.release).Trim()
$Patch = (& $AdbExe -s $Serial shell getprop ro.build.version.security_patch).Trim()
$Build = (& $AdbExe -s $Serial shell getprop ro.build.display.id).Trim()
$Fp    = (& $AdbExe -s $Serial shell getprop ro.build.fingerprint).Trim()
$Sdk   = 35
try { $Sdk = [int]((& $AdbExe -s $Serial shell getprop ro.build.version.sdk).Trim()) } catch {}
$Kernel = (& $AdbExe -s $Serial shell uname -r).Trim()
$Selinux = (& $AdbExe -s $Serial shell getenforce).Trim()

Post-Telemetry "telemetry" @{
  hostOs = "windows_11"
  phase = "device_connected"
  statusMessage = "USB Connected: $Brand $Model"
  device = @{
    serialHash = $SerialHash
    manufacturer = $Mfr
    brand = $Brand
    model = $Model
    androidVersion = $Ver
    securityPatch = $Patch
    buildId = $Build
    buildFingerprint = $Fp
    sdkInt = $Sdk
    kernel = $Kernel
    bootloader = "unknown"
    selinuxMode = $Selinux
  }
}

# Exact v1.1 Root Chain: adb root -> su -c id -> Magisk/KernelSU/APatch
$Rooted = $false
$RootTier = "unrooted"
$UidOut = (& $AdbExe -s $Serial shell id).Trim()
$MagiskVer = ""
$RootNote = "Standard non-root ADB (read-only allowlist inspection)."

$AdbRootMsg = (& $AdbExe -s $Serial root 2>$null | Out-String)
if ($AdbRootMsg -match 'root') {
  Start-Sleep -Seconds 1
  $AdbId = (& $AdbExe -s $Serial shell id 2>$null | Out-String).Trim()
  if ($AdbId -match 'uid=0') {
    $Rooted = $true
    $RootTier = "adb_root"
    $UidOut = $AdbId
    $RootNote = "Root Verified via adb root ($UidOut)."
  }
}

if (-not $Rooted) {
  $SuId = (& $AdbExe -s $Serial shell "su -c id" 2>$null | Out-String).Trim()
  if ($SuId -match 'uid=0') {
    $Rooted = $true
    $UidOut = $SuId
    $MagiskVer = (& $AdbExe -s $Serial shell "su -v" 2>$null | Out-String).Trim()
    if ($MagiskVer -match 'magisk') { $RootTier = "su_magisk" }
    elseif ($MagiskVer -match 'kernelsu') { $RootTier = "su_kernelsu" }
    elseif ($MagiskVer -match 'apatch') { $RootTier = "su_apatch" }
    else { $RootTier = "su_generic" }
    $RootNote = "Root Verified via $RootTier ($UidOut)."
  }
}

function Run-RoProbe($cmd) {
  if ($Rooted -and $RootTier -ne 'adb_root') {
    return (& $AdbExe -s $Serial shell su -c $cmd 2>$null | Out-String)
  }
  return (& $AdbExe -s $Serial shell $cmd 2>$null | Out-String)
}

$ExpRaw = Run-RoProbe "find /data/local/tmp /sdcard/Download /sdcard/Android/data /sdcard/DCIM -maxdepth 2 -type f \\( -name '*.tmp' -o -name '*.bak' -o -name '*.log' -o -name '*.lic' -o -name '*.xml' -o -mtime +30 \\) 2>/dev/null | head -n 35"
$PolRaw = Run-RoProbe "dumpsys device_policy 2>/dev/null | head -n 65"
$JobRaw = Run-RoProbe "dumpsys jobscheduler 2>/dev/null | grep -E 'JOB #|pkg=' | head -n 40"
$PkgRaw = (& $AdbExe -s $Serial shell "pm list packages 2>/dev/null" | Out-String)

$Artifacts = @()
$Idx = 0
foreach ($line in ($ExpRaw -split "\`n")) {
  $p = $line.Trim()
  if ($p -and ($p -notmatch '^/(system|vendor|product|odm|apex)')) {
    $Artifacts += @{
      id = "win_exp_$Idx"
      path = $p
      category = if ($p -match '\\.lic$') { "fake_license" } elseif ($p -match 'policy.*\\.xml$') { "mdm_policy" } else { "expired_file" }
      sizeBytes = 0
      ageDays = 31
      permissions = "-rw-r--r--"
      owner = if ($Rooted) { "root" } else { "shell" }
      severity = "medium"
      summary = "Allowlisted artifact: $p"
      removableSafe = $true
      recommendedAction = "Queue for confirmed cleanup"
    }
    $Idx++
  }
}

$Flags = @()
if ($PolRaw -match 'Device Owner|Profile Owner') { $Flags += "Active Device Owner / Profile Owner detected (No auto-removal)" }
if ($PkgRaw -match 'familylink') { $Flags += "Family Link supervision detected (Read-only diagnostic)" }

$FinalObj = @{
  hostOs = "windows_11"
  phase = "scan_complete"
  statusMessage = "Windows 11 USB audit complete ($($Artifacts.Count) allowlist items, Root: $RootTier)"
  rootStatus = @{
    rooted = $Rooted
    rootTier = $RootTier
    uidOutput = $UidOut
    suBinaryPath = if ($Rooted) { "su" } else { "" }
    magiskVersion = $MagiskVer
    note = $RootNote
  }
  artifacts = $Artifacts
  policyFlags = $Flags
  logExcerpt = ("=== DEVICE_POLICY ===\`n" + $PolRaw.Substring(0, [Math]::Min(2500, $PolRaw.Length)) + "\`n=== JOBSCHEDULER ===\`n" + $JobRaw.Substring(0, [Math]::Min(2500, $JobRaw.Length)))
}

$FinalObj | ConvertTo-Json -Depth 6 | Out-File -FilePath $AuditFile -Encoding utf8
Write-Host "[AUDIT] Local audit log saved to: $AuditFile" -ForegroundColor Cyan
Post-Telemetry "telemetry" $FinalObj
Write-Host "[SYNC] Telemetry streamed to Bu Store SSE Dashboard." -ForegroundColor Green
`;
}

export function registerUsbSyncRoutes(
  app: Express,
  resolveRequestOrigin: (req: Request) => string
): void {
  const hub = new UsbSyncHubStore();

  app.post('/api/usb-sync/session', (req: Request, res: Response) => {
    const rawHostOs =
      req.body && typeof req.body === 'object' ? (req.body as { hostOs?: string }).hostOs : undefined;
    const hostOs: UsbHostOs =
      rawHostOs === 'windows_11' || rawHostOs === 'webusb' ? rawHostOs : 'linux_mint';
    const session = hub.createSession(hostOs);
    const originUrl = resolveRequestOrigin(req);

    // Verified Download + SHA256 + Manual Execution (Zero curl | bash)
    const linuxMintVerifiedCmd = `curl -fsSL "${originUrl}/api/usb-sync/mint.sh?token=${session.sessionId}" -o bustore-usb-sync.sh && curl -fsSL "${originUrl}/api/usb-sync/mint.sha256?token=${session.sessionId}" | sha256sum -c - && bash bustore-usb-sync.sh`;
    const windows11VerifiedCmd = `Invoke-WebRequest "${originUrl}/api/usb-sync/win11.ps1?token=${session.sessionId}" -OutFile BuStore-UsbSync.ps1; $h=(Invoke-RestMethod "${originUrl}/api/usb-sync/win11.sha256?token=${session.sessionId}").Split(" ")[0]; if((Get-FileHash BuStore-UsbSync.ps1 -Algorithm SHA256).Hash -ieq $h){ powershell -ExecutionPolicy Bypass -File .\\BuStore-UsbSync.ps1 }`;

    return res.json({
      session,
      commands: {
        linuxMintVerifiedCmd,
        windows11VerifiedCmd,
      },
    });
  });

  app.get('/api/usb-sync/session/:token', (req: Request, res: Response) => {
    const session = hub.getSession(req.params.token);
    if (!session) {
      return res.status(404).json({ error: 'USB pairing session not found or expired.' });
    }
    return res.json({ session });
  });

  app.get('/api/usb-sync/session/:token/events', (req: Request, res: Response) => {
    const token = req.params.token;
    const session = hub.getSession(token);
    if (!session) {
      return res.status(404).json({ error: 'USB pairing session not found or expired.' });
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    hub.subscribe(token, res);
    res.write(`event: session_state\ndata: ${JSON.stringify(session)}\n\n`);

    const keepalive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepalive);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepalive);
      hub.unsubscribe(token, res);
    });
  });

  app.post('/api/usb-sync/session/:token/telemetry', (req: Request, res: Response) => {
    const token = req.params.token;
    const session = hub.getSession(token);
    if (!session) {
      return res.status(404).json({ error: 'USB pairing session not found or expired.' });
    }

    try {
      const updated = applyTelemetryToSession(session, req.body);
      hub.broadcast(token, updated);
      return res.json({ ok: true, updatedAtIso: updated.updatedAtIso });
    } catch (err: unknown) {
      const status = (err as { statusCode?: number }).statusCode || 400;
      return res.status(status).json({
        error: err instanceof Error ? err.message : 'Invalid USB telemetry payload.',
      });
    }
  });

  app.post('/api/usb-sync/session/:token/confirm-purge', (req: Request, res: Response) => {
    const token = req.params.token;
    const session = hub.getSession(token);
    if (!session) {
      return res.status(404).json({ error: 'USB pairing session not found or expired.' });
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as { artifactIds?: unknown }) : {};
    const requestedIds = Array.isArray(body.artifactIds)
      ? body.artifactIds.slice(0, 50).map((v) => sanitizeText(v, 64)).filter(Boolean)
      : [];

    if (requestedIds.length === 0) {
      return res.status(400).json({ error: 'No allowlisted artifacts selected for cleanup queue.' });
    }

    const idSet = new Set(requestedIds);
    const queuedActions: UsbPendingAction[] = [];

    session.artifacts = session.artifacts.map((art) => {
      if (!idSet.has(art.id) || !art.removableSafe) return art;

      const cleanTarget = art.path.trim();
      if (isSafeCleanupPath(cleanTarget)) {
        const useSu = session.rootStatus?.rooted && cleanTarget.startsWith('/data/');
        queuedActions.push({
          actionId: `act_${crypto.randomBytes(4).toString('hex')}`,
          artifactId: art.id,
          actionType: 'delete_file',
          target: cleanTarget,
          reason: art.recommendedAction,
          commandPreview: useSu ? `adb shell su -c "rm -f '${cleanTarget}'"` : `adb shell rm -f '${cleanTarget}'`,
          status: 'pending_confirm',
        });
        return { ...art, status: 'queued' };
      }

      return art;
    });

    session.pendingActions = [
      ...session.pendingActions.filter((a) => a.status !== 'pending_confirm'),
      ...queuedActions,
    ].slice(-50);
    session.updatedAtIso = new Date().toISOString();
    hub.broadcast(token, session);

    return res.json({
      ok: true,
      queuedCount: queuedActions.length,
      actions: queuedActions,
      linuxMintScript: [
        '#!/usr/bin/env bash',
        '# Confirmed Bu Store Allowlist Cleanup Preview (Review before running)',
        ...queuedActions.map((a) => a.commandPreview),
      ].join('\n'),
    });
  });

  app.get('/api/usb-sync/session/:token/pending-actions', (req: Request, res: Response) => {
    const session = hub.getSession(req.params.token);
    if (!session) {
      return res.status(404).json({ error: 'USB pairing session not found or expired.' });
    }
    return res.json({ actions: session.pendingActions });
  });

  app.post('/api/usb-sync/session/:token/action-result', (req: Request, res: Response) => {
    const token = req.params.token;
    const session = hub.getSession(token);
    if (!session) {
      return res.status(404).json({ error: 'USB pairing session not found or expired.' });
    }
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const actionId = sanitizeText(body.actionId, 64);
    const nextStatus = body.status === 'executed' ? 'executed' : 'failed';

    const matched = session.pendingActions.find((a) => a.actionId === actionId);
    if (matched) {
      matched.status = nextStatus;
      session.artifacts = session.artifacts.map((art) =>
        art.id === matched.artifactId
          ? { ...art, status: nextStatus === 'executed' ? 'deleted' : 'failed' }
          : art
      );
      session.updatedAtIso = new Date().toISOString();
      hub.broadcast(token, session);
    }

    return res.json({ ok: true });
  });

  app.get('/api/usb-sync/mint.sh', (req: Request, res: Response) => {
    const originUrl = resolveRequestOrigin(req);
    const rawToken =
      typeof req.query.token === 'string' && TOKEN_REGEX.test(req.query.token) ? req.query.token : '';
    const script = generateLinuxMintUsbSyncScript(originUrl, rawToken);
    res.setHeader('Content-Type', 'application/x-sh; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bustore-usb-sync.sh"');
    res.send(script);
  });

  app.get('/api/usb-sync/mint.sha256', (req: Request, res: Response) => {
    const originUrl = resolveRequestOrigin(req);
    const rawToken =
      typeof req.query.token === 'string' && TOKEN_REGEX.test(req.query.token) ? req.query.token : '';
    const script = generateLinuxMintUsbSyncScript(originUrl, rawToken);
    const digest = crypto.createHash('sha256').update(script, 'utf8').digest('hex');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(`${digest}  bustore-usb-sync.sh\n`);
  });

  app.get('/api/usb-sync/win11.ps1', (req: Request, res: Response) => {
    const originUrl = resolveRequestOrigin(req);
    const rawToken =
      typeof req.query.token === 'string' && TOKEN_REGEX.test(req.query.token) ? req.query.token : '';
    const script = generateWindows11UsbSyncScript(originUrl, rawToken);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="BuStore-UsbSync.ps1"');
    res.send(script);
  });

  app.get('/api/usb-sync/win11.sha256', (req: Request, res: Response) => {
    const originUrl = resolveRequestOrigin(req);
    const rawToken =
      typeof req.query.token === 'string' && TOKEN_REGEX.test(req.query.token) ? req.query.token : '';
    const script = generateWindows11UsbSyncScript(originUrl, rawToken);
    const digest = crypto.createHash('sha256').update(script, 'utf8').digest('hex');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(`${digest}  BuStore-UsbSync.ps1\n`);
  });
}
