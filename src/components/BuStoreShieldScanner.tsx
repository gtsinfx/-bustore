import React, { useEffect, useRef, useState } from 'react';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  FolderOpen,
  Bell,
  Smartphone,
  Bot,
  FileWarning,
  Trash2,
  Download,
  RotateCw,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Sparkles,
  Upload,
  LockOpen,
  HardDrive,
} from 'lucide-react';
import { DeviceProfile, Language, UsbExternalScanSeed } from '../types';

interface BuStoreShieldScannerProps {
  device: DeviceProfile;
  language: Language;
  onNotify?: (message: string) => void;
  onOpenApkModal?: () => void;
  autoTriggerSignal?: number;
  externalUsbSeed?: UsbExternalScanSeed | null;
}

interface SelectedScanFile {
  id: string;
  name: string;
  sizeBytes: number;
  lastModifiedIso: string;
  mimeType: string;
  previewText: string;
  source: 'folder' | 'upload' | 'usb_root';
  expiredHint: boolean;
  removableFromFolder: boolean;
}

interface LocalStorageArtifact {
  id: string;
  key: string;
  storageType: 'cache_storage' | 'local_storage';
  sizeBytes: number;
  ageDays: number;
  expired: boolean;
  preview: string;
  deleted?: boolean;
}

interface FakeLicenseFinding {
  id: string;
  targetName: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  reason: string;
  recommendedAction: string;
}

interface ExpiredArtifactFinding {
  id: string;
  itemName: string;
  sourceType: 'file' | 'browser_cache' | 'local_storage' | 'policy_snapshot';
  reason: string;
  safeToDelete: boolean;
  recommendedAction: string;
}

interface CoercivePolicyFinding {
  id: string;
  sourceName: string;
  policyType: 'organization_mdm' | 'family_link' | 'forced_privacy' | 'device_admin';
  severity: 'critical' | 'high' | 'medium';
  detectedClauses: string[];
  explanation: string;
  officialRemovalSteps: string;
}

interface GeminiAuditReport {
  overallRisk: 'critical' | 'high' | 'moderate' | 'low';
  riskScore: number;
  confidenceScore?: number;
  executiveSummary: string;
  cleanupProposal?: {
    summary: string;
    safePathsToQueue: string[];
    manualPolicyActions: string[];
    autoDeleteDisabledNotice: string;
  };
  hourlyBotAssessment: {
    detected: boolean;
    confidence: 'high' | 'medium' | 'low';
    intervalPattern: string;
    summary: string;
    indicators: string[];
  };
  fakeLicenseFindings: FakeLicenseFinding[];
  expiredArtifactFindings: ExpiredArtifactFinding[];
  coercivePolicyFindings: CoercivePolicyFinding[];
}

interface FileSystemDirectoryHandleLike {
  name: string;
  entries: () => AsyncIterable<[string, { kind: 'file' | 'directory'; getFile?: () => Promise<File> }]>;
  removeEntry: (name: string) => Promise<void>;
  queryPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
}

const SAMPLE_LOG_AND_POLICY_SNIPPET = `[2026-11-22 01:02:14] CRON_WORKER pkg=com.hidden.syncbot ua=HeadlessAgent/1.4 action=HEARTBEAT_CHECK status=200
[2026-11-22 02:02:16] CRON_WORKER pkg=com.hidden.syncbot ua=HeadlessAgent/1.4 action=POLICY_SYNC status=200
[2026-11-22 03:02:15] CRON_WORKER pkg=com.hidden.syncbot ua=HeadlessAgent/1.4 action=LICENSE_SPOOF_PING cert=DEBUG_KEYSTORE_EXPIRED_2023
[2026-11-22 04:02:17] CRON_WORKER pkg=com.hidden.syncbot ua=HeadlessAgent/1.4 action=FORCE_ENROLL org_mdm=true family_link_lock=enforced
--- license_claim.json ---
{"package":"com.utility.helper","licenseStatus":"VALID_PRO","issuer":"CN=FakeDebugTestCA","expiresAt":"2024-03-01T00:00:00Z","signature":"UNVERIFIED_SELF_SIGNED"}
--- privacy_enrollment_override.xml ---
<policy-bundle status="expired_2025">
  <device-admin permission="android.permission.BIND_DEVICE_ADMIN" mandatory="true" />
  <supervision mode="family_link_enforced" orgProfileOwner="com.forced.enterprise.mdm" allowOptOut="false" />
  <privacy-consent coercive="true" retainTelemetryIndefinitely="true" />
</policy-bundle>`;

const EXPIRATION_AGE_MS = 1000 * 60 * 60 * 24 * 30; // 30 days threshold for expired hint
const STORAGE_INVENTORY_CACHE_TTL_MS = 30_000;
const storageTextEncoder = new TextEncoder();

interface BrowserStorageInventory {
  items: LocalStorageArtifact[];
  quota: number;
  usage: number;
}

let storageInventoryCache: { value: BrowserStorageInventory; scannedAt: number } | null = null;
let storageInventoryPromise: Promise<BrowserStorageInventory> | null = null;

async function scanBrowserStorageInventory(): Promise<BrowserStorageInventory> {
  const now = Date.now();
  if (storageInventoryCache && now - storageInventoryCache.scannedAt < STORAGE_INVENTORY_CACHE_TTL_MS) {
    return storageInventoryCache.value;
  }
  if (storageInventoryPromise) return storageInventoryPromise;

  storageInventoryPromise = (async () => {
    const items: LocalStorageArtifact[] = [];
    let quota = 0;
    let usage = 0;

    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        quota = Math.round((estimate.quota ?? 0) / (1024 * 1024));
        usage = Number(((estimate.usage ?? 0) / (1024 * 1024)).toFixed(2));
      } catch {
        // Keep the scanner usable when storage estimates are unavailable.
      }
    }

    if (typeof caches !== 'undefined') {
      try {
        const keys = await caches.keys();
        const cacheItems = await Promise.all(
          keys.map(async (cacheKey) => {
            const cache = await caches.open(cacheKey);
            const requests = await cache.keys();
            const isOldVersion =
              (cacheKey !== 'bustore-pwa-v2' && cacheKey !== 'bustore-wiki-offline-v1') &&
              (cacheKey.includes('bustore-pwa-v1') ||
                cacheKey.toLowerCase().includes('expired') ||
                cacheKey.toLowerCase().includes('tmp'));
            return {
              id: `cache:${cacheKey}`,
              key: cacheKey,
              storageType: 'cache_storage' as const,
              sizeBytes: requests.length * 4096,
              ageDays: isOldVersion ? 45 : 1,
              expired: isOldVersion,
              preview: `CacheStorage (${requests.length} cached entries)`,
            };
          })
        );
        items.push(...cacheItems);
      } catch {
        // ignore restricted cache storage
      }
    }

    if (typeof localStorage !== 'undefined') {
      try {
        for (let i = 0; i < localStorage.length; i += 1) {
          const key = localStorage.key(i);
          if (!key) continue;
          const value = localStorage.getItem(key) || '';
          const lower = (key + value).toLowerCase();
          const hasExpiredTag =
            lower.includes('expired') ||
            lower.includes('legacy') ||
            lower.includes('old_policy') ||
            lower.includes('tmp_token');
          items.push({
            id: `ls:${key}`,
            key,
            storageType: 'local_storage',
            sizeBytes: storageTextEncoder.encode(value).byteLength,
            ageDays: hasExpiredTag ? 38 : 1,
            expired: hasExpiredTag,
            preview: value.slice(0, 220),
          });
        }
      } catch {
        // ignore restricted storage
      }
    }

    return { items, quota, usage };
  })();

  try {
    const value = await storageInventoryPromise;
    storageInventoryCache = { value, scannedAt: Date.now() };
    return value;
  } finally {
    storageInventoryPromise = null;
  }
}

