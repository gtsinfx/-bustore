import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Search,
  RotateCw,
  ChevronDown,
  ChevronUp,
  Lock,
  Wrench,
  Smartphone,
  Info,
  EyeOff,
  CloudUpload,
  Trash2,
  FileCode2,
} from 'lucide-react';
import {
  BrandId,
  DeviceProfile,
  Language,
  ScannedAppItem,
  UsbExternalScanSeed,
  VulnerabilitySeverity,
} from '../types';
import { getInstalledAppsForDevice } from '../data/securityScannerData';
import { useFirebase } from '../context/FirebaseContext';
import { ManifestAnalyzer } from './ManifestAnalyzer';
import { BuStoreShieldScanner } from './BuStoreShieldScanner';
import { UsbRootSyncPanel } from './UsbRootSyncPanel';

interface SecurityScannerProps {
  device: DeviceProfile;
  language: Language;
  onNotify?: (message: string) => void;
  onOpenApkModal?: () => void;
  onDetectedBrand?: (brand: BrandId) => void;
  shieldTriggerSignal?: number;
}

type FilterTab = 'all' | 'cloaked' | 'outdated' | 'safe';
type ScannerToolMode = 'packages' | 'manifest';
const PACKAGE_PAGE_SIZE = 20;

const ScanProgress = React.memo(
  ({
    phases,
    phaseIndex,
    currentPackage,
    progress,
  }: {
    phases: string[];
    phaseIndex: number;
    currentPackage: string;
    progress: number;
  }) => (
    <div className="bg-[#EBF5FA] dark:bg-[#152B39] border border-[#136F9D]/30 rounded-2xl p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div>
          <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
            {phases[phaseIndex]}
          </div>
          <div className="text-xs text-[#475569] dark:text-slate-300 font-mono mt-0.5 truncate">
            {currentPackage}
          </div>
        </div>
        <div className="text-sm font-bold text-[#136F9D] dark:text-[#38BDF8] font-mono tabular-nums">
          {progress}%
        </div>
      </div>
      <div className="w-full bg-white dark:bg-[#121519] h-2 rounded-full overflow-hidden border border-[#136F9D]/30">
        <div
          className="h-full bg-[#136F9D] transition-all duration-150 rounded-full"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
);

function applyPersistedRemediations(
  baseline: ScannedAppItem[],
  remediatedIds: string[]
): ScannedAppItem[] {
  if (!remediatedIds || remediatedIds.length === 0) return baseline;
  const set = new Set(remediatedIds);
  return baseline.map((app) =>
    set.has(app.id)
      ? {
          ...app,
          patched: true,
          severity: 'safe',
          policyCategory: 'safe',
          targetSdk: Math.max(app.targetSdk, 34),
        }
      : app
  );
}

export const SecurityScanner: React.FC<SecurityScannerProps> = ({
  device,
  language,
  onNotify,
  onOpenApkModal,
  onDetectedBrand,
  shieldTriggerSignal,
}) => {
  const isThai = language === 'th';
  const {
    user,
    userAccount,
    signInWithGoogle,
    saveUserPreferences,
    saveAuditReport,
    auditReports,
    deleteAuditReport,
  } = useFirebase();

  const persistedIds = useMemo(
    () => (Array.isArray(userAccount?.remediatedIds) ? userAccount.remediatedIds : []),
    [userAccount?.remediatedIds]
  );

  const [toolMode, setToolMode] = useState<ScannerToolMode>('packages');
  const [apps, setApps] = useState<ScannedAppItem[]>(() =>
    applyPersistedRemediations(getInstalledAppsForDevice(device), persistedIds)
  );
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(100);
  const [currentScanningPkg, setCurrentScanningPkg] = useState<string>('');
  const [scanPhaseIndex, setScanPhaseIndex] = useState<number>(0);
  const [lastScanTime, setLastScanTime] = useState<string>('08:15');
  const [isSavingCloud, setIsSavingCloud] = useState<boolean>(false);

  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [appPage, setAppPage] = useState(0);
  const [expandedAppId, setExpandedAppId] = useState<string | null>('legacy-file-bridge');
  const [usbSeed, setUsbSeed] = useState<UsbExternalScanSeed | null>(null);

  const scanTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (scanTimerRef.current) {
      clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    const freshApps = applyPersistedRemediations(
      getInstalledAppsForDevice(device),
      persistedIds
    );
    setApps(freshApps);
    setIsScanning(false);
    setScanProgress(100);
    setCurrentScanningPkg('');
    const firstRisk = freshApps.find((a) => !a.patched && a.severity !== 'safe');
    setExpandedAppId(firstRisk ? firstRisk.id : freshApps[0]?.id ?? null);
  }, [device.id, device.brand, device.currentAndroidVer, persistedIds]);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) clearInterval(scanTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchQuery(searchQuery), 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const scanPhases = useMemo(() => isThai
    ? [
        'ตรวจจับพฤติกรรมอำพรางหน้าจอ (Cloaked Overlay / Tapjacking)',
        'ตรวจสอบนโยบายล้าหลังและ Target SDK < 34',
        'วิเคราะห์ใบรับรอง APK และ Cleartext HTTP Traffic',
        'เทียบมาตรฐานความปลอดภัย Android Developer News 2.6+',
      ]
    : [
        'Detecting Cloaked UI Overlays & Tapjacking',
        'Auditing Outdated SDK Policies (Target SDK < 34)',
        'Checking APK Signatures & Cleartext HTTP Traffic',
        'Cross-referencing Android Developer News 2.6+ Rules',
      ], [isThai]);

  const handleStartScan = () => {
    if (isScanning) return;
    if (scanTimerRef.current) clearInterval(scanTimerRef.current);

    const localPatchedSet = new Set([
      ...persistedIds,
      ...apps.filter((a) => a.patched).map((a) => a.id),
    ]);
    const baselineApps = applyPersistedRemediations(
      getInstalledAppsForDevice(device),
      Array.from(localPatchedSet)
    );

    setIsScanning(true);
    setScanProgress(0);
    setScanPhaseIndex(0);
    setCurrentScanningPkg(baselineApps[0]?.packageName || '');

    let step = 0;
    const totalSteps = baselineApps.length * 2;

    scanTimerRef.current = setInterval(() => {
      step += 1;
      const pct = Math.min(100, Math.round((step / totalSteps) * 100));
      if (step % 2 === 0 || step >= totalSteps) {
        setScanProgress(pct);

        const pkgIdx = Math.min(
          baselineApps.length - 1,
          Math.floor((step / totalSteps) * baselineApps.length)
        );
        setCurrentScanningPkg(baselineApps[pkgIdx]?.packageName || '');
        setScanPhaseIndex(Math.min(3, Math.floor((step / totalSteps) * 4)));
      }

      if (step >= totalSteps) {
        if (scanTimerRef.current) {
          clearInterval(scanTimerRef.current);
          scanTimerRef.current = null;
        }
        setApps(baselineApps);
        setIsScanning(false);
        setCurrentScanningPkg('');
        const now = new Date();
        setLastScanTime(
          `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
        );

        const openRisks = baselineApps.filter((a) => !a.patched && a.severity !== 'safe').length;
        if (onNotify) {
          onNotify(
            isThai
              ? openRisks > 0
                ? `ตรวจเสร็จสิ้น ${baselineApps.length} แพ็กเกจ · พบความเสี่ยงนโยบาย/อำพราง ${openRisks} รายการ`
                : `ตรวจเสร็จสิ้น ${baselineApps.length} แพ็กเกจ · ผ่านเกณฑ์โปร่งใสทั้งหมด`
              : `Scan complete: ${openRisks} policy or security risks detected across ${baselineApps.length} packages`
          );
        }
      }
    }, 140);
  };

  const persistMergedRemediations = (nextApps: ScannedAppItem[]) => {
    if (!user) return;
    const mergedIds = Array.from(
      new Set([
        ...persistedIds,
        ...nextApps.filter((a) => a.patched && a.severity === 'safe').map((a) => a.id),
      ])
    ).slice(0, 30);
    saveUserPreferences({ remediatedIds: mergedIds });
  };

  const handleRemediateApp = (appId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = apps.find((a) => a.id === appId);
    const nextApps = apps.map((app) =>
      app.id === appId
        ? {
            ...app,
            patched: true,
            severity: 'safe' as VulnerabilitySeverity,
            policyCategory: 'safe' as const,
            targetSdk: Math.max(app.targetSdk, 34),
          }
        : app
    );
    setApps(nextApps);
    persistMergedRemediations(nextApps);

    if (onNotify && target) {
      onNotify(
        isThai
          ? user
            ? `แก้ไขนโยบาย ${target.appName} และซิงค์สถานะลง Cloud แล้ว`
            : `แก้ไขนโยบายและปิดความเสี่ยงสำหรับ ${target.appName} เรียบร้อยแล้ว`
          : `Remediated policy issue for ${target.appName}`
      );
    }
  };

  const handleRemediateAll = () => {
    const fixableCount = apps.filter((a) => !a.patched && a.severity !== 'safe').length;
    if (fixableCount === 0) return;

    const nextApps = apps.map((app) =>
      !app.patched && app.severity !== 'safe'
        ? {
            ...app,
            patched: true,
            severity: 'safe' as VulnerabilitySeverity,
            policyCategory: 'safe' as const,
            targetSdk: Math.max(app.targetSdk, 34),
          }
        : app
    );
    setApps(nextApps);
    persistMergedRemediations(nextApps);

    if (onNotify) {
      onNotify(
        isThai
          ? `แก้ไขจุดเสี่ยงทั้งหมด ${fixableCount} รายการ${user ? ' และซิงค์ลง Firebase แล้ว' : 'แล้ว'}`
          : `Resolved all ${fixableCount} outdated/cloaked policy findings`
      );
    }
  };

  const stats = useMemo(() => {
    const total = apps.length;
    const cloakedCount = apps.filter(
      (a) =>
        !a.patched &&
        (a.policyCategory === 'cloaked_behavior' || a.policyCategory === 'permission_overreach')
    ).length;
    const outdatedCount = apps.filter(
      (a) => !a.patched && (a.policyCategory === 'outdated_sdk' || a.targetSdk < 34)
    ).length;
    const safeCount = apps.filter((a) => a.patched || a.severity === 'safe').length;
    const trustScore = Math.max(20, Math.round((safeCount / Math.max(1, total)) * 100));
    return { total, cloakedCount, outdatedCount, safeCount, trustScore };
  }, [apps]);

  const handleSaveCloudReport = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setIsSavingCloud(true);
    try {
      const remediatedIds = apps.filter((a) => a.patched).map((a) => a.id);
      const safeBrand = (device.brand === 'Custom' ? 'Samsung' : device.brand) as BrandId;
      await saveAuditReport({
        brand: safeBrand,
        totalPackages: stats.total,
        outdatedPolicyCount: stats.outdatedCount,
        cloakedRiskCount: stats.cloakedCount,
        remediatedIds,
        trustScore: stats.trustScore,
      });
      if (onNotify) {
        onNotify(
          isThai
            ? `บันทึกรายงานตรวจสอบยี่ห้อ ${safeBrand} ลง Cloud Firestore เรียบร้อยแล้ว`
            : `Saved ${safeBrand} policy & security report to Cloud Firestore`
        );
      }
    } finally {
      setIsSavingCloud(false);
    }
  };

  const searchableApps = useMemo(
    () =>
      apps.map((app) => ({
        app,
        searchText: `${app.appName} ${app.packageName} ${app.cveIds.join(' ')}`.toLowerCase(),
      })),
    [apps]
  );
  const filteredApps = useMemo(() => {
    const query = debouncedSearchQuery.trim().toLowerCase();
    return searchableApps
      .filter(({ app, searchText }) => {
        const isSafe = app.patched || app.severity === 'safe';
        const matchesTab =
          activeFilter === 'all' ||
          (activeFilter === 'cloaked' &&
            !isSafe &&
            (app.policyCategory === 'cloaked_behavior' ||
              app.policyCategory === 'permission_overreach')) ||
          (activeFilter === 'outdated' &&
            !isSafe &&
            (app.policyCategory === 'outdated_sdk' || app.targetSdk < 34)) ||
          (activeFilter === 'safe' && isSafe);

        return matchesTab && (query === '' || searchText.includes(query));
      })
      .map(({ app }) => app);
  }, [searchableApps, activeFilter, debouncedSearchQuery]);

  useEffect(() => {
    setAppPage(0);
  }, [activeFilter, apps, debouncedSearchQuery]);

  const visibleApps = filteredApps.slice(0, (appPage + 1) * PACKAGE_PAGE_SIZE);

  const getSeverityPresentation = (severity: VulnerabilitySeverity, patched: boolean) => {
    if (patched || severity === 'safe') {
      return {
        label: isThai ? 'โปร่งใส · ปลอดภัย' : 'Transparent · Safe',
        textColor: 'text-[#15803D] dark:text-emerald-400',
        Icon: CheckCircle2,
      };
    }
    switch (severity) {
      case 'critical':
        return {
          label: isThai ? 'นโยบายล้าหลังวิกฤต' : 'Critical Outdated Policy',
          textColor: 'text-[#B91C1C] dark:text-red-400',
          Icon: ShieldAlert,
        };
      case 'high':
        return {
          label: isThai ? 'ตรวจพบพฤติกรรมอำพราง' : 'Cloaked Behavior Risk',
          textColor: 'text-[#C2410C] dark:text-orange-400',
          Icon: EyeOff,
        };
      case 'medium':
        return {
          label: isThai ? 'ควรปรับปรุงนโยบาย' : 'Policy Advisory',
          textColor: 'text-[#B45309] dark:text-amber-400',
          Icon: AlertTriangle,
        };
      default:
        return {
          label: isThai ? 'ข้อสังเกตสิทธิ์' : 'Permission Notice',
          textColor: 'text-[#136F9D] dark:text-[#38BDF8]',
          Icon: Info,
        };
    }
  };

  const getSignatureLabel = (sig: ScannedAppItem['signatureStatus']) => {
    switch (sig) {
      case 'play_protect_verified':
        return 'Play App Signing';
      case 'oem_system_signed':
        return 'OEM Platform Key';
      case 'self_signed':
        return isThai ? 'ลงนามอิสระ (Self-Signed)' : 'Self-Signed Cert';
      case 'debug_certificate':
        return isThai ? 'Debug Key (เสี่ยง)' : 'Debug Certificate';
    }
  };

  return (
    <section
      id="security-scanner"
      className="py-10 bg-white dark:bg-[#121519] border-t border-[#E2E8F0] dark:border-[#2C3542] transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <UsbRootSyncPanel
          language={language}
          onNotify={onNotify}
          onDetectedBrand={onDetectedBrand}
          onSendToGeminiShield={setUsbSeed}
        />

        <BuStoreShieldScanner
          device={device}
          language={language}
          onNotify={onNotify}
          onOpenApkModal={onOpenApkModal}
          autoTriggerSignal={shieldTriggerSignal}
          externalUsbSeed={usbSeed}
        />

        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#136F9D] dark:text-[#38BDF8] font-semibold mb-1.5">
              <span>Android Developer News 2.6+</span>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span>
                {isThai
                  ? 'ตรวจนโยบายล้าหลัง พฤติกรรมอำพราง & Manifest จริง'
                  : 'Outdated & Cloaked Policy Detector'}
              </span>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span className="font-mono text-[#64748B] dark:text-slate-400 tabular-nums">
                {isThai ? `ตรวจล่าสุด ${lastScanTime} น.` : `Last audit ${lastScanTime}`}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E242B] dark:text-slate-100 tracking-tight text-balance">
              {isThai
                ? 'ตรวจจับนโยบายล้าหลัง พฤติกรรมอำพราง & วิเคราะห์ Manifest'
                : 'Outdated Policy Detector & Manifest Analyzer'}
            </h2>

            <p className="text-sm text-[#475569] dark:text-slate-300 mt-2 leading-relaxed max-w-xl">
              {isThai
                ? 'จำความคืบหน้าการแก้ไขข้ามเครื่องบน Cloud Firestore และวางไฟล์ AndroidManifest.xml เพื่อตรวจสอบสิทธิ์จริงก่อนปล่อยทดสอบกับทีม'
                : 'Persist remediation status to Cloud Firestore and analyze raw AndroidManifest.xml files locally.'}
            </p>
          </div>

          {/* Tool Mode Switch + Primary Actions */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="flex items-center p-1 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl">
              <button
                type="button"
                onClick={() => setToolMode('packages')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  toolMode === 'packages'
                    ? 'bg-[#136F9D] text-white'
                    : 'text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white'
                }`}
              >
                {isThai ? 'สแกนแพ็กเกจ' : 'Package Audit'}
              </button>
              <button
                type="button"
                onClick={() => setToolMode('manifest')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  toolMode === 'manifest'
                    ? 'bg-[#136F9D] text-white'
                    : 'text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>AndroidManifest.xml</span>
              </button>
            </div>

            {toolMode === 'packages' && (
              <>
                {stats.cloakedCount + stats.outdatedCount > 0 && !isScanning && (
                  <button
                    type="button"
                    onClick={handleRemediateAll}
                    className="min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold text-[#1E242B] dark:text-slate-100 bg-[#F4F6F9] dark:bg-[#1A1F26] hover:bg-[#EBEEF3] dark:hover:bg-[#232A34] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
                  >
                    <Wrench className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
                    <span>{isThai ? 'แก้ไขทั้งหมด' : 'Remediate All'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSaveCloudReport}
                  disabled={isSavingCloud}
                  className="min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold text-[#136F9D] dark:text-[#38BDF8] bg-[#EBF5FA] dark:bg-[#152B39] hover:bg-[#DCEEF7] border border-[#136F9D]/30 rounded-xl transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 disabled:opacity-60"
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>
                    {isSavingCloud
                      ? isThai
                        ? 'กำลังบันทึก...'
                        : 'Saving...'
                      : user
                        ? isThai
                          ? 'บันทึกลง Firebase'
                          : 'Save to Firebase'
                        : isThai
                          ? 'ล็อกอินเพื่อบันทึก'
                          : 'Sign in to Save'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleStartScan}
                  disabled={isScanning}
                  className="min-h-[42px] px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#136F9D] hover:bg-[#0E567A] active:scale-[0.98] rounded-xl transition-all disabled:opacity-60 whitespace-nowrap shrink-0 flex items-center gap-2 shadow-sm"
                >
                  <RotateCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
                  <span>
                    {isScanning
                      ? isThai
                        ? 'กำลังตรวจสอบ...'
                        : 'Auditing...'
                      : isThai
                        ? 'เริ่มสแกนนโยบาย'
                        : 'Run Policy Scan'}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>

        {toolMode === 'manifest' ? (
          <ManifestAnalyzer language={language} onNotify={onNotify} />
        ) : (
          <>
            {/* 4-Column Summary Metric Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-5">
                <div className="text-xs text-[#475569] dark:text-slate-300 mb-1">
                  {isThai ? 'แพ็กเกจทั้งหมดในยี่ห้อ' : 'Packages Audited'}
                </div>
                <div className="text-2xl font-extrabold text-[#1E242B] dark:text-slate-100 font-mono tabular-nums">
                  {stats.total}
                </div>
                <div className="text-xs text-[#64748B] dark:text-slate-400 mt-1 truncate">
                  {device.brand} Ecosystem
                </div>
              </div>

              <div className="bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-5">
                <div className="text-xs text-[#475569] dark:text-slate-300 mb-1">
                  {isThai ? 'พฤติกรรมอำพราง / ซ่อนสิทธิ์' : 'Cloaked & Deceptive'}
                </div>
                <div
                  className={`text-2xl font-extrabold font-mono tabular-nums ${
                    stats.cloakedCount > 0
                      ? 'text-[#C2410C] dark:text-orange-400'
                      : 'text-[#15803D] dark:text-emerald-400'
                  }`}
                >
                  {stats.cloakedCount}
                </div>
                <div className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                  {stats.cloakedCount > 0
                    ? isThai
                      ? 'พบ Overlay / Accessibility แฝง'
                      : 'Hidden overlays / intent leaks'
                    : isThai
                      ? 'ไม่พบพฤติกรรมอำพราง'
                      : 'Zero cloaked behaviors'}
                </div>
              </div>

              <div className="bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-5">
                <div className="text-xs text-[#475569] dark:text-slate-300 mb-1">
                  {isThai ? 'นโยบายล้าหลัง (SDK < 34)' : 'Outdated Policies'}
                </div>
                <div
                  className={`text-2xl font-extrabold font-mono tabular-nums ${
                    stats.outdatedCount > 0
                      ? 'text-[#B91C1C] dark:text-red-400'
                      : 'text-[#15803D] dark:text-emerald-400'
                  }`}
                >
                  {stats.outdatedCount}
                </div>
                <div className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                  {isThai ? 'Cleartext HTTP / สิทธิ์เก่า' : 'Legacy API & network rules'}
                </div>
              </div>

              <div className="bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-5">
                <div className="text-xs text-[#475569] dark:text-slate-300 mb-1">
                  {isThai ? 'คะแนนความโปร่งใส' : 'Transparency Score'}
                </div>
                <div className="text-2xl font-extrabold text-[#136F9D] dark:text-[#38BDF8] font-mono tabular-nums">
                  {stats.trustScore}%
                </div>
                <div className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                  {stats.safeCount}/{stats.total} {isThai ? 'ผ่านมาตรฐาน 2.6+' : 'compliant'}
                </div>
              </div>
            </div>

            {/* Live Progress */}
            {isScanning && (
              <ScanProgress
                phases={scanPhases}
                phaseIndex={scanPhaseIndex}
                currentPackage={currentScanningPkg}
                progress={scanProgress}
              />
            )}

            {/* Main Scanner Table */}
            <div className="bg-white dark:bg-[#161B22] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl overflow-hidden shadow-xs">
              <div className="p-4 sm:p-5 bg-[#F4F6F9] dark:bg-[#1A1F26] border-b border-[#E2E8F0] dark:border-[#2C3542] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white dark:bg-[#121519] rounded-xl border border-[#E2E8F0] dark:border-[#2C3542]">
                  <button
                    type="button"
                    onClick={() => setActiveFilter('all')}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      activeFilter === 'all'
                        ? 'bg-[#136F9D] text-white'
                        : 'text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white'
                    }`}
                  >
                    {isThai ? `ทั้งหมด (${stats.total})` : `All (${stats.total})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveFilter('cloaked')}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      activeFilter === 'cloaked'
                        ? 'bg-[#C2410C] text-white'
                        : 'text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white'
                    }`}
                  >
                    {isThai
                      ? `พฤติกรรมอำพราง (${stats.cloakedCount})`
                      : `Cloaked (${stats.cloakedCount})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveFilter('outdated')}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      activeFilter === 'outdated'
                        ? 'bg-[#B91C1C] text-white'
                        : 'text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white'
                    }`}
                  >
                    {isThai
                      ? `นโยบายล้าหลัง (${stats.outdatedCount})`
                      : `Outdated (${stats.outdatedCount})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveFilter('safe')}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      activeFilter === 'safe'
                        ? 'bg-[#15803D] text-white'
                        : 'text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white'
                    }`}
                  >
                    {isThai ? `โปร่งใส (${stats.safeCount})` : `Safe (${stats.safeCount})`}
                  </button>
                </div>

                <div className="relative w-full md:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B] dark:text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isThai ? 'ค้นหาชื่อแอพ, แพ็กเกจ, CVE...' : 'Search app, package, or CVE...'
                    }
                    className="w-full min-h-[40px] pl-9 pr-4 py-2 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-xs sm:text-sm text-[#1E242B] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#136F9D] transition-colors"
                  />
                </div>
              </div>

              {filteredApps.length > 0 ? (
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#2C3542]">
                  {visibleApps.map((app) => {
                    const effectiveSeverity = app.patched ? 'safe' : app.severity;
                    const { label, textColor, Icon } = getSeverityPresentation(
                      effectiveSeverity,
                      app.patched
                    );
                    const isExpanded = expandedAppId === app.id;

                    return (
                      <div key={app.id}>
                        <button
                          type="button"
                          onClick={() => setExpandedAppId(isExpanded ? null : app.id)}
                          className="w-full px-5 py-4 text-left hover:bg-[#F4F6F9] dark:hover:bg-[#1A1F26] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-[#1E242B] dark:text-slate-100 truncate">
                                {app.appName}
                              </span>
                              {app.patched && app.severity !== 'safe' && (
                                <span className="text-xs text-[#15803D] dark:text-emerald-400 font-semibold whitespace-nowrap">
                                  · {isThai ? 'แก้ไขแล้ว' : 'Resolved'}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B] dark:text-slate-400 mt-1">
                              <span className="font-mono">{app.packageName}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                Target SDK {app.targetSdk}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{getSignatureLabel(app.signatureStatus)}</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                            <div
                              className={`flex items-center gap-1.5 text-xs font-semibold ${textColor} whitespace-nowrap`}
                            >
                              <Icon className="w-4 h-4 shrink-0" />
                              <span>{label}</span>
                            </div>
                            <div className="text-[#64748B] dark:text-slate-400">
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </div>
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="px-5 pb-6 pt-3 bg-[#F4F6F9] dark:bg-[#1A1F26] border-t border-[#E2E8F0] dark:border-[#2C3542]">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
                              <div className="lg:col-span-8 space-y-4">
                                <div>
                                  <h4 className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                                    {isThai ? app.findingTitleTh : app.findingTitleEn}
                                  </h4>
                                  <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-1.5 leading-relaxed max-w-3xl">
                                    {isThai ? app.findingDetailTh : app.findingDetailEn}
                                  </p>
                                </div>

                                <div className="p-3.5 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl">
                                  <div className="text-xs font-bold text-[#136F9D] dark:text-[#38BDF8] mb-1">
                                    {isThai
                                      ? 'สัญญาณนโยบายและพฤติกรรมอำพราง:'
                                      : 'Policy & Cloaking Signal:'}
                                  </div>
                                  <p className="text-xs text-[#1E242B] dark:text-slate-200">
                                    {isThai ? app.cloakedIndicatorTh : app.cloakedIndicatorEn}
                                  </p>
                                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1.5">
                                    {isThai ? app.devNewsNoteTh : app.devNewsNoteEn}
                                  </p>
                                </div>

                                <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-xs">
                                  <div>
                                    <span className="text-[#64748B] dark:text-slate-400">
                                      {isThai ? 'สิทธิ์ที่ตรวจสอบ: ' : 'Audited Permissions: '}
                                    </span>
                                    <span className="font-mono text-[#1E242B] dark:text-slate-200">
                                      {app.flaggedPermissions.join(' · ')}
                                    </span>
                                  </div>
                                  {app.cveIds.length > 0 && (
                                    <div>
                                      <span className="text-[#64748B] dark:text-slate-400">CVE: </span>
                                      <span className="font-mono text-[#B91C1C] dark:text-red-400 font-semibold">
                                        {app.cveIds.join(' · ')}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="lg:col-span-4 flex flex-col justify-between bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4">
                                <div>
                                  <div className="flex items-center gap-2 text-xs font-bold text-[#1E242B] dark:text-slate-100 mb-1.5">
                                    <Lock className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
                                    <span>
                                      {isThai ? 'แนวทางแก้ไขแนะนำ' : 'Recommended Action'}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                                    {isThai ? app.remediationTh : app.remediationEn}
                                  </p>
                                </div>

                                <div className="pt-4 mt-4 border-t border-[#E2E8F0] dark:border-[#2C3542]">
                                  {!app.patched && app.severity !== 'safe' ? (
                                    <button
                                      type="button"
                                      onClick={(e) => handleRemediateApp(app.id, e)}
                                      className="w-full min-h-[42px] px-4 py-2 bg-[#136F9D] hover:bg-[#0E567A] text-white font-semibold text-xs rounded-xl transition-colors whitespace-nowrap flex items-center justify-center gap-2"
                                    >
                                      <Wrench className="w-3.5 h-3.5" />
                                      <span>
                                        {isThai ? app.actionLabelTh : app.actionLabelEn}
                                      </span>
                                    </button>
                                  ) : (
                                    <div className="flex items-center justify-center gap-2 py-2 text-xs font-semibold text-[#15803D] dark:text-emerald-400">
                                      <ShieldCheck className="w-4 h-4" />
                                      <span>
                                        {isThai ? 'ผ่านเกณฑ์โปร่งใสแล้ว' : 'Compliance Verified'}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {visibleApps.length < filteredApps.length && (
                    <div className="p-4 text-center">
                      <button
                        type="button"
                        onClick={() => setAppPage((page) => page + 1)}
                        className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] border border-[#136F9D]/30 rounded-xl"
                      >
                        {isThai ? 'โหลดแพ็กเกจเพิ่มเติม' : 'Load more packages'}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-12 px-6 text-center">
                  <Smartphone className="w-8 h-8 text-[#94A3B8] mx-auto mb-3" />
                  <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                    {isThai ? 'ไม่พบรายการที่ตรงกับเงื่อนไข' : 'No matching packages found'}
                  </div>
                  <p className="text-xs text-[#475569] dark:text-slate-400 mt-1 mb-4">
                    {isThai
                      ? 'ลองล้างคำค้นหาหรือเปลี่ยนตัวกรองเพื่อดูรายการทั้งหมด'
                      : 'Reset filters to inspect all audited packages.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFilter('all');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#136F9D] hover:bg-[#0E567A] rounded-xl transition-colors"
                  >
                    {isThai ? 'แสดงทั้งหมด' : 'Reset Filters'}
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* Cloud Saved Audit Reports from Firestore */}
        {user && auditReports.length > 0 && (
          <div className="bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                  {isThai
                    ? 'ประวัติรายงานการตรวจที่บันทึกใน Firebase'
                    : 'Saved Cloud Audit Reports (Firestore)'}
                </h3>
                <p className="text-xs text-[#475569] dark:text-slate-300">
                  {isThai
                    ? 'ข้อมูลถูกผูกสิทธิ์กับบัญชี Google ของคุณเท่านั้น'
                    : 'Strictly isolated and synced to your authenticated Google account.'}
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-[#136F9D] dark:text-[#38BDF8] tabular-nums">
                {auditReports.length} / 10
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {auditReports.map((rep) => (
                <div
                  key={rep.reportId}
                  className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                      {rep.brand} ·{' '}
                      <span className="font-mono text-[#136F9D] dark:text-[#38BDF8]">
                        {rep.trustScore}%
                      </span>
                    </div>
                    <div className="text-xs text-[#475569] dark:text-slate-300 mt-1 font-mono tabular-nums">
                      {isThai ? 'อำพราง' : 'Cloaked'}: {rep.cloakedRiskCount} ·{' '}
                      {isThai ? 'ล้าหลัง' : 'Outdated'}: {rep.outdatedPolicyCount}
                    </div>
                    <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
                      {isThai ? 'แก้ไขแล้ว' : 'Resolved'}: {rep.remediatedIds.length}/
                      {rep.totalPackages}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteAuditReport(rep.reportId)}
                    className="p-2 text-[#64748B] hover:text-[#B91C1C] hover:bg-[#FEF2F2] dark:hover:bg-red-950/40 rounded-lg transition-colors"
                    title={isThai ? 'ลบรายงาน' : 'Delete Report'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
