import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Usb,
  Terminal,
  Laptop,
  ShieldCheck,
  ShieldAlert,
  Copy,
  Check,
  Download,
  RefreshCw,
  Search,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Trash2,
  CloudUpload,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Cpu,
  HardDrive,
  FileCheck2,
  Clock,
  FolderLock,
} from 'lucide-react';
import {
  BrandId,
  DeviceTrustTier,
  Language,
  UsbArtifactCategory,
  UsbExternalScanSeed,
  UsbHostOs,
  UsbInspectedArtifact,
  UsbRootTier,
  UsbSyncSessionState,
} from '../types';
import { useFirebase } from '../context/FirebaseContext';
import { sanitizeUsbBrand } from '../firebase';
import { connectAndroidViaWebUsb, isWebUsbSupported } from '../utils/webUsbAdb';

interface UsbRootSyncPanelProps {
  language: Language;
  onNotify?: (message: string) => void;
  onDetectedBrand?: (brand: BrandId) => void;
  onSendToGeminiShield?: (seed: UsbExternalScanSeed) => void;
}

type ArtifactFilter = 'all' | 'expired' | 'policy' | 'bot' | 'root';

const ALLOWLIST_PATHS = [
  '/data/local/tmp',
  '/sdcard/Download',
  '/sdcard/Android/data',
  '/sdcard/DCIM',
];

const BLOCKED_SYSTEM_PATHS = ['/system', '/vendor', '/product', '/odm', '/apex'];

