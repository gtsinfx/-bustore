import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import { registerUsbSyncRoutes } from './serverUsbSync.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

interface ScannedFileInput {
  name: string;
  sizeBytes: number;
  lastModifiedIso?: string;
  mimeType?: string;
  previewText?: string;
  source?: 'folder' | 'upload' | 'manifest' | 'usb_root';
}

interface StorageArtifactInput {
  key: string;
  storageType: 'cache_storage' | 'local_storage' | 'indexed_snapshot';
  sizeBytes?: number;
  ageDays?: number;
  expired?: boolean;
  preview?: string;
}

interface SecurityScanRequestBody {
  language?: 'th' | 'en';
  deviceSummary?: {
    brand?: string;
    modelCode?: string;
    androidVersion?: number;
    securityPatchDate?: string;
    userAgent?: string;
    storageQuotaMb?: number;
    storageUsageMb?: number;
  };
  permissionsGranted?: {
    storageFolder?: boolean;
    notifications?: boolean;
    deviceTelemetry?: boolean;
    clipboard?: boolean;
  };
  files?: ScannedFileInput[];
  storageArtifacts?: StorageArtifactInput[];
  activityLogs?: string;
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(new Error('GEMINI_API_KEY is not configured in the server environment.'), {
      statusCode: 500,
      code: 'API_KEY_MISSING',
    });
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.slice(0, maxLen);
}