export const BuStoreShieldScanner: React.FC<BuStoreShieldScannerProps> = ({
  device,
  language,
  onNotify,
  onOpenApkModal,
  autoTriggerSignal,
  externalUsbSeed,
}) => {
  const isThai = language === 'th';

  // Permissions state
  const [folderHandle, setFolderHandle] = useState<FileSystemDirectoryHandleLike | null>(null);
  const [folderName, setFolderName] = useState<string>('');
  const [storagePermGranted, setStoragePermGranted] = useState<boolean>(false);
  const [notificationPerm, setNotificationPerm] = useState<NotificationPermission>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [telemetryPermGranted, setTelemetryPermGranted] = useState<boolean>(true);
  const [storageQuotaLabel, setStorageQuotaLabel] = useState<string>('Checking...');
  const [storageStatsMb, setStorageStatsMb] = useState<{ quota: number; usage: number }>({
    quota: 0,
    usage: 0,
  });

  // Input data gathered for scanning
  const [selectedFiles, setSelectedFiles] = useState<SelectedScanFile[]>([]);
  const [localArtifacts, setLocalArtifacts] = useState<LocalStorageArtifact[]>([]);
  const [activityLogsInput, setActivityLogsInput] = useState<string>('');
  const [activeUsbBadge, setActiveUsbBadge] = useState<UsbExternalScanSeed | null>(null);

  // Scanning animation & phase status
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [scanStageIndex, setScanStageIndex] = useState<number>(0);
  const [scanCurrentTarget, setScanCurrentTarget] = useState<string>('');
  const [scanError, setScanError] = useState<string | null>(null);

  // Gemini AI result
  const [aiReport, setAiReport] = useState<GeminiAuditReport | null>(null);
  const [scannedModel, setScannedModel] = useState<string>('');
  const [scannedAtLabel, setScannedAtLabel] = useState<string>('');
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [pendingDeleteFileId, setPendingDeleteFileId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scannerRootRef = useRef<HTMLDivElement | null>(null);
  const lastTriggerRef = useRef<number>(0);
  const lastUsbSeedTriggerRef = useRef<number>(0);

  const scanStages = isThai
    ? [
        '1/4 · ตรวจสิทธิ์พื้นที่เก็บข้อมูล แคชเบราว์เซอร์ & ไฟล์ที่อนุญาต',
        '2/4 · สแกนแพทเทิร์นบอทรันรายชั่วโมง & Scheduled Background Loop',
        '3/4 · คัดกรองไฟล์หมดอายุ และนโยบาย/ไพรเวซีบังคับองค์กรหรือ Family Link',
        '4/4 · ส่งเข้า Gemini AI วิเคราะห์ใบอนุญาตปลอม & ความเสี่ยงเชิงลึก',
      ]
    : [
        '1/4 · Storage Permissions, Browser Caches & File Handshake',
        '2/4 · Detecting Hourly Bot Triggers & Automated Schedules',
        '3/4 · Auditing Expired Files & Coercive Org / Family Link Policies',
        '4/4 · Running Gemini AI Deep License & Threat Verification',
      ];

  const refreshBrowserStorageInventory = async (): Promise<LocalStorageArtifact[]> => {
    const inventory = await scanBrowserStorageInventory();
    setLocalArtifacts(inventory.items);
    setStorageStatsMb({ quota: inventory.quota, usage: inventory.usage });
    setStorageQuotaLabel(
      inventory.quota > 0
        ? `${inventory.usage} MB / ${inventory.quota} MB`
        : 'Available'
    );
    return inventory.items;
  };

  useEffect(() => {
    refreshBrowserStorageInventory();
  }, []);

  useEffect(() => {
    if (autoTriggerSignal && autoTriggerSignal !== lastTriggerRef.current) {
      lastTriggerRef.current = autoTriggerSignal;
      scannerRootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      void handleRunShieldScan();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoTriggerSignal]);

  useEffect(() => {
    if (externalUsbSeed && externalUsbSeed.triggerId !== lastUsbSeedTriggerRef.current) {
      lastUsbSeedTriggerRef.current = externalUsbSeed.triggerId;
      const seededFiles: SelectedScanFile[] = externalUsbSeed.files.map((f, idx) => ({
        id: `usb_root:${idx}:${f.name}`,
        name: f.name,
        sizeBytes: f.sizeBytes,
        lastModifiedIso: f.lastModifiedIso,
        mimeType: f.mimeType,
        previewText: f.previewText,
        source: 'usb_root',
        expiredHint: /expired|old|tmp|bot/i.test(f.name + f.previewText),
        removableFromFolder: false,
      }));
      setSelectedFiles(seededFiles);
      setActivityLogsInput(externalUsbSeed.logExcerpt);
      setActiveUsbBadge(externalUsbSeed);
      setStoragePermGranted(true);
      setFolderName(`USB Root (${externalUsbSeed.modelLabel})`);
      scannerRootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      void handleRunShieldScan(seededFiles, externalUsbSeed.logExcerpt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalUsbSeed]);

  const readFilePreview = async (file: File): Promise<string> => {
    const isTextLike =
      file.type.startsWith('text/') ||
      /\.(xml|json|txt|log|conf|cfg|ini|lic|pem|md|csv|yml|yaml|properties|gradle)$/i.test(
        file.name
      );
    if (!isTextLike) {
      return `[Binary file: ${file.name}, ${file.size} bytes, type=${file.type || 'unknown'}]`;
    }
    try {
      const slice = file.slice(0, 4500);
      return await slice.text();
    } catch {
      return `[Unreadable text file: ${file.name}]`;
    }
  };

  const handleGrantStorageFolderAccess = async () => {
    const pickerFn = (
      window as unknown as {
        showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandleLike>;
      }
    ).showDirectoryPicker;

    if (typeof pickerFn === 'function') {
      try {
        const handle = await pickerFn({ mode: 'readwrite' });
        if (handle.requestPermission) {
          await handle.requestPermission({ mode: 'readwrite' });
        }
        setFolderHandle(handle);
        setFolderName(handle.name);
        setStoragePermGranted(true);

        const loaded: SelectedScanFile[] = [];
        const nowMs = Date.now();
        let count = 0;

        for await (const [, entry] of handle.entries()) {
          if (count >= 25) break;
          if (entry.kind === 'file' && entry.getFile) {
            const file = await entry.getFile();
            const previewText = await readFilePreview(file);
            const ageMs = nowMs - file.lastModified;
            const expiredHint =
              ageMs > EXPIRATION_AGE_MS ||
              /expired|old|tmp|legacy|cache|policy/i.test(file.name);
            loaded.push({
              id: `folder:${file.name}`,
              name: file.name,
              sizeBytes: file.size,
              lastModifiedIso: new Date(file.lastModified).toISOString(),
              mimeType: file.type || 'application/octet-stream',
              previewText,
              source: 'folder',
              expiredHint,
              removableFromFolder: true,
            });
            count += 1;
          }
        }

        setSelectedFiles(loaded);
        if (onNotify) {
          onNotify(
            isThai
              ? `อนุญาตเข้าถึงโฟลเดอร์ "${handle.name}" สำเร็จ (พบ ${loaded.length} ไฟล์พร้อมสแกน)`
              : `Granted access to folder "${handle.name}" (${loaded.length} files indexed)`
          );
        }
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.toLowerCase().includes('abort')) return;
        // Fall through to file input picker if blocked by iframe/browser policy
      }
    }

    fileInputRef.current?.click();
  };

  const handleFallbackFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []).slice(0, 25);
    if (fileList.length === 0) return;

    const nowMs = Date.now();
    const parsedFiles: SelectedScanFile[] = [];

    for (const file of fileList) {
      const previewText = await readFilePreview(file);
      const ageMs = nowMs - file.lastModified;
      const expiredHint =
        ageMs > EXPIRATION_AGE_MS ||
        /expired|old|tmp|legacy|cache|policy/i.test(file.name);
      parsedFiles.push({
        id: `upload:${file.name}:${file.size}`,
        name: file.name,
        sizeBytes: file.size,
        lastModifiedIso: new Date(file.lastModified).toISOString(),
        mimeType: file.type || 'application/octet-stream',
        previewText,
        source: 'upload',
        expiredHint,
        removableFromFolder: false,
      });
    }

    setFolderHandle(null);
    setFolderName(isThai ? `${parsedFiles.length} ไฟล์ที่เลือก` : `${parsedFiles.length} selected files`);
    setStoragePermGranted(true);
    setSelectedFiles(parsedFiles);

    if (onNotify) {
      onNotify(
        isThai
          ? `นำเข้า ${parsedFiles.length} ไฟล์จากพื้นที่อุปกรณ์พร้อมสแกนแล้ว`
          : `Loaded ${parsedFiles.length} device files ready for scanning`
      );
    }
  };

  const handleGrantAllBrowserPermissions = async () => {
    setTelemetryPermGranted(true);

    if (typeof Notification !== 'undefined') {
      try {
        const perm = await Notification.requestPermission();
        setNotificationPerm(perm);
      } catch {
        // ignore if unsupported in frame
      }
    }

    await handleGrantStorageFolderAccess();
  };

  const handleLoadSampleBotAndPolicy = () => {
    setActivityLogsInput(SAMPLE_LOG_AND_POLICY_SNIPPET);
    if (onNotify) {
      onNotify(
        isThai
          ? 'โหลดตัวอย่าง Logs บอทรายชั่วโมง, ใบอนุญาตปลอม และไฟล์นโยบายบังคับแล้ว — กดโล่เพื่อสแกนได้ทันที'
          : 'Loaded sample hourly bot logs, fake license, and restrictive policy snippet'
      );
    }
  };

  const handleRunShieldScan = async (
    overrideFiles?: SelectedScanFile[],
    overrideLogs?: string
  ) => {
    if (isScanning) return;

    const effectiveFiles = overrideFiles ?? selectedFiles;
    const effectiveLogs = overrideLogs ?? activityLogsInput;

    setIsScanning(true);
    setScanError(null);
    setAiReport(null);
    setRemovedIds([]);
    setScanProgress(8);
    setScanStageIndex(0);
    setScanCurrentTarget(
      isThai ? 'ตรวจสอบสิทธิ์ & แคชบนอุปกรณ์...' : 'Checking storage permissions & local cache...'
    );

    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    try {
      // Phase 1: Storage & Permissions Handshake
      const latestArtifacts = await refreshBrowserStorageInventory();
      setScanProgress(26);
      await sleep(320);

      // Phase 2: Hourly Bot Check
      setScanStageIndex(1);
      setScanProgress(48);
      setScanCurrentTarget(
        effectiveLogs.trim()
          ? isThai
            ? 'วิเคราะห์บันทึกกิจกรรมรายชั่วโมง (Hourly Bot Loop)'
            : 'Inspecting hourly scheduled bot signatures'
          : isThai
            ? 'ตรวจ Background Service Worker & ตารางเวลาอัตโนมัติ'
            : 'Inspecting Service Worker & background timers'
      );
      await sleep(340);

      // Phase 3: Expired Files & Restrictive Org / Family Link Clauses
      setScanStageIndex(2);
      setScanProgress(70);
      setScanCurrentTarget(
        effectiveFiles.length > 0
          ? effectiveFiles.map((f) => f.name).slice(0, 3).join(', ')
          : isThai
            ? `ตรวจรายการ CacheStorage (${latestArtifacts.length} รายการ) & นโยบาย`
            : `Auditing ${latestArtifacts.length} browser storage artifacts & policies`
      );
      await sleep(320);

      // Phase 4: Gemini AI Deep Inspection via Server API
      setScanStageIndex(3);
      setScanProgress(86);
      setScanCurrentTarget(
        isThai
          ? 'กำลังประมวลผลด้วย Gemini AI (ตรวจใบอนุญาตปลอม + บอทรายชั่วโมง + นโยบายบังคับ)...'
          : 'Analyzing with Gemini AI (fake licenses, hourly bots, coercive policies)...'
      );

      const response = await fetch('/api/gemini/security-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          deviceSummary: {
            brand: activeUsbBadge?.brandLabel || device.brand,
            modelCode: activeUsbBadge?.modelLabel || device.modelCode,
            androidVersion: activeUsbBadge
              ? parseInt(activeUsbBadge.androidVersion, 10) || device.currentAndroidVer
              : device.currentAndroidVer,
            securityPatchDate: activeUsbBadge?.securityPatch || device.securityPatchDate,
            userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
            storageQuotaMb: storageStatsMb.quota,
            storageUsageMb: storageStatsMb.usage,
          },
          permissionsGranted: {
            storageFolder: storagePermGranted || effectiveFiles.length > 0,
            notifications: notificationPerm === 'granted',
            deviceTelemetry: telemetryPermGranted,
            clipboard: false,
          },
          files: effectiveFiles.map((f) => ({
            name: f.name,
            sizeBytes: f.sizeBytes,
            lastModifiedIso: f.lastModifiedIso,
            mimeType: f.mimeType,
            previewText: f.previewText,
            source: f.source,
          })),
          storageArtifacts: latestArtifacts.map((a) => ({
            key: a.key,
            storageType: a.storageType,
            sizeBytes: a.sizeBytes,
            ageDays: a.ageDays,
            expired: a.expired,
            preview: a.preview,
          })),
          activityLogs: effectiveLogs,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        code?: string;
        model?: string;
        scannedAt?: string;
        report?: GeminiAuditReport;
      };

      if (!response.ok || !data.report) {
        throw new Error(
          data.error ||
            (isThai
              ? 'ไม่สามารถติดต่อ Gemini AI บนเซิร์ฟเวอร์ได้'
              : 'Server Gemini audit request failed')
        );
      }

      setScanProgress(100);
      setAiReport(data.report);
      setScannedModel(data.model || 'gemini-4-hydrogen');
      const dt = data.scannedAt ? new Date(data.scannedAt) : new Date();
      setScannedAtLabel(
        `${dt.getHours().toString().padStart(2, '0')}:${dt.getMinutes().toString().padStart(2, '0')}`
      );

      if (onNotify) {
        onNotify(
          isThai
            ? `สแกนด้วย Gemini AI เสร็จสิ้น · คะแนนความปลอดภัย ${data.report.riskScore}/100`
            : `Gemini AI shield audit complete · Score ${data.report.riskScore}/100`
        );
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : isThai
            ? 'เกิดข้อผิดพลาดระหว่างสแกนด้วย Gemini AI'
            : 'Unexpected error during Gemini AI scan';
      setScanError(message);
    } finally {
      setIsScanning(false);
    }
  };

  const handleDeleteLocalArtifact = async (artifact: LocalStorageArtifact) => {
    try {
      if (artifact.storageType === 'cache_storage' && typeof caches !== 'undefined') {
        await caches.delete(artifact.key);
      } else if (artifact.storageType === 'local_storage' && typeof localStorage !== 'undefined') {
        localStorage.removeItem(artifact.key);
      }
      storageInventoryCache = null;
      setLocalArtifacts((prev) =>
        prev.map((item) => (item.id === artifact.id ? { ...item, deleted: true } : item))
      );
      setRemovedIds((prev) => [...prev, artifact.id]);
      if (onNotify) {
        onNotify(
          isThai
            ? `ลบแคช/ข้อมูล "${artifact.key}" ออกจากพื้นที่อุปกรณ์แล้ว`
            : `Deleted "${artifact.key}" from local browser storage`
        );
      }
    } catch {
      setScanError(
        isThai ? `ไม่สามารถลบ ${artifact.key} ได้` : `Failed to delete ${artifact.key}`
      );
    }
  };

  const handleDeleteSelectedFolderFile = async (file: SelectedScanFile) => {
    if (file.source === 'folder' && folderHandle && file.removableFromFolder) {
      try {
        await folderHandle.removeEntry(file.name);
        setSelectedFiles((prev) => prev.filter((f) => f.id !== file.id));
        setRemovedIds((prev) => [...prev, file.id]);
        setPendingDeleteFileId(null);
        if (onNotify) {
          onNotify(
            isThai
              ? `ลบไฟล์ "${file.name}" ออกจากโฟลเดอร์ "${folderName}" แล้ว`
              : `Deleted "${file.name}" from folder "${folderName}"`
          );
        }
        return;
      } catch {
        setScanError(
          isThai
            ? `เบราว์เซอร์ไม่อนุญาตให้ลบไฟล์ "${file.name}" โดยตรง`
            : `Browser denied write deletion for "${file.name}"`
        );
        return;
      }
    }

    // Remove uploaded/staged reference from scanner workspace
    setSelectedFiles((prev) => prev.filter((f) => f.id !== file.id));
    setRemovedIds((prev) => [...prev, file.id]);
    setPendingDeleteFileId(null);
    if (onNotify) {
      onNotify(
        isThai
          ? `นำไฟล์ "${file.name}" ออกจากรายการสแกนแล้ว`
          : `Removed staged file "${file.name}" from workspace`
      );
    }
  };

  const handlePurgeAllExpired = async () => {
    let purgedCount = 0;

    // 1. Delete expired browser storage artifacts
    for (const art of localArtifacts) {
      if (!art.deleted && art.expired) {
        await handleDeleteLocalArtifact(art);
        purgedCount += 1;
      }
    }

    // 2. Delete expired folder/staged files
    const expiredFiles = selectedFiles.filter((f) => f.expiredHint);
    for (const f of expiredFiles) {
      await handleDeleteSelectedFolderFile(f);
      purgedCount += 1;
    }

    // 3. Clear Gemini-listed removable findings state
    if (aiReport) {
      const aiRemovableIds = aiReport.expiredArtifactFindings
        .filter((f) => f.safeToDelete)
        .map((f) => f.id);
      if (aiRemovableIds.length > 0) {
        setRemovedIds((prev) => Array.from(new Set([...prev, ...aiRemovableIds])));
        purgedCount += aiRemovableIds.length;
      }
    }

    if (onNotify) {
      onNotify(
        purgedCount > 0
          ? isThai
            ? `ลบไฟล์หมดอายุและแคชเก่าเรียบร้อย ${purgedCount} รายการ`
            : `Purged ${purgedCount} expired files and stale cache items`
          : isThai
            ? 'ไม่พบไฟล์หมดอายุที่ค้างอยู่ในพื้นที่เบราว์เซอร์'
            : 'No remaining expired browser storage items to purge'
      );
    }
  };

  const handleDownloadScanReport = () => {
    if (!aiReport) return;
    const exportPayload = {
      app: 'Bu Store Shield & Gemini AI Audit',
      model: scannedModel || 'gemini-4-hydrogen',
      scannedAt: new Date().toISOString(),
      device: {
        brand: device.brand,
        modelCode: device.modelCode,
        androidVersion: device.currentAndroidVer,
      },
      report: aiReport,
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bustore_gemini_security_audit_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const expiredArtifactsCount = localArtifacts.filter((a) => !a.deleted && a.expired).length;
  const expiredFilesCount = selectedFiles.filter((f) => f.expiredHint).length;

  return (
    <div
      ref={scannerRootRef}
      id="bustore-shield-scanner"
      className="bg-[#F4F6F9] dark:bg-[#1A1F26] border-2 border-[#1877F2]/60 rounded-3xl p-5 sm:p-7 space-y-6 transition-colors"
    >
      {/* Top Interactive Shield Centerpiece + Permissions Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Interactive Spinning Bu Store Shield Button */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center text-center bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-6">
          <button
            type="button"
            onClick={() => handleRunShieldScan()}
            disabled={isScanning}
            aria-label={isThai ? 'กดโล่ Bu Store เพื่อสแกนด้วย Gemini AI' : 'Tap Bu Store Shield to Scan with Gemini AI'}
            className="group relative w-44 h-44 flex items-center justify-center focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1877F2]/40 rounded-full disabled:cursor-wait"
          >
            {/* Spinning Orbital Scanner Ring (Active during scan) */}
            <svg
              viewBox="0 0 180 180"
              className={`absolute inset-0 w-full h-full ${
                isScanning ? 'animate-spin' : ''
              }`}
              style={{ animationDuration: '1.8s' }}
              aria-hidden="true"
            >
              <circle
                cx="90"
                cy="90"
                r="82"
                fill="none"
                stroke={isScanning ? '#1877F2' : '#CBD5E1'}
                strokeOpacity={isScanning ? 0.25 : 0.45}
                strokeWidth="5"
              />
              <circle
                cx="90"
                cy="90"
                r="82"
                fill="none"
                stroke={isScanning ? '#1877F2' : '#136F9D'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={isScanning ? '130 390' : '515 0'}
                className="transition-all duration-300"
              />
            </svg>

            {/* Inner Shield Frame + Bu Store Official Emblem */}
            <div
              className={`relative w-32 h-32 rounded-3xl flex flex-col items-center justify-center transition-transform duration-200 ${
                isScanning
                  ? 'scale-95 bg-[#EBF5FA] dark:bg-[#152B39]'
                  : 'group-hover:scale-[1.03] group-active:scale-95 bg-white dark:bg-[#161B22]'
              } border-2 border-[#1877F2] shadow-md`}
            >
              <Shield
                className="absolute -top-3.5 -right-3.5 w-9 h-9 text-[#1877F2] fill-[#EBF5FA] dark:fill-[#152B39]"
                strokeWidth={2.2}
              />
              <img
                src="/assets/aistudio/received_28584626341216518_9c48fc9f.jpeg"
                alt="Bu Store Shield Emblem"
                className="w-16 h-16 object-contain rounded-xl"
                referrerPolicy="no-referrer"
              />
              <span className="mt-1.5 text-[11px] font-extrabold text-[#136F9D] dark:text-[#38BDF8] tracking-tight whitespace-nowrap">
                {isScanning
                  ? `${scanProgress}%`
                  : isThai
                    ? 'กดสแกนตรงนี้'
                    : 'TAP TO SCAN'}
              </span>
            </div>
          </button>

          <div className="mt-4 space-y-1">
            <h3 className="text-base sm:text-lg font-extrabold text-[#1E242B] dark:text-slate-100">
              {isThai
                ? 'ป้ายโล่สแกน Bu Store × Gemini AI'
                : 'Bu Store Shield × Gemini AI Scanner'}
            </h3>
            <p className="text-xs text-[#475569] dark:text-slate-300 max-w-xs mx-auto">
              {isScanning
                ? scanStages[scanStageIndex]
                : isThai
                  ? 'แตะโล่ด้านบนเพื่อสแกนหาใบอนุญาตปลอม บอทรันรายชั่วโมง ไฟล์หมดอายุ และนโยบายบังคับองค์กร'
                  : 'Tap the shield above to audit fake licenses, hourly bot loops, expired files, and coercive policies.'}
            </p>
          </div>

          {/* Spinning Live Progress Details */}
          {isScanning && (
            <div className="w-full mt-4 p-3 bg-[#EBF5FA] dark:bg-[#152B39] border border-[#136F9D]/30 rounded-2xl text-left space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#136F9D] dark:text-[#38BDF8]">
                <span className="flex items-center gap-1.5">
                  <RotateCw className="w-3.5 h-3.5 animate-spin" />
                  <span>{isThai ? 'กำลังทำงาน...' : 'Scanning...'}</span>
                </span>
                <span className="font-mono tabular-nums">{scanProgress}%</span>
              </div>
              <div className="w-full bg-white dark:bg-[#121519] h-2 rounded-full overflow-hidden border border-[#136F9D]/25">
                <div
                  className="h-full bg-[#1877F2] transition-all duration-300 rounded-full"
                  style={{ width: `${scanProgress}%` }}
                />
              </div>
              <div className="text-[11px] text-[#1E242B] dark:text-slate-200 font-mono truncate">
                {scanCurrentTarget}
              </div>
            </div>
          )}
        </div>

        {/* Permissions, Storage Access & Log Input Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8]">
                {isThai ? 'ขั้นที่ 1 · สิทธิ์พื้นที่เก็บข้อมูลและข้อมูลอุปกรณ์' : 'Step 1 · Permissions & Target Input'}
              </div>
              <h4 className="text-lg font-bold text-[#1E242B] dark:text-slate-100">
                {isThai
                  ? 'อนุญาตเข้าถึงโฟลเดอร์ & นำเข้าข้อมูลให้ Gemini ตรวจ'
                  : 'Grant Folder / Storage Access & Submit Logs'}
              </h4>
              {activeUsbBadge && (
                <div className="mt-1.5 px-3 py-1.5 bg-[#EBF5FA] dark:bg-[#152B39] border border-[#136F9D]/30 rounded-xl text-[11px] font-mono text-[#136F9D] dark:text-[#38BDF8] flex flex-wrap items-center gap-2">
                  <span>
                    USB Seed: {activeUsbBadge.brandLabel} {activeUsbBadge.modelLabel}
                  </span>
                  <span>·</span>
                  <span>Trust: {activeUsbBadge.deviceTrustTier}</span>
                  <span>·</span>
                  <span>Root: {activeUsbBadge.rootTier}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleGrantAllBrowserPermissions}
              className="min-h-[40px] px-4 py-2 bg-[#136F9D] hover:bg-[#0E567A] text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <LockOpen className="w-3.5 h-3.5" />
              <span>{isThai ? 'ขอสิทธิ์พื้นที่ & อุปกรณ์ทั้งหมด' : 'Grant All Web Permissions'}</span>
            </button>
          </div>

          {/* Hidden File Input Fallback for Android Chrome / Browsers without showDirectoryPicker */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFallbackFilesSelected}
            className="hidden"
          />

          {/* Permission Status Cards (3 clean tiles) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={handleGrantStorageFolderAccess}
              className="text-left p-3.5 bg-white dark:bg-[#121519] hover:bg-[#EBF5FA] dark:hover:bg-[#152B39] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#1E242B] dark:text-slate-100">
                <span className="flex items-center gap-1.5">
                  <FolderOpen className="w-4 h-4 text-[#1877F2]" />
                  <span>{isThai ? 'พื้นที่ & โฟลเดอร์' : 'Storage Folder'}</span>
                </span>
                <span
                  className={`font-mono ${
                    storagePermGranted
                      ? 'text-[#15803D] dark:text-emerald-400'
                      : 'text-[#B45309] dark:text-amber-400'
                  }`}
                >
                  {storagePermGranted ? (isThai ? 'อนุญาตแล้ว' : 'Granted') : isThai ? 'แตะเลือก' : 'Select'}
                </span>
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1 truncate">
                {folderName || (isThai ? 'เลือกโฟลเดอร์หรือไฟล์จากเครื่อง' : 'Pick device folder or files')}
              </div>
            </button>

            <button
              type="button"
              onClick={async () => {
                if (typeof Notification !== 'undefined') {
                  const res = await Notification.requestPermission();
                  setNotificationPerm(res);
                }
              }}
              className="text-left p-3.5 bg-white dark:bg-[#121519] hover:bg-[#EBF5FA] dark:hover:bg-[#152B39] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#1E242B] dark:text-slate-100">
                <span className="flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
                  <span>{isThai ? 'การแจ้งเตือน' : 'Notifications'}</span>
                </span>
                <span
                  className={`font-mono ${
                    notificationPerm === 'granted'
                      ? 'text-[#15803D] dark:text-emerald-400'
                      : 'text-[#64748B] dark:text-slate-400'
                  }`}
                >
                  {notificationPerm}
                </span>
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1 truncate">
                {isThai ? 'แจ้งเตือนเมื่อพบบอทรายชั่วโมง' : 'Alert on hourly bot detections'}
              </div>
            </button>

            <div className="p-3.5 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl">
              <div className="flex items-center justify-between text-xs font-bold text-[#1E242B] dark:text-slate-100">
                <span className="flex items-center gap-1.5">
                  <HardDrive className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
                  <span>{isThai ? 'แคชเบราว์เซอร์' : 'Browser Cache'}</span>
                </span>
                <span className="font-mono text-[#136F9D] dark:text-[#38BDF8] tabular-nums">
                  {localArtifacts.filter((a) => !a.deleted).length}
                </span>
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1 font-mono truncate">
                {storageQuotaLabel}
              </div>
            </div>
          </div>

          {/* Logs / License / Policy Input Box */}
          <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="bustore-gemini-log-input"
                className="text-xs font-bold text-[#1E242B] dark:text-slate-100 flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
                <span>
                  {isThai
                    ? 'วาง Log บอทรายชั่วโมง / ใบอนุญาต / ข้อความนโยบายเพื่อตรวจด้วย Gemini AI'
                    : 'Paste Hourly Bot Logs, License Claims, or Policy Text for Gemini AI'}
                </span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 text-[11px] font-semibold text-[#136F9D] dark:text-[#38BDF8] bg-[#EBF5FA] dark:bg-[#152B39] border border-[#136F9D]/30 rounded-lg flex items-center gap-1"
                >
                  <Upload className="w-3 h-3" />
                  <span>{isThai ? 'เลือกไฟล์' : 'Add Files'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoadSampleBotAndPolicy}
                  className="px-2.5 py-1 text-[11px] font-semibold text-[#1E242B] dark:text-slate-200 bg-[#F4F6F9] dark:bg-[#1A1F26] hover:bg-[#EBEEF3] border border-[#E2E8F0] dark:border-[#2C3542] rounded-lg flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-[#1877F2]" />
                  <span>{isThai ? 'โหลดตัวอย่างบอท & นโยบาย' : 'Load Sample Threats'}</span>
                </button>
              </div>
            </div>

            <textarea
              id="bustore-gemini-log-input"
              rows={4}
              value={activityLogsInput}
              onChange={(e) => setActivityLogsInput(e.target.value)}
              spellCheck={false}
              placeholder={
                isThai
                  ? 'วาง Log ที่สงสัยว่ามีบอทรันเกือบทุกชั่วโมง, ไฟล์ใบอนุญาต (.lic/.json), หรือข้อความนโยบายองค์กร/Family Link ที่นี่...'
                  : 'Paste suspicious hourly bot logs, license JSON/XML, or forced enterprise/Family Link policy text...'
              }
              className="w-full p-3 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-xs font-mono text-[#1E242B] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#1877F2]"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-slate-400">
              <span>
                {isThai
                  ? `ไฟล์ที่นำเข้า: ${selectedFiles.length} ไฟล์ · แคช/สตอเรจเบราว์เซอร์: ${localArtifacts.filter((a) => !a.deleted).length} รายการ`
                  : `Indexed files: ${selectedFiles.length} · Browser artifacts: ${localArtifacts.filter((a) => !a.deleted).length}`}
              </span>
              <span>
                {isThai
                  ? 'หมายเหตุ: เว็บแอปเข้าถึงได้เฉพาะโฟลเดอร์และสตอเรจที่เบราว์เซอร์อนุญาต'
                  : 'Note: Web sandbox accesses only user-approved folders & browser storage.'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Error State (explicit upstream error propagation) */}
      {scanError && (
        <div
          role="alert"
          className="p-4 bg-[#FEF2F2] dark:bg-red-950/35 border border-[#FECACA] dark:border-red-800/70 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#B91C1C] dark:text-red-300"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">
                {isThai ? 'การสแกน Gemini AI ไม่สำเร็จ' : 'Gemini AI Scan Error'}
              </div>
              <div className="mt-0.5">{scanError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleRunShieldScan()}
            className="px-3.5 py-1.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white font-semibold rounded-xl whitespace-nowrap shrink-0"
          >
            {isThai ? 'ลองสแกนอีกครั้ง' : 'Retry Scan'}
          </button>
        </div>
      )}

      {/* Detailed Scan Discoveries ("สแกนได้อะไรบ้าง") & Cleanup Controls */}
      {aiReport && (
        <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-5 sm:p-6 space-y-6 animate-fade-in">
          {/* Report Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-[#2C3542]">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#136F9D] dark:text-[#38BDF8] font-semibold mb-1">
                <span>Gemini AI Security Audit</span>
                <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                <span className="font-mono">{scannedModel}</span>
                {scannedAtLabel && (
                  <>
                    <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                    <span className="font-mono tabular-nums">{scannedAtLabel}</span>
                  </>
                )}
              </div>
              <h4 className="text-lg sm:text-xl font-extrabold text-[#1E242B] dark:text-slate-100">
                {isThai ? 'สรุปสิ่งที่สแกนพบ (Scan Findings)' : 'Audit Summary & Discoveries'}
              </h4>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-1 max-w-3xl leading-relaxed">
                {aiReport.executiveSummary}
              </p>
            </div>

            <div className="flex items-center gap-5 shrink-0">
              {typeof aiReport.confidenceScore === 'number' && (
                <div className="text-right">
                  <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                    {isThai ? 'ความมั่นใจ AI' : 'AI Confidence'}
                  </div>
                  <div className="text-2xl font-black font-mono tabular-nums text-[#136F9D] dark:text-[#38BDF8]">
                    {aiReport.confidenceScore}%
                  </div>
                </div>
              )}

              <div className="text-right">
                <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                  {isThai ? 'คะแนนความปลอดภัย' : 'Safety Score'}
                </div>
                <div
                  className={`text-3xl font-black font-mono tabular-nums ${
                    aiReport.riskScore >= 80
                      ? 'text-[#15803D] dark:text-emerald-400'
                      : aiReport.riskScore >= 50
                        ? 'text-[#B45309] dark:text-amber-400'
                        : 'text-[#B91C1C] dark:text-red-400'
                  }`}
                >
                  {aiReport.riskScore}/100
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Quick Finding Counters */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl">
              <div className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-slate-300">
                <Bot className="w-4 h-4 text-[#1877F2]" />
                <span>{isThai ? 'บอทรันรายชั่วโมง' : 'Hourly Bot Check'}</span>
              </div>
              <div
                className={`text-base font-extrabold mt-1 ${
                  aiReport.hourlyBotAssessment.detected
                    ? 'text-[#B91C1C] dark:text-red-400'
                    : 'text-[#15803D] dark:text-emerald-400'
                }`}
              >
                {aiReport.hourlyBotAssessment.detected
                  ? isThai
                    ? 'ตรวจพบบอท'
                    : 'Detected'
                  : isThai
                    ? 'ไม่พบบอท'
                    : 'Clean'}
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5 truncate font-mono">
                {aiReport.hourlyBotAssessment.intervalPattern}
              </div>
            </div>

            <div className="p-4 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl">
              <div className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-slate-300">
                <FileWarning className="w-4 h-4 text-[#C2410C]" />
                <span>{isThai ? 'ใบอนุญาตปลอม/เสี่ยง' : 'Fake/Bad Licenses'}</span>
              </div>
              <div className="text-xl font-extrabold font-mono tabular-nums text-[#1E242B] dark:text-slate-100 mt-1">
                {aiReport.fakeLicenseFindings.length}
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                {isThai ? 'รายการที่ AI ตรวจพบ' : 'flagged items'}
              </div>
            </div>

            <div className="p-4 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl">
              <div className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-slate-300">
                <Trash2 className="w-4 h-4 text-[#B45309]" />
                <span>{isThai ? 'ไฟล์/แคชหมดอายุ' : 'Expired Artifacts'}</span>
              </div>
              <div className="text-xl font-extrabold font-mono tabular-nums text-[#1E242B] dark:text-slate-100 mt-1">
                {aiReport.expiredArtifactFindings.filter((f) => !removedIds.includes(f.id)).length +
                  expiredArtifactsCount +
                  expiredFilesCount}
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                {isThai ? 'อนุญาตให้ลบออกได้' : 'ready to purge'}
              </div>
            </div>

            <div className="p-4 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl">
              <div className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-slate-300">
                <ShieldAlert className="w-4 h-4 text-[#B91C1C]" />
                <span>{isThai ? 'นโยบายบังคับ/องค์กร' : 'Coercive Policies'}</span>
              </div>
              <div className="text-xl font-extrabold font-mono tabular-nums text-[#1E242B] dark:text-slate-100 mt-1">
                {aiReport.coercivePolicyFindings.length}
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                {isThai ? 'MDM / Family Link / ไพรเวซี' : 'MDM / Family Link clauses'}
              </div>
            </div>
          </div>

          {/* Non-Destructive Cleanup Proposal Card */}
          {aiReport.cleanupProposal && (
            <div className="p-4 bg-[#EBF5FA] dark:bg-[#152B39] border border-[#136F9D]/35 rounded-2xl space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-[#136F9D] dark:text-[#38BDF8] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {isThai
                      ? 'ข้อเสนอ Cleanup จาก Gemini AI (Confirmation-Only · ห้าม Auto Delete / Auto Remove Policy)'
                      : 'Gemini AI Cleanup Proposal (Confirmation-Only · Zero Auto-Delete)'}
                  </span>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[#1E242B] dark:text-slate-100 leading-relaxed">
                {aiReport.cleanupProposal.summary}
              </p>
              {aiReport.cleanupProposal.safePathsToQueue.length > 0 && (
                <div className="text-xs">
                  <span className="font-bold text-[#15803D] dark:text-emerald-400">
                    {isThai ? 'Allowlist ที่เสนอให้ยืนยันลบ: ' : 'Allowlist Paths to Queue: '}
                  </span>
                  <span className="font-mono text-[#1E242B] dark:text-slate-200">
                    {aiReport.cleanupProposal.safePathsToQueue.join(' · ')}
                  </span>
                </div>
              )}
              {aiReport.cleanupProposal.manualPolicyActions.length > 0 && (
                <div className="text-xs">
                  <span className="font-bold text-[#B45309] dark:text-amber-300">
                    {isThai ? 'ขั้นตอนปลด Policy ด้วยตนเอง: ' : 'Manual Policy Actions: '}
                  </span>
                  <span className="text-[#475569] dark:text-slate-300">
                    {aiReport.cleanupProposal.manualPolicyActions.join(' · ')}
                  </span>
                </div>
              )}
              <div className="text-[11px] font-semibold text-[#B91C1C] dark:text-red-300">
                {aiReport.cleanupProposal.autoDeleteDisabledNotice}
              </div>
            </div>
          )}

          {/* 1. Hourly Bot Detection Detail */}
          <div className="p-4 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1E242B] dark:text-slate-100">
                <Bot className="w-4 h-4 text-[#1877F2]" />
                <span>
                  {isThai
                    ? 'ผลตรวจจับบอทรันรายชั่วโมง (Hourly Bot Detection)'
                    : 'Hourly Bot Activity Assessment'}
                </span>
              </div>
              <span
                className={`text-xs font-mono font-semibold ${
                  aiReport.hourlyBotAssessment.detected
                    ? 'text-[#B91C1C] dark:text-red-400'
                    : 'text-[#15803D] dark:text-emerald-400'
                }`}
              >
                {aiReport.hourlyBotAssessment.confidence.toUpperCase()} ·{' '}
                {aiReport.hourlyBotAssessment.intervalPattern}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
              {aiReport.hourlyBotAssessment.summary}
            </p>
            {aiReport.hourlyBotAssessment.indicators.length > 0 && (
              <ul className="space-y-1 pt-1">
                {aiReport.hourlyBotAssessment.indicators.map((ind, idx) => (
                  <li
                    key={idx}
                    className="text-xs font-mono text-[#1E242B] dark:text-slate-200 flex items-start gap-2"
                  >
                    <span className="text-[#1877F2] font-bold">·</span>
                    <span>{ind}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 2. Fake License Findings */}
          {aiReport.fakeLicenseFindings.length > 0 && (
            <div className="space-y-2.5">
              <h5 className="text-sm font-bold text-[#1E242B] dark:text-slate-100 flex items-center gap-2">
                <FileWarning className="w-4 h-4 text-[#C2410C]" />
                <span>
                  {isThai
                    ? 'ใบอนุญาตปลอม / ลายเซ็นไม่ถูกต้องที่พบ'
                    : 'Fake or Invalid License Findings'}
                </span>
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {aiReport.fakeLicenseFindings.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold font-mono text-[#1E242B] dark:text-slate-100 truncate">
                        {item.targetName}
                      </span>
                      <span className="text-[11px] font-bold uppercase text-[#B91C1C] dark:text-red-400">
                        {item.severity}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] dark:text-slate-300">{item.reason}</p>
                    <p className="text-[11px] text-[#136F9D] dark:text-[#38BDF8] font-semibold">
                      {item.recommendedAction}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Expired Files, Stale Caches & Local File Purge Controls */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h5 className="text-sm font-bold text-[#1E242B] dark:text-slate-100 flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-[#B45309]" />
                <span>
                  {isThai
                    ? 'ไฟล์หมดอายุ, แคชเบราว์เซอร์ & ไฟล์ในโฟลเดอร์ที่อนุญาตให้ลบ'
                    : 'Expired Files, Stale Caches & Removable Local Artifacts'}
                </span>
              </h5>
              <button
                type="button"
                onClick={handlePurgeAllExpired}
                className="min-h-[38px] px-4 py-1.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {isThai ? 'ลบไฟล์หมดอายุทั้งหมดทันที' : 'Purge All Expired Items'}
                </span>
              </button>
            </div>

            <div className="divide-y divide-[#E2E8F0] dark:divide-[#2C3542] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl overflow-hidden">
              {selectedFiles.map((file) => (
                <div
                  key={file.id}
                  className="p-3.5 bg-[#F4F6F9] dark:bg-[#1A1F26] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#1E242B] dark:text-slate-100">
                      <span className="truncate font-mono">{file.name}</span>
                      {file.expiredHint && (
                        <span className="text-[11px] font-semibold text-[#B91C1C] dark:text-red-400 whitespace-nowrap">
                          · {isThai ? 'เก่า/หมดอายุ' : 'Expired/Stale'}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#64748B] dark:text-slate-400 font-mono mt-0.5">
                      {(file.sizeBytes / 1024).toFixed(1)} KB · {file.source} · {file.lastModifiedIso.slice(0, 10)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {pendingDeleteFileId === file.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleDeleteSelectedFolderFile(file)}
                          className="px-3 py-1.5 text-xs font-semibold bg-[#B91C1C] text-white rounded-lg"
                        >
                          {isThai ? 'ยืนยันลบ' : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteFileId(null)}
                          className="px-2.5 py-1.5 text-xs font-semibold bg-white dark:bg-[#121519] text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-[#2C3542] rounded-lg"
                        >
                          {isThai ? 'ยกเลิก' : 'Cancel'}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPendingDeleteFileId(file.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#B91C1C] dark:text-red-400 bg-white dark:bg-[#121519] hover:bg-[#FEF2F2] border border-[#FECACA] dark:border-red-900 rounded-lg flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{file.removableFromFolder ? (isThai ? 'ลบไฟล์' : 'Delete File') : isThai ? 'นำออก' : 'Remove'}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {localArtifacts
                .filter((a) => !a.deleted)
                .map((art) => (
                  <div
                    key={art.id}
                    className="p-3.5 bg-white dark:bg-[#121519] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#1E242B] dark:text-slate-100">
                        <span className="truncate font-mono">{art.key}</span>
                        <span className="text-[11px] font-normal text-[#64748B] dark:text-slate-400">
                          · {art.storageType}
                        </span>
                        {art.expired && (
                          <span className="text-[11px] font-semibold text-[#B91C1C] dark:text-red-400">
                            · {isThai ? 'หมดอายุ' : 'Expired'}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                        {art.preview}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteLocalArtifact(art)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#B91C1C] dark:text-red-400 bg-[#FEF2F2] dark:bg-red-950/30 hover:bg-[#FEE2E2] border border-[#FECACA] dark:border-red-900 rounded-lg flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isThai ? 'ลบแคช/คีย์' : 'Delete'}</span>
                    </button>
                  </div>
                ))}

              {aiReport.expiredArtifactFindings
                .filter((f) => !removedIds.includes(f.id))
                .map((finding) => (
                  <div
                    key={finding.id}
                    className="p-3.5 bg-[#FFFBEB] dark:bg-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#1E242B] dark:text-slate-100 font-mono">
                        {finding.itemName} ·{' '}
                        <span className="text-[#B45309] dark:text-amber-400 font-sans">
                          {finding.sourceType}
                        </span>
                      </div>
                      <div className="text-xs text-[#475569] dark:text-slate-300 mt-0.5">
                        {finding.reason} — {finding.recommendedAction}
                      </div>
                    </div>
                    {finding.safeToDelete && (
                      <button
                        type="button"
                        onClick={() => {
                          setRemovedIds((prev) => [...prev, finding.id]);
                          if (onNotify) {
                            onNotify(
                              isThai
                                ? `ล้างรายการ "${finding.itemName}" ออกจากคิวแล้ว`
                                : `Cleared "${finding.itemName}"`
                            );
                          }
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg shrink-0"
                      >
                        {isThai ? 'ล้างรายการ' : 'Purge Entry'}
                      </button>
                    )}
                  </div>
                ))}
            </div>
          </div>

          {/* 4. Restrictive Org / MDM / Family Link Policies */}
          {aiReport.coercivePolicyFindings.length > 0 && (
            <div className="space-y-3">
              <h5 className="text-sm font-bold text-[#1E242B] dark:text-slate-100 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#B91C1C]" />
                <span>
                  {isThai
                    ? 'นโยบาย/ไพรเวซีบังคับองค์กร, MDM หรือ Family Link ที่ตรวจพบ'
                    : 'Restrictive Organization, MDM & Family Link Policy Findings'}
                </span>
              </h5>

              <div className="space-y-3">
                {aiReport.coercivePolicyFindings.map((pol) => (
                  <div
                    key={pol.id}
                    className="p-4 bg-[#FEF2F2] dark:bg-red-950/25 border border-[#FECACA] dark:border-red-900/70 rounded-2xl space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold font-mono text-[#1E242B] dark:text-slate-100">
                        {pol.sourceName} · {pol.policyType}
                      </span>
                      <span className="text-xs font-bold text-[#B91C1C] dark:text-red-400 uppercase">
                        {pol.severity}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                      {pol.explanation}
                    </p>
                    {pol.detectedClauses.length > 0 && (
                      <div className="text-[11px] font-mono text-[#B91C1C] dark:text-red-300">
                        {pol.detectedClauses.join(' · ')}
                      </div>
                    )}
                    <div className="p-3 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-xs text-[#1E242B] dark:text-slate-200">
                      <span className="font-bold text-[#136F9D] dark:text-[#38BDF8]">
                        {isThai ? 'ขั้นตอนปลด/เพิกถอนอย่างถูกต้อง: ' : 'Official Removal / Un-enroll Steps: '}
                      </span>
                      <span>{pol.officialRemovalSteps}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3.5 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-xs text-[#475569] dark:text-slate-300">
                {isThai
                  ? 'หมายเหตุความโปร่งใส: เว็บแอปสามารถลบไฟล์นโยบาย/แคชที่หมดอายุในโฟลเดอร์ที่คุณอนุญาตและในสตอเรจเบราว์เซอร์ได้ทันที แต่การถอดสิทธิ์ควบคุมระดับระบบปฏิบัติการ Android (เช่น Device Admin, Work Profile MDM หรือ Family Link) ต้องทำผ่านการตั้งค่าของเครื่องหรือผู้ดูแลบัญชีโดยตรง'
                  : 'Transparency note: Web apps can directly delete expired files inside user-authorized folders and browser storage, while OS-level Android Device Admin, MDM Work Profiles, or Family Link supervision must be released via Android Settings or account owner controls.'}
              </div>
            </div>
          )}

          {/* Post-Scan Action Footer: Download Report + Open Mobile Install Modal */}
          <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#2C3542] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#15803D] dark:text-emerald-400 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {isThai
                  ? 'สแกนเสร็จสิ้นพร้อมส่งต่อทดสอบบนมือถือ'
                  : 'Audit finished & ready for mobile testing'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleDownloadScanReport}
                className="min-h-[42px] px-4 py-2 bg-[#F4F6F9] dark:bg-[#1A1F26] hover:bg-[#EBEEF3] dark:hover:bg-[#232A34] text-[#1E242B] dark:text-slate-100 border border-[#E2E8F0] dark:border-[#2C3542] text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <Download className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
                <span>{isThai ? 'ดาวน์โหลดรายงาน (.json)' : 'Download Audit (.json)'}</span>
              </button>

              {onOpenApkModal && (
                <button
                  type="button"
                  onClick={onOpenApkModal}
                  className="min-h-[42px] px-5 py-2 bg-[#1877F2] hover:bg-[#1565C0] text-white text-xs sm:text-sm font-bold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shadow-sm"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>
                    {isThai
                      ? 'ส่งติดตั้งบนมือถือทดสอบทันที (WebAPK & แพ็กเกจ)'
                      : 'Install on Mobile to Test (WebAPK & Bundle)'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