export const UsbRootSyncPanel: React.FC<UsbRootSyncPanelProps> = ({
  language,
  onNotify,
  onDetectedBrand,
  onSendToGeminiShield,
}) => {
  const isThai = language === 'th';
  const { user, signInWithGoogle, usbDeviceScans, saveUsbDeviceScan, deleteUsbDeviceScan } =
    useFirebase();

  const [hostOs, setHostOs] = useState<UsbHostOs>('linux_mint');
  const [session, setSession] = useState<UsbSyncSessionState | null>(null);
  const [commands, setCommands] = useState<{
    linuxMintVerifiedCmd: string;
    windows11VerifiedCmd: string;
  }>({
    linuxMintVerifiedCmd: '',
    windows11VerifiedCmd: '',
  });
  const [ttlRemainingSec, setTtlRemainingSec] = useState<number>(900);
  const [isCreatingSession, setIsCreatingSession] = useState<boolean>(false);
  const [copiedCmd, setCopiedCmd] = useState<boolean>(false);
  const [webUsbBusy, setWebUsbBusy] = useState<boolean>(false);
  const [usbError, setUsbError] = useState<string | null>(null);

  const [filterMode, setFilterMode] = useState<ArtifactFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedPurgeIds, setSelectedPurgeIds] = useState<string[]>([]);
  const [showConfirmPurgeModal, setShowConfirmPurgeModal] = useState<boolean>(false);
  const [isSubmittingPurge, setIsSubmittingPurge] = useState<boolean>(false);
  const [cleanupScriptPreview, setCleanupScriptPreview] = useState<string>('');
  const [isSavingCloud, setIsSavingCloud] = useState<boolean>(false);

  const eventSourceRef = useRef<EventSource | null>(null);
  const lastAutoSyncedBrandRef = useRef<string>('');

  const closeStream = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  const createNewSession = useCallback(
    async (targetOs: UsbHostOs) => {
      setIsCreatingSession(true);
      setUsbError(null);
      setSelectedPurgeIds([]);
      setCleanupScriptPreview('');
      closeStream();

      try {
        const res = await fetch('/api/usb-sync/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hostOs: targetOs }),
        });
        if (!res.ok) {
          throw new Error('Unable to initialize USB sync pairing session.');
        }
        const data = (await res.json()) as {
          session: UsbSyncSessionState;
          commands: { linuxMintVerifiedCmd: string; windows11VerifiedCmd: string };
        };
        setSession(data.session);
        setCommands(data.commands);
      } catch (err: unknown) {
        setUsbError(
          err instanceof Error
            ? err.message
            : isThai
              ? 'ไม่สามารถสร้างรหัสซิงก์ USB ได้'
              : 'Failed to create USB sync session.'
        );
      } finally {
        setIsCreatingSession(false);
      }
    },
    [closeStream, isThai]
  );

  useEffect(() => {
    void createNewSession('linux_mint');
    return () => {
      closeStream();
    };
  }, [createNewSession, closeStream]);

  // Countdown ephemeral TTL timer
  useEffect(() => {
    if (!session?.expiresAtMs) return;
    const updateTick = () => {
      const rem = Math.max(0, Math.floor((session.expiresAtMs - Date.now()) / 1000));
      setTtlRemainingSec(rem);
    };
    updateTick();
    const timer = setInterval(updateTick, 1000);
    return () => clearInterval(timer);
  }, [session?.expiresAtMs]);

  // Attach SSE stream + lightweight fallback poll for active ephemeral token
  useEffect(() => {
    const token = session?.sessionId;
    if (!token) return;

    closeStream();
    const es = new EventSource(`/api/usb-sync/session/${token}/events`);
    eventSourceRef.current = es;

    es.addEventListener('session_state', (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as UsbSyncSessionState;
        setSession(parsed);
      } catch {
        // ignore malformed SSE chunk
      }
    });

    es.onerror = () => {
      // Browser auto-retries EventSource; polling backup remains active
    };

    const pollTimer = setInterval(async () => {
      try {
        const res = await fetch(`/api/usb-sync/session/${token}`);
        if (res.ok) {
          const data = (await res.json()) as { session?: UsbSyncSessionState };
          if (data.session) {
            setSession(data.session);
          }
        }
      } catch {
        // ignore transient poll failure
      }
    }, 6000);

    return () => {
      clearInterval(pollTimer);
      es.close();
    };
  }, [session?.sessionId, closeStream]);

  // Auto-sync Bu Store brand selector when a real phone connects over USB
  useEffect(() => {
    if (!session?.device?.brand || !onDetectedBrand) return;
    const mapped = sanitizeUsbBrand(session.device.brand);
    if (mapped !== 'Custom' && lastAutoSyncedBrandRef.current !== `${session.sessionId}:${mapped}`) {
      lastAutoSyncedBrandRef.current = `${session.sessionId}:${mapped}`;
      onDetectedBrand(mapped);
    }
  }, [session?.device?.brand, session?.sessionId, onDetectedBrand]);

  // Compute effective Device Trust Tier incorporating Firestore previous audit history
  const effectiveDeviceTrustTier: DeviceTrustTier = useMemo(() => {
    if (!session?.device) return 'Unknown';
    const baseTier = session.deviceTrustTier || 'Unknown';
    if (baseTier === 'Suspicious') return 'Suspicious';

    const matchedPrev = usbDeviceScans.some(
      (scan) =>
        scan.serialHash &&
        scan.serialHash === session.device?.serialHash &&
        scan.deviceTrustTier !== 'Suspicious'
    );
    if (matchedPrev && baseTier === 'Known' && session.policyFlags.length === 0) {
      return 'Trusted';
    }
    return baseTier;
  }, [session, usbDeviceScans]);

  const handleCopyCommand = async () => {
    const text =
      hostOs === 'windows_11' ? commands.windows11VerifiedCmd : commands.linuxMintVerifiedCmd;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2200);
      onNotify?.(
        isThai
          ? 'คัดลอกคำสั่ง SHA-256 Verified เรียบร้อย — วางลงใน Terminal เพื่อตรวจสอบ hash และรันสคริปต์'
          : 'Copied SHA-256 verified Terminal command — paste to verify digest & execute.'
      );
    } catch {
      onNotify?.(isThai ? 'กรุณาคัดลอกคำสั่งจากช่องข้อความโดยตรง' : 'Copy the command directly.');
    }
  };

  const handleConnectWebUsb = async () => {
    if (!session) return;
    setWebUsbBusy(true);
    setUsbError(null);

    try {
      const result = await connectAndroidViaWebUsb();
      if (result.connected && result.deviceInfo) {
        const payload = {
          hostOs: 'webusb',
          phase: 'root_checked',
          statusMessage: isThai ? result.statusMessageTh : result.statusMessageEn,
          device: result.deviceInfo,
          rootStatus: {
            rooted: false,
            rootTier: 'unrooted' as UsbRootTier,
            uidOutput: 'webusb-fallback-no-root',
            suBinaryPath: '',
            magiskVersion: '',
            note: isThai
              ? 'WebUSB Fallback (Device Detect + USB Debugging Verify + Basic ADB Handshake เท่านั้น — ไม่ใช้สำหรับตรวจ Root)'
              : 'WebUSB Fallback Only (Device Detect & ADB Handshake — NOT used for Root Inspection).',
          },
          artifacts: [
            {
              id: 'webusb_iface_1',
              path: `/dev/bus/usb/${result.deviceInfo.buildId}`,
              category: 'root_path' as UsbArtifactCategory,
              sizeBytes: 0,
              ageDays: 0,
              permissions: 'usb-0xff-0x42-0x01',
              owner: 'webusb-fallback',
              severity: result.interfaceClaimed ? ('info' as const) : ('medium' as const),
              summary: isThai ? result.statusMessageTh : result.statusMessageEn,
              removableSafe: false,
              recommendedAction: isThai
                ? 'สลับไปใช้แท็บ Linux Mint Terminal เพื่อตรวจสิทธิ์ su root และไฟล์ใน Allowlist'
                : 'Switch to Linux Mint Terminal tab for su root & allowlist inspection',
            },
          ],
          policyFlags: result.adbBanner ? [`WebUSB ADB Banner: ${result.adbBanner}`] : [],
          logExcerpt: `WebUSB Fallback Connected: ${result.deviceInfo.brand} ${result.deviceInfo.model} (${result.deviceInfo.buildId})\nBanner: ${result.adbBanner || 'Basic ADB handshake complete; RSA dialog or Linux Mint Terminal needed for su root'}`,
        };

        await fetch(`/api/usb-sync/session/${session.sessionId}/telemetry`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        setUsbError(isThai ? result.statusMessageTh : result.statusMessageEn);
      }
    } finally {
      setWebUsbBusy(false);
    }
  };

  const artifacts = session?.artifacts ?? [];
  const policyFlags = session?.policyFlags ?? [];

  const filteredArtifacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return artifacts.filter((item) => {
      const matchesTab =
        filterMode === 'all' ||
        (filterMode === 'expired' &&
          (item.category === 'expired_file' || item.category === 'fake_license')) ||
        (filterMode === 'policy' && item.category === 'mdm_policy') ||
        (filterMode === 'bot' && item.category === 'bot_schedule') ||
        (filterMode === 'root' && item.category === 'root_path');
      const matchesSearch =
        q === '' ||
        item.path.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.recommendedAction.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [artifacts, filterMode, searchQuery]);

  const counts = useMemo(() => {
    return {
      all: artifacts.length,
      expired: artifacts.filter(
        (a) => a.category === 'expired_file' || a.category === 'fake_license'
      ).length,
      policy: artifacts.filter((a) => a.category === 'mdm_policy').length,
      bot: artifacts.filter((a) => a.category === 'bot_schedule').length,
      root: artifacts.filter((a) => a.category === 'root_path').length,
    };
  }, [artifacts]);

  const togglePurgeItem = (item: UsbInspectedArtifact) => {
    if (!item.removableSafe || item.status === 'deleted') return;
    setSelectedPurgeIds((prev) =>
      prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
    );
  };

  const handleSubmitConfirmedPurge = async () => {
    if (!session || selectedPurgeIds.length === 0) return;
    setIsSubmittingPurge(true);
    setUsbError(null);

    try {
      const res = await fetch(`/api/usb-sync/session/${session.sessionId}/confirm-purge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ artifactIds: selectedPurgeIds }),
      });
      const data = (await res.json()) as {
        error?: string;
        queuedCount?: number;
        linuxMintScript?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Failed to queue confirmed cleanup.');
      }
      setCleanupScriptPreview(data.linuxMintScript || '');
      setShowConfirmPurgeModal(false);
      setSelectedPurgeIds([]);
      onNotify?.(
        isThai
          ? `ส่งคิวลบไฟล์ Allowlist ${data.queuedCount ?? 0} รายการแล้ว — ยืนยัน [y/N] ในหน้าต่าง Terminal (ไม่มี Auto Cleanup)`
          : `Queued ${data.queuedCount ?? 0} allowlisted cleanup commands — confirm [y/N] in Terminal.`
      );
    } catch (err: unknown) {
      setUsbError(err instanceof Error ? err.message : 'Unable to submit cleanup queue.');
    } finally {
      setIsSubmittingPurge(false);
    }
  };

  const handleSendToGemini = () => {
    if (!session || !onSendToGeminiShield) return;
    const files = artifacts.slice(0, 20).map((a) => ({
      name: a.path,
      sizeBytes: a.sizeBytes,
      lastModifiedIso: session.updatedAtIso,
      mimeType: a.category,
      previewText: `${a.summary} | owner=${a.owner} | perms=${a.permissions} | action=${a.recommendedAction}`,
    }));
    const fullLog = [
      `USB Device: ${session.device?.brand || 'Android'} ${session.device?.model || ''} (Android ${session.device?.androidVersion || '?'}, Patch ${session.device?.securityPatch || '?'})`,
      `Device Trust Tier: ${effectiveDeviceTrustTier} | Serial Hash: ${session.device?.serialHash || 'n/a'}`,
      `Fingerprint: ${session.device?.buildFingerprint || 'unknown'}`,
      `Root Status: ${session.rootStatus?.rootTier || 'unrooted'} (${session.rootStatus?.uidOutput || 'shell'})`,
      policyFlags.length > 0 ? `Policy Flags (Read-Only Diagnostic):\n${policyFlags.join('\n')}` : '',
      session.logExcerpt || '',
    ]
      .filter(Boolean)
      .join('\n\n');

    onSendToGeminiShield({
      triggerId: Date.now(),
      brandLabel: session.device?.brand || 'Android',
      modelLabel: session.device?.model || 'USB Connected Phone',
      androidVersion: session.device?.androidVersion || '15',
      securityPatch: session.device?.securityPatch || 'Unknown',
      buildFingerprint: session.device?.buildFingerprint || 'unknown',
      serialHash: session.device?.serialHash || 'usbhash0000',
      rootTier: session.rootStatus?.rootTier || 'unrooted',
      deviceTrustTier: effectiveDeviceTrustTier,
      logExcerpt: fullLog,
      files,
    });

    onNotify?.(
      isThai
        ? 'ส่งข้อมูลเครื่อง USB + Root เข้าสู่ Bu Store Shield × Gemini AI เพื่อวิเคราะห์และสร้าง Cleanup Proposal แล้ว'
        : 'Forwarded live USB & Root inspection telemetry to Gemini AI Shield.'
    );
  };

  const computeUsbTrustScore = (): number => {
    const highCount = artifacts.filter(
      (a) => a.status !== 'deleted' && (a.severity === 'critical' || a.severity === 'high')
    ).length;
    const medCount = artifacts.filter(
      (a) => a.status !== 'deleted' && a.severity === 'medium'
    ).length;
    return Math.max(25, 100 - highCount * 14 - medCount * 6 - policyFlags.length * 8);
  };

  const handleSaveUsbScanToCloud = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!session?.device) return;
    setIsSavingCloud(true);
    try {
      const score = computeUsbTrustScore();
      const rootTier = session.rootStatus?.rootTier || 'unrooted';
      const queuedCount = session.pendingActions.length;
      const summary = `${session.device.brand} ${session.device.model} · Trust: ${effectiveDeviceTrustTier} · Root: ${rootTier} · ${artifacts.length} items`;
      await saveUsbDeviceScan({
        brand: session.device.brand,
        hostOs: session.hostOs,
        deviceModel: session.device.model,
        androidVersion: session.device.androidVersion,
        rootTier,
        deviceTrustTier: effectiveDeviceTrustTier,
        serialHash: session.device.serialHash || 'usbhash0000',
        flaggedArtifactCount: artifacts.length,
        policyRiskCount: policyFlags.length,
        queuedPurgeCount: queuedCount,
        trustScore: score,
        verdictSummary: summary,
      });
      onNotify?.(
        isThai
          ? `บันทึกเฉพาะสรุปผลการสแกน USB (${session.device.model}) ลง Firebase แล้ว (ไม่เก็บ Serial/IMEI เต็ม)`
          : `Saved sanitized USB scan summary for ${session.device.model} to Cloud Firestore.`
      );
    } finally {
      setIsSavingCloud(false);
    }
  };

  const getRootBadgeInfo = (tier: UsbRootTier | undefined) => {
    switch (tier) {
      case 'su_magisk':
        return {
          label: isThai ? 'Root Verified (Magisk su)' : 'Root Verified (Magisk)',
          tone: 'text-[#15803D] dark:text-emerald-400',
          Icon: ShieldCheck,
        };
      case 'su_kernelsu':
        return {
          label: isThai ? 'Root Verified (KernelSU)' : 'Root Verified (KernelSU)',
          tone: 'text-[#15803D] dark:text-emerald-400',
          Icon: ShieldCheck,
        };
      case 'su_apatch':
        return {
          label: isThai ? 'Root Verified (APatch)' : 'Root Verified (APatch)',
          tone: 'text-[#15803D] dark:text-emerald-400',
          Icon: ShieldCheck,
        };
      case 'adb_root':
      case 'su_generic':
        return {
          label: isThai ? 'Root Verified (uid=0)' : 'Root Verified (uid=0)',
          tone: 'text-[#15803D] dark:text-emerald-400',
          Icon: ShieldCheck,
        };
      default:
        return {
          label: isThai ? 'โหมด ADB มาตรฐาน (Unrooted)' : 'Standard ADB (Unrooted)',
          tone: 'text-[#B45309] dark:text-amber-400',
          Icon: ShieldAlert,
        };
    }
  };

  const getTrustBadgeStyle = (tier: DeviceTrustTier) => {
    switch (tier) {
      case 'Trusted':
        return {
          label: 'Trusted',
          descTh: 'Serial Hash เคยตรวจผ่าน + release-keys + SELinux Enforcing',
          descEn: 'Known clean history + release-keys + SELinux Enforcing',
          cls: 'text-[#15803D] dark:text-emerald-400',
        };
      case 'Known':
        return {
          label: 'Known',
          descTh: 'ยืนยัน Fingerprint แล้ว · พบ Root หรือรายการที่ต้องตรวจสอบ',
          descEn: 'Verified fingerprint · Root or policy signals present',
          cls: 'text-[#136F9D] dark:text-[#38BDF8]',
        };
      case 'Suspicious':
        return {
          label: 'Suspicious',
          descTh: 'พบ test-keys, SELinux Permissive หรือสัญญาณความเสี่ยงวิกฤต',
          descEn: 'test-keys, SELinux Permissive, or critical artifact flagged',
          cls: 'text-[#B91C1C] dark:text-red-400',
        };
      default:
        return {
          label: 'Unknown',
          descTh: 'ยังไม่มีประวัติซิงก์อุปกรณ์นี้ใน Firestore',
          descEn: 'No prior audit history recorded',
          cls: 'text-[#64748B] dark:text-slate-400',
        };
    }
  };

  const getPhaseLabel = (phase: UsbSyncSessionState['phase'] | undefined) => {
    switch (phase) {
      case 'waiting_usb':
        return isThai ? 'รอเสียบสาย USB / กดอนุญาตบนมือถือ' : 'Waiting for USB Phone';
      case 'device_connected':
        return isThai ? 'เชื่อมต่อ USB แล้ว · กำลังตรวจ Root Chain' : 'USB Connected · Probing Root';
      case 'root_checked':
      case 'scan_complete':
        return isThai ? 'ซิงก์ Read-Only Root Audit สำเร็จ' : 'Read-Only Root Audit Synced';
      case 'error':
        return isThai ? 'พบข้อผิดพลาดการเชื่อมต่อ' : 'Connection Error';
      default:
        return isThai ? 'รอการรันสคริปต์ SHA-256 Verified' : 'Awaiting Verified Terminal Script';
    }
  };

  const rootBadge = getRootBadgeInfo(session?.rootStatus?.rootTier);
  const RootIcon = rootBadge.Icon;
  const trustInfo = getTrustBadgeStyle(effectiveDeviceTrustTier);
  const activeCommand =
    hostOs === 'windows_11' ? commands.windows11VerifiedCmd : commands.linuxMintVerifiedCmd;

  const ttlFormatted = `${Math.floor(ttlRemainingSec / 60)
    .toString()
    .padStart(2, '0')}:${(ttlRemainingSec % 60).toString().padStart(2, '0')}`;

  return (
    <div
      id="usb-root-sync-panel"
      className="bg-[#F4F6F9] dark:bg-[#1A1F26] border-2 border-[#136F9D]/45 dark:border-[#38BDF8]/40 rounded-3xl p-5 sm:p-7 space-y-6 transition-colors"
    >
      {/* Top Workspace Header + OS Mode Segmented Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] mb-1">
            <span>Bu Store USB &amp; Root Inspector v1.1 (Read-Only)</span>
            <span aria-hidden="true" className="text-[#94A3B8]">·</span>
            <span className="font-mono tabular-nums">{session ? session.pairingCode : '...'}</span>
            <span aria-hidden="true" className="text-[#94A3B8]">·</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#64748B] dark:text-slate-400">
              <Clock className="w-3 h-3" />
              TTL {ttlFormatted}
            </span>
            <span aria-hidden="true" className="text-[#94A3B8]">·</span>
            <span>{getPhaseLabel(session?.phase)}</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#1E242B] dark:text-slate-100 tracking-tight text-balance">
            {isThai
              ? 'ซิงก์สาย USB มือถือจริง & ตรวจสอบ Root แบบ Read-Only (Linux Mint Priority)'
              : 'Live USB Device Sync & Read-Only Root Inspector (Linux Mint First)'}
          </h3>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-1 max-w-3xl">
            {isThai
              ? 'ดาวน์โหลดและตรวจสอบ SHA-256 ก่อนรันด้วยตัวเอง ตรวจสิทธิ์ Root ตามลำดับ (adb root → su -c id → Magisk / KernelSU / APatch) พร้อมจำกัดการเข้าถึงเฉพาะ Allowlist'
              : 'SHA-256 verified script execution (no curl | bash), deterministic root chain (adb root → su -c id → Magisk/KernelSU/APatch), and strict Read-Only allowlist inspection.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center p-1 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl">
            <button
              type="button"
              onClick={() => setHostOs('linux_mint')}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                hostOs === 'linux_mint'
                  ? 'bg-[#136F9D] text-white'
                  : 'text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Linux Mint (Primary)</span>
            </button>
            <button
              type="button"
              onClick={() => setHostOs('windows_11')}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                hostOs === 'windows_11'
                  ? 'bg-[#136F9D] text-white'
                  : 'text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white'
              }`}
            >
              <Laptop className="w-3.5 h-3.5" />
              <span>Windows 11</span>
            </button>
            <button
              type="button"
              onClick={() => setHostOs('webusb')}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                hostOs === 'webusb'
                  ? 'bg-[#136F9D] text-white'
                  : 'text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white'
              }`}
            >
              <Usb className="w-3.5 h-3.5" />
              <span>WebUSB (Fallback)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => createNewSession(hostOs)}
            disabled={isCreatingSession}
            title={isThai ? 'สร้าง Ephemeral Pairing Token ใหม่ (อายุ 15 นาที)' : 'New 15-min Ephemeral Token'}
            className="min-h-[40px] px-3.5 py-2 bg-white dark:bg-[#121519] hover:bg-[#EBF5FA] dark:hover:bg-[#152B39] border border-[#E2E8F0] dark:border-[#2C3542] text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCreatingSession ? 'animate-spin' : ''}`} />
            <span>{isThai ? 'สร้าง Token ใหม่' : 'New Token'}</span>
          </button>
        </div>
      </div>

      {/* Mode 1 & 2: SHA-256 Verified Linux Mint Terminal / Windows 11 PowerShell Pairing Strip */}
      {hostOs !== 'webusb' ? (
        <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-xs font-bold text-[#1E242B] dark:text-slate-100 flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
              <span>
                {hostOs === 'linux_mint'
                  ? isThai
                    ? '1. ดาวน์โหลด + ตรวจ SHA-256 + รันด้วยตนเองใน Linux Mint Terminal (ปลอดภัยกว่า curl | bash)'
                    : '1. SHA-256 Verified Download + Manual Execute in Linux Mint Terminal'
                  : isThai
                    ? '1. ดาวน์โหลด + ตรวจ Get-FileHash SHA-256 + รันใน Windows 11 PowerShell'
                    : '1. SHA-256 Verified Download + Manual Execute in Windows 11 PowerShell'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <a
                href={
                  hostOs === 'linux_mint'
                    ? `/api/usb-sync/mint.sh${session ? `?token=${session.sessionId}` : ''}`
                    : `/api/usb-sync/win11.ps1${session ? `?token=${session.sessionId}` : ''}`
                }
                className="text-[#136F9D] dark:text-[#38BDF8] hover:underline flex items-center gap-1 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{hostOs === 'linux_mint' ? 'bustore-usb-sync.sh' : 'BuStore-UsbSync.ps1'}</span>
              </a>
              <a
                href={
                  hostOs === 'linux_mint'
                    ? `/api/usb-sync/mint.sha256${session ? `?token=${session.sessionId}` : ''}`
                    : `/api/usb-sync/win11.sha256${session ? `?token=${session.sessionId}` : ''}`
                }
                target="_blank"
                rel="noreferrer"
                className="text-[#15803D] dark:text-emerald-400 hover:underline flex items-center gap-1 whitespace-nowrap font-mono"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>.sha256</span>
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <code className="flex-1 px-3.5 py-2.5 bg-[#0F172A] text-[#E2E8F0] rounded-xl text-xs font-mono overflow-x-auto whitespace-nowrap">
              {activeCommand || 'Initializing ephemeral pairing token...'}
            </code>
            <button
              type="button"
              onClick={handleCopyCommand}
              disabled={!activeCommand}
              className="min-h-[42px] px-4 py-2 bg-[#1877F2] hover:bg-[#1465D1] text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {copiedCmd ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>
                {copiedCmd
                  ? isThai
                    ? 'คัดลอกแล้ว'
                    : 'Copied'
                  : isThai
                    ? 'คัดลอกคำสั่ง Verified'
                    : 'Copy Verified Cmd'}
              </span>
            </button>
          </div>

          {/* Allowlist + Blocked Paths + Local Audit Notice */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1 text-[11px]">
            <div className="p-2.5 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl">
              <div className="font-bold text-[#15803D] dark:text-emerald-400">
                {isThai ? 'Allowlist Inspection (Read-Only)' : 'Strict Allowlist Paths'}
              </div>
              <div className="font-mono text-[#475569] dark:text-slate-300 mt-0.5 truncate">
                {ALLOWLIST_PATHS.join(', ')}
              </div>
            </div>
            <div className="p-2.5 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl">
              <div className="font-bold text-[#B91C1C] dark:text-red-400 flex items-center gap-1">
                <FolderLock className="w-3 h-3" />
                <span>{isThai ? 'Blocked System Paths' : 'Blocked OS Partitions'}</span>
              </div>
              <div className="font-mono text-[#475569] dark:text-slate-300 mt-0.5 truncate">
                {BLOCKED_SYSTEM_PATHS.join(', ')}
              </div>
            </div>
            <div className="p-2.5 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl">
              <div className="font-bold text-[#136F9D] dark:text-[#38BDF8]">
                {isThai ? 'Local Audit Log & Privacy' : 'Local Audit Log'}
              </div>
              <div className="font-mono text-[#475569] dark:text-slate-300 mt-0.5 truncate">
                {hostOs === 'windows_11'
                  ? '%USERPROFILE%\\.bustore\\audit\\'
                  : '~/.bustore/audit/'}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Mode 3: Browser WebUSB Fallback Only (No Root Inspection) */
        <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#1E242B] dark:text-slate-100 flex items-center gap-2">
              <Usb className="w-4 h-4 text-[#1877F2]" />
              <span>
                {isThai
                  ? 'WebUSB (Fallback Only — ตรวจ Device Detect, USB Debugging & Basic ADB Handshake)'
                  : 'WebUSB Fallback Only (Device Detect, USB Debugging Verify & Basic ADB Handshake)'}
              </span>
            </div>
            <p className="text-xs text-[#475569] dark:text-slate-300">
              {isWebUsbSupported()
                ? isThai
                  ? 'โหมด WebUSB ใช้เช็คการเสียบสายและ ADB Handshake เบื้องต้นเท่านั้น (ไม่ใช้สำหรับ Root Inspection — กรุณาใช้ Linux Mint Terminal สำหรับ Root Audit)'
                  : 'Browser WebUSB handles device detect & basic ADB handshake only; NOT used for Root Inspection. Use Linux Mint Terminal for su root probing.'
                : isThai
                  ? 'เบราว์เซอร์นี้ยังไม่รองรับ WebUSB — แนะนำใช้แท็บ Linux Mint (Primary)'
                  : 'WebUSB unsupported in this browser — use Linux Mint Terminal.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleConnectWebUsb}
            disabled={webUsbBusy || !session}
            className="min-h-[42px] px-4 py-2 bg-[#136F9D] hover:bg-[#0E567A] text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Usb className="w-4 h-4" />
            <span>
              {webUsbBusy
                ? isThai
                  ? 'กำลังเชื่อมต่อ USB...'
                  : 'Connecting USB...'
                : isThai
                  ? 'ตรวจ Device & ADB Handshake'
                  : 'Verify USB & Handshake'}
            </span>
          </button>
        </div>
      )}

      {usbError && (
        <div
          role="alert"
          className="p-3.5 bg-[#FEF2F2] dark:bg-red-950/35 border border-[#FECACA] dark:border-red-800/70 rounded-2xl flex items-start gap-2.5 text-xs text-[#B91C1C] dark:text-red-300"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{usbError}</span>
        </div>
      )}

      {/* Connected Physical Device, Device Trust & Root Posture Summary Strip */}
      {session?.device ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4">
              <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                {isThai ? 'อุปกรณ์ USB ที่เชื่อมต่อ' : 'Connected USB Device'}
              </div>
              <div className="text-sm font-extrabold text-[#1E242B] dark:text-slate-100 mt-1 truncate">
                {session.device.brand} {session.device.model}
              </div>
              <div className="text-xs font-mono text-[#475569] dark:text-slate-300 mt-1 truncate tabular-nums">
                Android {session.device.androidVersion} · Hash: {session.device.serialHash}
              </div>
            </div>

            <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4">
              <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                {isThai ? 'Root Chain & SELinux Posture' : 'Root Chain & SELinux'}
              </div>
              <div className={`text-sm font-extrabold mt-1 flex items-center gap-1.5 ${rootBadge.tone}`}>
                <RootIcon className="w-4 h-4 shrink-0" />
                <span className="truncate">{rootBadge.label}</span>
              </div>
              <div className="text-xs font-mono text-[#64748B] dark:text-slate-400 mt-1 truncate">
                {session.rootStatus?.uidOutput || 'uid=2000(shell)'} · {session.device.selinuxMode}
              </div>
            </div>

            <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4">
              <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                {isThai ? 'Device Trust Tier & Allowlist' : 'Device Trust & Findings'}
              </div>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span className={`text-sm font-extrabold ${trustInfo.cls}`}>{trustInfo.label}</span>
                <span className="text-xs font-mono font-bold text-[#136F9D] dark:text-[#38BDF8] tabular-nums">
                  {artifacts.length} items · {policyFlags.length} MDM
                </span>
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1 truncate">
                {isThai ? trustInfo.descTh : trustInfo.descEn}
              </div>
            </div>

            <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4 flex flex-col justify-between gap-2">
              <button
                type="button"
                onClick={handleSendToGemini}
                disabled={!onSendToGeminiShield}
                className="w-full min-h-[38px] px-3 py-1.5 bg-[#1877F2] hover:bg-[#1465D1] text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isThai ? 'ส่งเข้า Gemini AI วิเคราะห์ & เสนอ Cleanup' : 'Analyze with Gemini AI'}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveUsbScanToCloud}
                disabled={isSavingCloud}
                className="w-full min-h-[36px] px-3 py-1.5 bg-[#EBF5FA] dark:bg-[#152B39] hover:bg-[#DCEEF7] text-[#136F9D] dark:text-[#38BDF8] border border-[#136F9D]/30 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                <span>
                  {isSavingCloud
                    ? isThai
                      ? 'กำลังบันทึกสรุป...'
                      : 'Saving Summary...'
                    : user
                      ? isThai
                        ? 'บันทึกสรุปลง Firebase (ไม่เก็บ Serial)'
                        : 'Sync Sanitized Summary'
                      : isThai
                        ? 'ล็อกอินเพื่อบันทึก Firebase'
                        : 'Sign in to Sync'}
                </span>
              </button>
            </div>
          </div>

          {session.device.buildFingerprint && (
            <div className="px-4 py-2.5 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-[11px] font-mono text-[#475569] dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
              <span className="truncate">
                Fingerprint: {session.device.buildFingerprint}
              </span>
              <span>Patch: {session.device.securityPatch}</span>
            </div>
          )}

          {session.rootStatus?.note && (
            <div className="px-4 py-2.5 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-xs text-[#475569] dark:text-slate-300 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8] shrink-0" />
              <span>{session.rootStatus.note}</span>
            </div>
          )}

          {/* MDM / Family Link Read-Only Explanation & Manual Command Preview */}
          {policyFlags.length > 0 && (
            <div className="p-4 bg-[#FFFBEB] dark:bg-amber-950/30 border border-[#FDE68A] dark:border-amber-800/60 rounded-2xl space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#B45309] dark:text-amber-300 flex items-center gap-1.5">
                  <Lock className="w-4 h-4" />
                  <span>
                    {isThai
                      ? 'ตรวจพบนโยบาย MDM / Family Link / Enterprise (โหมดอ่านอย่างเดียว · ห้าม Auto Remove)'
                      : 'Detected MDM / Family Link / Enterprise Policy (Diagnostic Only · Zero Auto-Remove)'}
                  </span>
                </div>
              </div>
              <p className="text-xs text-[#78350F] dark:text-amber-200">
                {isThai
                  ? 'คำอธิบายผลกระทบ: นโยบาย Device Owner / Family Link อาจจำกัดการติดตั้งแอป หรือรีเซ็ตสิทธิ์ระบบ ระบบจะแสดงคำสั่งตรวจสอบให้คุณนำไปพิจารณาเท่านั้น ไม่มีการถอดถอนอัตโนมัติ:'
                  : 'Impact notice: Enterprise Device Admin or Family Link supervision can restrict app installs and system settings. Diagnostic preview commands only — never auto-removed:'}
              </p>
              <ul className="space-y-1 text-xs text-[#78350F] dark:text-amber-200 font-mono">
                {policyFlags.map((flag, i) => (
                  <li key={i}>· {flag}</li>
                ))}
              </ul>
              <pre className="p-2.5 bg-[#0F172A] text-[#E2E8F0] rounded-xl text-[11px] font-mono overflow-x-auto">
                {`# Read-Only Policy Diagnostic Preview (Run manually to inspect admins):\nadb shell dumpsys device_policy | head -n 40\nadb shell pm list packages | grep -E "kids|supervision|familylink|mdm"`}
              </pre>
            </div>
          )}

          {/* Allowlist Root Filesystem & Policy Table */}
          <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl overflow-hidden">
            <div className="p-4 bg-[#F4F6F9] dark:bg-[#1A1F26] border-b border-[#E2E8F0] dark:border-[#2C3542] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl">
                {(
                  [
                    ['all', isThai ? `ทั้งหมด (${counts.all})` : `All (${counts.all})`],
                    ['expired', isThai ? `หมดอายุ/ใบอนุญาต (${counts.expired})` : `Expired (${counts.expired})`],
                    ['policy', isThai ? `MDM/Family Link (${counts.policy})` : `Policy (${counts.policy})`],
                    ['bot', isThai ? `บอท/Job (${counts.bot})` : `Bot/Jobs (${counts.bot})`],
                    ['root', isThai ? `Allowlist (${counts.root})` : `Allowlist (${counts.root})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilterMode(key)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap tabular-nums ${
                      filterMode === key
                        ? 'bg-[#136F9D] text-white'
                        : 'text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#64748B]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isThai ? 'ค้นหา path หรือแพ็กเกจ...' : 'Filter path or package...'}
                    className="w-full min-h-[38px] pl-8 pr-3 py-1.5 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-xs text-[#1E242B] dark:text-slate-100 focus:outline-none focus:border-[#136F9D]"
                  />
                </div>

                {selectedPurgeIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowConfirmPurgeModal(true)}
                    className="min-h-[38px] px-3.5 py-1.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {isThai
                        ? `พรีวิวคิว Cleanup (${selectedPurgeIds.length})`
                        : `Preview Cleanup Queue (${selectedPurgeIds.length})`}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {filteredArtifacts.length > 0 ? (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#2C3542]">
                {filteredArtifacts.map((item) => {
                  const isExpanded = expandedId === item.id;
                  const isChecked = selectedPurgeIds.includes(item.id);
                  const isDeleted = item.status === 'deleted';
                  const isQueued = item.status === 'queued';

                  return (
                    <div key={item.id}>
                      <div className="px-4 py-2.5 min-h-[42px] flex items-center gap-3 hover:bg-[#F4F6F9] dark:hover:bg-[#1A1F26] transition-colors">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={!item.removableSafe || isDeleted || isQueued}
                          onChange={() => togglePurgeItem(item)}
                          aria-label={`Select ${item.path} for cleanup confirmation queue`}
                          className="w-4 h-4 accent-[#136F9D] rounded cursor-pointer disabled:opacity-35 shrink-0"
                        />

                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : item.id)}
                          className="flex-1 min-w-0 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div
                              className={`text-xs font-mono font-semibold truncate ${
                                isDeleted
                                  ? 'line-through text-[#64748B]'
                                  : 'text-[#1E242B] dark:text-slate-100'
                              }`}
                            >
                              {item.path}
                            </div>
                            <div className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                              {item.summary}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0 text-[11px] font-mono tabular-nums">
                            <span className="text-[#64748B] dark:text-slate-400">
                              {item.owner} · {item.permissions}
                            </span>
                            <span
                              className={`font-semibold ${
                                isDeleted
                                  ? 'text-[#15803D] dark:text-emerald-400'
                                  : isQueued
                                    ? 'text-[#1877F2]'
                                    : item.severity === 'critical' || item.severity === 'high'
                                      ? 'text-[#B91C1C] dark:text-red-400'
                                      : item.severity === 'medium'
                                        ? 'text-[#B45309] dark:text-amber-400'
                                        : 'text-[#136F9D] dark:text-[#38BDF8]'
                              }`}
                            >
                              {isDeleted
                                ? isThai
                                  ? 'ลบแล้ว'
                                  : 'Deleted'
                                : isQueued
                                  ? isThai
                                    ? 'อยู่ในคิว [y/N]'
                                    : 'Queued'
                                  : item.severity.toUpperCase()}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-[#64748B]" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-[#64748B]" />
                            )}
                          </div>
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="px-11 pb-3 pt-2 bg-[#F4F6F9] dark:bg-[#1A1F26] border-t border-[#E2E8F0] dark:border-[#2C3542] text-xs space-y-1.5">
                          <div className="font-mono text-[#1E242B] dark:text-slate-200 break-all">
                            Path: {item.path}
                          </div>
                          <div className="text-[#475569] dark:text-slate-300">
                            {isThai ? 'คำแนะนำ: ' : 'Recommended Action: '}
                            <span className="font-semibold">{item.recommendedAction}</span>
                          </div>
                          {!item.removableSafe && (
                            <div className="text-[11px] text-[#B45309] dark:text-amber-300">
                              {isThai
                                ? 'Protected System Filter: พาธนี้ถูกจำกัดให้อ่านอย่างเดียว (ไม่อนุญาตให้เข้าคิวลบ)'
                                : 'Protected System Filter: Read-only diagnostic entry excluded from cleanup queue.'}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-[#64748B] dark:text-slate-400">
                <HardDrive className="w-6 h-6 mx-auto mb-2 text-[#94A3B8]" />
                {isThai
                  ? 'ไม่พบไฟล์ใน Allowlist หรือรายการที่ตรงกับตัวกรองในขณะนี้'
                  : 'No inspected allowlist artifacts match your current filter.'}
              </div>
            )}
          </div>

          {cleanupScriptPreview && (
            <div className="p-4 bg-[#0F172A] text-[#E2E8F0] rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#38BDF8]">
                <span>
                  {isThai
                    ? 'Command Preview (Confirmation Queue — รอคุณกด [y/N] ใน Terminal)'
                    : 'Confirmed Command Preview (Queued for Interactive [y/N] Approval)'}
                </span>
              </div>
              <pre className="text-xs font-mono overflow-x-auto leading-relaxed">
                {cleanupScriptPreview}
              </pre>
            </div>
          )}
        </div>
      ) : (
        /* Clear Empty State Before USB Plug-in */
        <div className="bg-white dark:bg-[#121519] border border-dashed border-[#CBD5E1] dark:border-[#2C3542] rounded-2xl p-6 text-center space-y-2">
          <Usb className="w-7 h-7 text-[#136F9D] dark:text-[#38BDF8] mx-auto" />
          <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
            {isThai
              ? 'พร้อมรับการเชื่อมต่อมือถือผ่านสาย USB (Read-Only Mode)'
              : 'Ready for Physical USB Connection (Read-Only Mode)'}
          </div>
          <p className="text-xs text-[#475569] dark:text-slate-300 max-w-xl mx-auto">
            {isThai
              ? 'เปิด Developer Options → USB Debugging บนมือถือ แล้วรันคำสั่ง SHA-256 Verified ด้านบนใน Linux Mint Terminal ระบบจะตรวจ Root Chain และสแกนเฉพาะ Allowlist ให้ทันที'
              : 'Enable USB Debugging on your phone and run the SHA-256 verified script in Linux Mint Terminal above to start Read-Only root probing.'}
          </p>
        </div>
      )}

      {/* Confirmation Queue Gate Modal with Command Preview */}
      {showConfirmPurgeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white dark:bg-[#1E242B] border-2 border-[#B91C1C] rounded-3xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2.5 text-[#B91C1C] dark:text-red-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h4 className="text-base font-extrabold">
                {isThai
                  ? `Preview คำสั่งก่อนเข้าคิว Cleanup (${selectedPurgeIds.length} รายการ)`
                  : `Command Preview Before Queueing (${selectedPurgeIds.length} Items)`}
              </h4>
            </div>
            <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
              {isThai
                ? 'ระบบไม่มี Auto Cleanup และล็อกพาร์ติชัน /system, /vendor, /product, /odm, /apex ไว้เสมอ เฉพาะไฟล์ใน Allowlist ด้านล่างจะถูกส่งคำสั่งเข้าคิวเพื่อรอคุณกด [y/N] ยืนยันใน Terminal:'
                : 'Zero Auto Cleanup. System partitions (/system, /vendor, /product, /odm, /apex) are blocked. Preview the exact commands below before queueing:'}
            </p>
            <div className="max-h-48 overflow-y-auto bg-[#0F172A] text-[#E2E8F0] rounded-xl p-3 space-y-1.5 text-[11px] font-mono">
              {artifacts
                .filter((a) => selectedPurgeIds.includes(a.id))
                .map((a) => {
                  const useSu = session?.rootStatus?.rooted && a.path.startsWith('/data/');
                  const cmd = useSu
                    ? `adb shell su -c "rm -f '${a.path}'"`
                    : `adb shell rm -f '${a.path}'`;
                  return (
                    <div key={a.id} className="break-all">
                      $ {cmd}
                    </div>
                  );
                })}
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmPurgeModal(false)}
                className="min-h-[40px] px-4 py-2 bg-[#F4F6F9] dark:bg-[#242B34] text-xs font-semibold text-[#1E242B] dark:text-slate-200 rounded-xl"
              >
                {isThai ? 'ยกเลิก' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleSubmitConfirmedPurge}
                disabled={isSubmittingPurge}
                className="min-h-[40px] px-4 py-2 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isSubmittingPurge
                    ? isThai
                      ? 'กำลังส่งคิว...'
                      : 'Queueing...'
                    : isThai
                      ? 'ส่งเข้า Confirmation Queue'
                      : 'Send to Confirmation Queue'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Saved Sanitized USB Scan Summaries from Cloud Firestore */}
      {user && usbDeviceScans.length > 0 && (
        <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-[#1E242B] dark:text-slate-100">
                {isThai
                  ? 'ประวัติการตรวจผ่านสาย USB ใน Cloud Firestore (เฉพาะข้อมูลสรุป)'
                  : 'Saved USB Audit Summaries (Cloud Firestore · No Raw Serial/IMEI)'}
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                {isThai
                  ? 'ใช้ Serial Hash แบบย่อและ Device Trust Tier เท่านั้น ไม่จัดเก็บ IMEI, Android ID หรือ Serial เต็ม'
                  : 'Stores truncated serialHash & Trust Tier only — zero raw IMEI, Android ID, or full serial.'}
              </div>
            </div>
            <span className="text-xs font-mono text-[#136F9D] dark:text-[#38BDF8] tabular-nums">
              {usbDeviceScans.length} / 12
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {usbDeviceScans.map((scan) => (
              <div
                key={scan.scanId}
                className="p-3.5 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1E242B] dark:text-slate-100 truncate">
                    {scan.brand} {scan.deviceModel} · {scan.deviceTrustTier}
                  </div>
                  <div className="text-[11px] font-mono text-[#136F9D] dark:text-[#38BDF8] mt-0.5 tabular-nums">
                    {scan.hostOs} · {scan.rootTier} · {scan.trustScore}%
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-slate-300 mt-1 line-clamp-2">
                    {scan.verdictSummary}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteUsbDeviceScan(scan.scanId)}
                  aria-label="Delete saved USB scan"
                  className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded-lg transition-colors shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