function validateScanPayload(raw: unknown): SecurityScanRequestBody {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw Object.assign(new Error('Invalid JSON request payload.'), {
      statusCode: 400,
      code: 'INVALID_PAYLOAD',
    });
  }

  const body = raw as Record<string, unknown>;
  const language = body.language === 'en' ? 'en' : 'th';

  const rawDevice =
    body.deviceSummary && typeof body.deviceSummary === 'object' && !Array.isArray(body.deviceSummary)
      ? (body.deviceSummary as Record<string, unknown>)
      : {};

  const rawPerms =
    body.permissionsGranted &&
    typeof body.permissionsGranted === 'object' &&
    !Array.isArray(body.permissionsGranted)
      ? (body.permissionsGranted as Record<string, unknown>)
      : {};

  const rawFiles = Array.isArray(body.files) ? body.files.slice(0, 35) : [];
  const files: ScannedFileInput[] = rawFiles
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((f) => ({
      name: sanitizeString(f.name, 160),
      sizeBytes: typeof f.sizeBytes === 'number' && Number.isFinite(f.sizeBytes) ? Math.max(0, f.sizeBytes) : 0,
      lastModifiedIso: sanitizeString(f.lastModifiedIso, 48),
      mimeType: sanitizeString(f.mimeType, 80),
      previewText: sanitizeString(f.previewText, 4500),
      source:
        f.source === 'folder' ||
        f.source === 'upload' ||
        f.source === 'manifest' ||
        f.source === 'usb_root'
          ? f.source
          : 'upload',
    }));

  const rawArtifacts = Array.isArray(body.storageArtifacts)
    ? body.storageArtifacts.slice(0, 50)
    : [];
  const storageArtifacts: StorageArtifactInput[] = rawArtifacts
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((a) => ({
      key: sanitizeString(a.key, 160),
      storageType:
        a.storageType === 'cache_storage' ||
        a.storageType === 'local_storage' ||
        a.storageType === 'indexed_snapshot'
          ? a.storageType
          : 'local_storage',
      sizeBytes: typeof a.sizeBytes === 'number' && Number.isFinite(a.sizeBytes) ? Math.max(0, a.sizeBytes) : 0,
      ageDays: typeof a.ageDays === 'number' && Number.isFinite(a.ageDays) ? Math.max(0, a.ageDays) : 0,
      expired: Boolean(a.expired),
      preview: sanitizeString(a.preview, 600),
    }));

  return {
    language,
    deviceSummary: {
      brand: sanitizeString(rawDevice.brand, 60),
      modelCode: sanitizeString(rawDevice.modelCode, 80),
      androidVersion:
        typeof rawDevice.androidVersion === 'number' && Number.isFinite(rawDevice.androidVersion)
          ? rawDevice.androidVersion
          : 15,
      securityPatchDate: sanitizeString(rawDevice.securityPatchDate, 40),
      userAgent: sanitizeString(rawDevice.userAgent, 260),
      storageQuotaMb:
        typeof rawDevice.storageQuotaMb === 'number' && Number.isFinite(rawDevice.storageQuotaMb)
          ? rawDevice.storageQuotaMb
          : 0,
      storageUsageMb:
        typeof rawDevice.storageUsageMb === 'number' && Number.isFinite(rawDevice.storageUsageMb)
          ? rawDevice.storageUsageMb
          : 0,
    },
    permissionsGranted: {
      storageFolder: Boolean(rawPerms.storageFolder),
      notifications: Boolean(rawPerms.notifications),
      deviceTelemetry: Boolean(rawPerms.deviceTelemetry),
      clipboard: Boolean(rawPerms.clipboard),
    },
    files,
    storageArtifacts,
    activityLogs: sanitizeString(body.activityLogs, 8000),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      version: '2.6.2',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  const resolveRequestOrigin = (req: Request): string => {
    const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
      .split(',')[0]
      .trim()
      .replace(/[^a-z]/gi, '');
    const proto = rawProto === 'http' ? 'http' : 'https';
    const rawHost = String(req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3000')
      .split(',')[0]
      .trim()
      .replace(/[^a-zA-Z0-9.:_-]/g, '');
    return `${proto}://${rawHost}`;
  };

  registerUsbSyncRoutes(app, resolveRequestOrigin);

  app.get('/api/installers/linux-mint.sh', (req: Request, res: Response) => {
    const originUrl = resolveRequestOrigin(req);
    const script = `#!/usr/bin/env bash
set -euo pipefail

APP_URL="${originUrl}"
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
[ -z "$EXEC_CMD" ] && EXEC_CMD="xdg-open $APP_URL"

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
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true
echo "Done! Launch Bu Store from Linux Mint Menu or Desktop."
`;
    res.setHeader('Content-Type', 'application/x-sh; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="install-bustore-mint.sh"');
    res.send(script);
  });

  app.get('/api/installers/bustore.desktop', (req: Request, res: Response) => {
    const originUrl = resolveRequestOrigin(req);
    const desktop = `[Desktop Entry]
Version=1.0
Type=Application
Name=Bu Store
GenericName=Android Policy Guard & Update Hub
Comment=Bu Store Desktop App (Linux Mint App Mode)
Exec=sh -c 'for b in google-chrome chromium chromium-browser microsoft-edge brave-browser; do if command -v "$b" >/dev/null 2>&1; then exec "$b" --app="${originUrl}" --class=BuStoreDesktop; fi; done; exec xdg-open "${originUrl}"'
Icon=bustore
Terminal=false
Categories=Network;Development;Security;Utility;
StartupWMClass=BuStoreDesktop
StartupNotify=true
`;
    res.setHeader('Content-Type', 'application/x-desktop; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bustore.desktop"');
    res.send(desktop);
  });

  app.get('/api/installers/windows11.ps1', (req: Request, res: Response) => {
    const originUrl = resolveRequestOrigin(req);
    const ps1 = `# Bu Store Desktop Installer for Windows 11
$ErrorActionPreference = 'Stop'
$AppUrl = '${originUrl}'
$AppDir = Join-Path $env:LOCALAPPDATA 'BuStoreDesktop'
New-Item -ItemType Directory -Force -Path $AppDir | Out-Null
try { Invoke-WebRequest -Uri "$AppUrl/pwa-512x512.png" -OutFile (Join-Path $AppDir 'bustore.png') -UseBasicParsing } catch {}
$Candidates = @(
  "$env:ProgramFiles (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe",
  "$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe",
  "$env:LOCALAPPDATA\\Google\\Chrome\\Application\\chrome.exe",
  "$env:ProgramFiles\\BraveSoftware\\Brave-Browser\\Application\\brave.exe"
)
$BrowserExe = $Candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $BrowserExe) { Start-Process $AppUrl; exit 0 }
$Shell = New-Object -ComObject WScript.Shell
foreach ($Lnk in @((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Bu Store.lnk'), (Join-Path "$env:APPDATA\\Microsoft\\Windows\\Start Menu\\Programs" 'Bu Store.lnk'))) {
  $S = $Shell.CreateShortcut($Lnk)
  $S.TargetPath = $BrowserExe
  $S.Arguments = "--app=$AppUrl --new-window"
  $S.WorkingDirectory = $AppDir
  $S.Description = 'Bu Store Desktop App'
  $S.IconLocation = "$BrowserExe,0"
  $S.Save()
}
Start-Process $BrowserExe "--app=$AppUrl --new-window"
`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="Install-BuStore-Win11.ps1"');
    res.send(ps1);
  });

  app.get('/api/installers/windows11.bat', (req: Request, res: Response) => {
    const originUrl = resolveRequestOrigin(req);
    const bat = `@echo off\r\nsetlocal\r\nset "APP_URL=${originUrl}"\r\nset "BROWSER="\r\nif exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"\r\nif not defined BROWSER if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"\r\nif not defined BROWSER if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"\r\nif not defined BROWSER if exist "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER=%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe"\r\nif not defined BROWSER (start "" "%APP_URL%" & exit /b 0)\r\npowershell -NoProfile -ExecutionPolicy Bypass -Command "$s=New-Object -ComObject WScript.Shell; foreach($p in @([Environment]::GetFolderPath('Desktop')+'\\\\Bu Store.lnk', $env:APPDATA+'\\\\Microsoft\\\\Windows\\\\Start Menu\\\\Programs\\\\Bu Store.lnk')){$k=$s.CreateShortcut($p); $k.TargetPath='%BROWSER%'; $k.Arguments='--app=%APP_URL% --new-window'; $k.IconLocation='%BROWSER%,0'; $k.Save()}"\r\nstart "" "%BROWSER%" "--app=%APP_URL% --new-window"\r\nexit /b 0\r\n`;
    res.setHeader('Content-Type', 'application/x-bat; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="BuStore-Win11-Setup.bat"');
    res.send(bat);
  });

  app.post('/api/gemini/security-scan', async (req: Request, res: Response) => {
    try {
      const payload = validateScanPayload(req.body);
      const ai = createGeminiClient();
      const isThai = payload.language === 'th';

      const systemInstruction = isThai
        ? [
            'คุณคือผู้เชี่ยวชาญด้านความปลอดภัยแอนดรอยด์และระบบเว็บของ Bu Store (v1.1 Read-Only Audit).',
            'หน้าที่ของคุณคือวิเคราะห์ข้อมูลที่ผู้ใช้ส่งมา (รายชื่อไฟล์/ข้อความไฟล์ Manifest/ใบอนุญาต/บันทึกกิจกรรมรายชั่วโมง/แคชที่หมดอายุ/ข้อกำหนดนโยบาย/ข้อมูลจาก USB Root Inspector) อย่างตรงไปตรงมาและแม่นยำตามหลักฐานจริงในข้อมูลที่ได้รับเท่านั้น:',
            '1) ตรวจหาใบอนุญาตปลอม คีย์หมดอายุ ลายเซ็น debug/self-signed หรือสิทธิ์ไม่ตรงตามวัตถุประสงค์ (fakeLicenseFindings).',
            '2) ตรวจหาพฤติกรรมบอทรันอัตโนมัติทุกชั่วโมงหรือรอบซ้ำสม่ำเสมอจาก timestamp/log/cron/WorkManager/JobScheduler (hourlyBotAssessment).',
            '3) ระบุไฟล์หรือแคชที่หมดอายุ/ไฟล์นโยบายเก่าที่สามารถเสนอเข้า Confirmation Queue เพื่อลบออกได้จากโฟลเดอร์ที่อนุญาตเท่านั้น (/data/local/tmp, /sdcard/Download, /sdcard/Android/data, /sdcard/DCIM) ห้ามลบพาร์ติชันระบบ (expiredArtifactFindings).',
            '4) ตรวจหาข้อกำหนดหรือไฟล์นโยบาย/ไพรเวซีที่บังคับผู้ใช้เข้าสู่องค์กร (MDM/Device Admin/profileOwner) หรือ Family Link/supervision (coercivePolicyFindings) พร้อมอธิบายผลกระทบและขั้นตอนปลด/เพิกถอนอย่างถูกต้อง (ห้าม Auto Remove Policy หรือแฮกเลี่ยงระบบโดยเด็ดขาด).',
            '5) ประเมินคะแนนความมั่นใจของผลวิเคราะห์ (confidenceScore 0-100) และสร้าง Cleanup Proposal ที่ต้องให้ผู้ใช้ยืนยันเองเท่านั้น (ห้าม Auto Delete / ห้าม Auto Remove Policy).',
            'ตอบเป็น JSON ที่ตรงตาม responseSchema และเขียนคำอธิบายทั้งหมดเป็นภาษาไทยที่ชัดเจน กระชับ อ่านง่าย.',
          ].join(' ')
        : [
            'You are an Android and web security compliance auditor for Bu Store (v1.1 Read-Only Audit).',
            'Analyze ONLY the evidence present in the submitted payload (selected files, manifests, license snippets, hourly activity logs, local storage/cache artifacts, USB Root inspection allowlist paths, and policy clauses):',
            '1) Identify fake, forged, expired, debug, or mismatched licenses and certificates (fakeLicenseFindings).',
            '2) Detect hourly bot loops or automated scheduled runs from log timestamps, cron/WorkManager/JobScheduler patterns, or repetitive user-agents (hourlyBotAssessment).',
            '3) Identify expired cache artifacts, stale policy snapshots, and outdated local files inside allowlisted paths safe to propose for the user Confirmation Queue (expiredArtifactFindings).',
            '4) Flag coercive organization MDM, Device Admin, or Family Link supervision clauses found in submitted configs/policies (coercivePolicyFindings), explain their impact, and provide manual legitimate OS/admin removal steps (NEVER auto-remove policy).',
            '5) Provide a calibrated confidenceScore (0-100) and a structured non-destructive cleanupProposal that explicitly enforces zero auto-delete and zero auto-policy-removal.',
            'Return strict JSON matching the schema in clear, concise English.',
          ].join(' ');

      const promptContent = JSON.stringify({
        scanTimestampIso: new Date().toISOString(),
        deviceSummary: payload.deviceSummary,
        permissionsGranted: payload.permissionsGranted,
        filesCount: payload.files?.length ?? 0,
        files: payload.files,
        storageArtifactsCount: payload.storageArtifacts?.length ?? 0,
        storageArtifacts: payload.storageArtifacts,
        activityLogs: payload.activityLogs || '(No custom activity log pasted)',
      });

      const requestParams = {
        model: 'gemini-4-hydrogen',
        contents: `Analyze the following device workspace, local storage artifacts, uploaded files, and activity logs for fake licenses, hourly bot runs, expired policy/cache files, and restrictive org/MDM/Family Link policy clauses:\n\n${promptContent}`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallRisk: {
                type: Type.STRING,
                description: 'One of: critical, high, moderate, low',
              },
              riskScore: {
                type: Type.INTEGER,
                description: 'Safety & transparency score from 0 (worst) to 100 (cleanest)',
              },
              confidenceScore: {
                type: Type.INTEGER,
                description: 'Calibrated AI assessment confidence from 0 to 100 based on evidence completeness',
              },
              executiveSummary: {
                type: Type.STRING,
                description: '2-3 sentence summary of what the scan found across licenses, bots, expired caches, and policies',
              },
              cleanupProposal: {
                type: Type.OBJECT,
                properties: {
                  summary: {
                    type: Type.STRING,
                    description: 'Concise proposal explaining which allowlisted artifacts can be queued for confirmation and why protected OS/policy paths are excluded',
                  },
                  safePathsToQueue: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  manualPolicyActions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  autoDeleteDisabledNotice: {
                    type: Type.STRING,
                    description: 'Explicit reminder that auto-delete and auto-policy-removal are disabled and user confirmation is required',
                  },
                },
                required: [
                  'summary',
                  'safePathsToQueue',
                  'manualPolicyActions',
                  'autoDeleteDisabledNotice',
                ],
              },
              hourlyBotAssessment: {
                type: Type.OBJECT,
                properties: {
                  detected: { type: Type.BOOLEAN },
                  confidence: {
                    type: Type.STRING,
                    description: 'One of: high, medium, low',
                  },
                  intervalPattern: {
                    type: Type.STRING,
                    description: 'Detected cadence e.g. ~60 min hourly trigger or None detected',
                  },
                  summary: { type: Type.STRING },
                  indicators: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['detected', 'confidence', 'intervalPattern', 'summary', 'indicators'],
              },
              fakeLicenseFindings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    targetName: { type: Type.STRING },
                    severity: {
                      type: Type.STRING,
                      description: 'One of: critical, high, medium, low',
                    },
                    reason: { type: Type.STRING },
                    recommendedAction: { type: Type.STRING },
                  },
                  required: ['id', 'targetName', 'severity', 'reason', 'recommendedAction'],
                },
              },
              expiredArtifactFindings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    itemName: { type: Type.STRING },
                    sourceType: {
                      type: Type.STRING,
                      description: 'One of: file, browser_cache, local_storage, policy_snapshot',
                    },
                    reason: { type: Type.STRING },
                    safeToDelete: { type: Type.BOOLEAN },
                    recommendedAction: { type: Type.STRING },
                  },
                  required: ['id', 'itemName', 'sourceType', 'reason', 'safeToDelete', 'recommendedAction'],
                },
              },
              coercivePolicyFindings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    sourceName: { type: Type.STRING },
                    policyType: {
                      type: Type.STRING,
                      description: 'One of: organization_mdm, family_link, forced_privacy, device_admin',
                    },
                    severity: {
                      type: Type.STRING,
                      description: 'One of: critical, high, medium',
                    },
                    detectedClauses: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    explanation: { type: Type.STRING },
                    officialRemovalSteps: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'sourceName',
                    'policyType',
                    'severity',
                    'detectedClauses',
                    'explanation',
                    'officialRemovalSteps',
                  ],
                },
              },
            },
            required: [
              'overallRisk',
              'riskScore',
              'confidenceScore',
              'executiveSummary',
              'cleanupProposal',
              'hourlyBotAssessment',
              'fakeLicenseFindings',
              'expiredArtifactFindings',
              'coercivePolicyFindings',
            ],
          },
        },
      };

      let responseText: string | undefined;
      let lastErr: unknown;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          const response = await ai.models.generateContent(requestParams);
          responseText = response.text?.trim();
          lastErr = undefined;
          break;
        } catch (callErr: unknown) {
          lastErr = callErr;
          const errMsg = callErr instanceof Error ? callErr.message : String(callErr);
          const isTransient = errMsg.includes('503') || errMsg.includes('UNAVAILABLE');
          if (!isTransient || attempt === 2) {
            throw callErr;
          }
          await new Promise((resolve) => setTimeout(resolve, 750 * (attempt + 1)));
        }
      }

      if (lastErr) {
        throw lastErr;
      }

      const rawText = responseText;
      if (!rawText) {
        return res.status(502).json({
          error: 'Gemini returned an empty audit response.',
          code: 'EMPTY_AI_RESPONSE',
        });
      }

      const parsed = JSON.parse(rawText);
      return res.json({
        model: 'gemini-4-hydrogen',
        scannedAt: new Date().toISOString(),
        report: parsed,
      });
    } catch (err: unknown) {
      const errorObj = err as { statusCode?: number; status?: number; code?: string; message?: string };
      let status = errorObj.statusCode || errorObj.status || 502;
      let message = errorObj.message || 'Failed to complete Gemini AI security audit.';
      try {
        const maybeJson = JSON.parse(message) as { error?: { code?: number; message?: string } };
        if (maybeJson?.error?.message) {
          message = maybeJson.error.message;
          if (typeof maybeJson.error.code === 'number') {
            status = maybeJson.error.code;
          }
        }
      } catch {
        // leave non-JSON message as-is
      }
      return res.status(status >= 400 && status < 600 ? status : 502).json({
        error: message,
        code: errorObj.code || 'GEMINI_AUDIT_ERROR',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Bu Store server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Bu Store server:', err);
  process.exit(1);
});
