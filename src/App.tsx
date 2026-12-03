/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Navbar, ThemeMode, WorkspaceTab } from './components/Navbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Footer } from './components/Footer';
import {
  AutoUpdateConfig,
  BrandId,
  DeviceProfile,
  Language,
  UpdatePackage,
} from './types';
import { BRAND_OTA_PACKAGES, BRAND_SUMMARIES } from './data/brandProfiles';
import { useFirebase } from './context/FirebaseContext';
import {
  WIKI_SNAPSHOT_VERSION,
  WikipediaCacheStats,
  getWikipediaCacheStats,
  isAggressiveWikiCacheEnabled,
  persistWikipediaOfflineSnapshot,
  setAggressiveWikiCacheEnabled,
} from './utils/wikipediaOfflineCache';
import { ProfileSubject } from './utils/developerProfileAsset';
import { CheckCircle2, Download, ShieldCheck, Smartphone, Users } from 'lucide-react';

const SPLASH_SESSION_KEY = 'bustore_splash_seen';
const THEME_STORAGE_KEY = 'bustore_theme';
const BrandSplashIntro = lazy(() =>
  import('./components/BrandSplashIntro').then((module) => ({ default: module.BrandSplashIntro }))
);
const HeroStatusCard = lazy(() =>
  import('./components/HeroStatusCard').then((module) => ({ default: module.HeroStatusCard }))
);
const SecurityScanner = lazy(() =>
  import('./components/SecurityScanner').then((module) => ({ default: module.SecurityScanner }))
);
const BatteryHealthCard = lazy(() =>
  import('./components/BatteryHealthCard').then((module) => ({ default: module.BatteryHealthCard }))
);
const AutoUpdateSection = lazy(() =>
  import('./components/AutoUpdateSection').then((module) => ({ default: module.AutoUpdateSection }))
);
const PreUpdateChecklist = lazy(() =>
  import('./components/PreUpdateChecklist').then((module) => ({ default: module.PreUpdateChecklist }))
);
const RoadmapExplorer = lazy(() =>
  import('./components/RoadmapExplorer').then((module) => ({ default: module.RoadmapExplorer }))
);
const WikipediaMasterTable = lazy(() =>
  import('./components/WikipediaMasterTable').then((module) => ({ default: module.WikipediaMasterTable }))
);
const TroubleshootingSection = lazy(() =>
  import('./components/TroubleshootingSection').then((module) => ({ default: module.TroubleshootingSection }))
);
const CommunityPortal = lazy(() =>
  import('./components/CommunityPortal').then((module) => ({ default: module.CommunityPortal }))
);
const SettingsGuideModal = lazy(() =>
  import('./components/SettingsGuideModal').then((module) => ({ default: module.SettingsGuideModal }))
);
const OtaSimulatorModal = lazy(() =>
  import('./components/OtaSimulatorModal').then((module) => ({ default: module.OtaSimulatorModal }))
);
const ApkDownloadModal = lazy(() =>
  import('./components/ApkDownloadModal').then((module) => ({ default: module.ApkDownloadModal }))
);
const ProfilePreviewModal = lazy(() =>
  import('./components/ProfilePreviewModal').then((module) => ({ default: module.ProfilePreviewModal }))
);
const MobilePwaEdition = lazy(() =>
  import('./components/MobilePwaEdition').then((module) => ({ default: module.MobilePwaEdition }))
);

function AppLoadingFallback() {
  return (
    <div className="flex min-h-32 items-center justify-center text-sm text-slate-500" role="status">
      Loading...
    </div>
  );
}

function getBrandDevice(brand: BrandId): DeviceProfile {
  const summary = BRAND_SUMMARIES.find((b) => b.brand === brand) || BRAND_SUMMARIES[0];
  return { ...summary.representativeDevice };
}

export default function App() {
  const { user, userAccount, communityProfile, saveUserPreferences } = useFirebase();

  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [language, setLanguage] = useState<Language>('th');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [selectedBrand, setSelectedBrand] = useState<BrandId>('Samsung');
  const [currentDevice, setCurrentDevice] = useState<DeviceProfile>(() =>
    getBrandDevice('Samsung')
  );
  const [availableUpdate, setAvailableUpdate] = useState<UpdatePackage | null>(
    () => BRAND_OTA_PACKAGES['Samsung'] || null
  );
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [showOtaModal, setShowOtaModal] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showApkModal, setShowApkModal] = useState<boolean>(false);
  const [profileModalSubject, setProfileModalSubject] = useState<ProfileSubject | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [shieldTriggerCount, setShieldTriggerCount] = useState<number>(0);
  const [isMobileEdition, setIsMobileEdition] = useState<boolean>(() => {
    try {
      return (
        window.location.pathname === '/mobile' ||
        new URLSearchParams(window.location.search).get('mode') === 'mobile'
      );
    } catch {
      return false;
    }
  });
  const [aggressiveWikiCache, setAggressiveWikiCache] = useState<boolean>(() =>
    isAggressiveWikiCacheEnabled()
  );
  const [isWikiCacheBusy, setIsWikiCacheBusy] = useState<boolean>(false);
  const [wikiCacheStats, setWikiCacheStats] = useState<WikipediaCacheStats>({
    enabled: isAggressiveWikiCacheEnabled(),
    cachedAt: null,
    count: 0,
    sizeKb: 0,
    hasSwCache: false,
    hasLocalSnapshot: false,
  });

  const [autoUpdateConfig, setAutoUpdateConfig] = useState<AutoUpdateConfig>({
    enabled: false,
    wifiOnly: true,
    minBatteryPercent: 50,
    idleOnly: true,
    checkIntervalHours: 12,
    autoReboot: true,
    lastCheckedTime: '02:00 น.',
    backgroundStatus: 'idle',
  });

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncedUidRef = useRef<string | null>(null);

  const handleDismissSplash = () => {
    try {
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setShowSplash(false);
  };

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      const link = document.getElementById('app-manifest-link');
      if (link) {
        link.setAttribute('href', isMobileEdition ? '/mobile-manifest.json' : '/manifest.json');
      }
      document.title = isMobileEdition
        ? 'Bu Store Mobile — g.dev/gtsinfx'
        : 'Bu Store — Android Policy Guard, Brand Status & Developer Community';
    } catch {
      // ignore DOM errors
    }
  }, [isMobileEdition]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Hydrate Aggressive Offline Cache stats & auto-refresh when snapshot version updates
  useEffect(() => {
    let active = true;
    (async () => {
      const stats = await getWikipediaCacheStats();
      if (!active) return;
      const isOutdatedVersion = stats.snapshotVersion !== WIKI_SNAPSHOT_VERSION;
      if (stats.enabled && (!stats.hasSwCache || isOutdatedVersion)) {
        await persistWikipediaOfflineSnapshot();
        const refreshed = await getWikipediaCacheStats();
        if (active) {
          setWikiCacheStats(refreshed);
        }
      } else {
        setWikiCacheStats(stats);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Hydrate cloud preferences once per signed-in user session
  useEffect(() => {
    if (!userAccount) {
      syncedUidRef.current = null;
      return;
    }
    if (syncedUidRef.current === userAccount.uid) return;
    syncedUidRef.current = userAccount.uid;

    if (userAccount.preferredLanguage === 'th' || userAccount.preferredLanguage === 'en') {
      setLanguage(userAccount.preferredLanguage);
    }
    if (userAccount.selectedBrand) {
      setSelectedBrand(userAccount.selectedBrand);
      setCurrentDevice(getBrandDevice(userAccount.selectedBrand));
      setAvailableUpdate(BRAND_OTA_PACKAGES[userAccount.selectedBrand] || null);
    }
    if (typeof userAccount.autoUpdateEnabled === 'boolean') {
      setAutoUpdateConfig((prev) => ({
        ...prev,
        enabled: userAccount.autoUpdateEnabled,
      }));
    }
  }, [userAccount]);

  const handleLanguageChange = (nextLang: Language) => {
    setLanguage(nextLang);
    if (user) {
      saveUserPreferences({ preferredLanguage: nextLang });
    }
  };

  const handleSelectBrand = (brand: BrandId) => {
    setSelectedBrand(brand);
    setCurrentDevice(getBrandDevice(brand));
    setAvailableUpdate(BRAND_OTA_PACKAGES[brand] || null);

    if (user) {
      saveUserPreferences({ selectedBrand: brand });
    }

    triggerToast(
      language === 'th'
        ? `เปลี่ยนมุมมองสถานะเป็นยี่ห้อ ${brand} เรียบร้อยแล้ว`
        : `Switched brand status workspace to ${brand}`
    );
  };

  const handleUpdateConfig = (newCfg: Partial<AutoUpdateConfig>) => {
    setAutoUpdateConfig((prev) => {
      const updated = { ...prev, ...newCfg };
      if (newCfg.enabled !== undefined) {
        if (user) {
          saveUserPreferences({ autoUpdateEnabled: newCfg.enabled });
        }
        triggerToast(
          newCfg.enabled
            ? language === 'th'
              ? 'เปิดใช้งานอัปเดตอัตโนมัติในเบื้องหลังเรียบร้อยแล้ว'
              : 'Background auto-update enabled'
            : language === 'th'
              ? 'ปิดการอัปเดตอัตโนมัติแล้ว'
              : 'Auto-update disabled'
        );
      }
      return updated;
    });
  };

  const handleToggleCharging = () => {
    setCurrentDevice((prev) => {
      const nextCharging = !prev.isCharging;
      triggerToast(
        language === 'th'
          ? nextCharging
            ? 'เชื่อมต่อสายชาร์จเรียบร้อย (กำลังชาร์จไฟ)'
            : 'ถอดสายชาร์จออกแล้ว (ใช้งานแบตเตอรี่)'
          : nextCharging
            ? 'Charger connected (Charging)'
            : 'Charger disconnected (Discharging)'
      );
      return {
        ...prev,
        isCharging: nextCharging,
        batteryLevel: nextCharging ? Math.min(100, prev.batteryLevel + 4) : prev.batteryLevel,
      };
    });
  };

  const handleCheckUpdates = () => {
    setIsChecking(true);
    setTimeout(() => {
      setIsChecking(false);
      const pkg = BRAND_OTA_PACKAGES[selectedBrand] || null;
      setAvailableUpdate(pkg);
      if (pkg) {
        triggerToast(
          language === 'th'
            ? `แพ็กเกจอ้างอิง ${selectedBrand}: Android ${pkg.targetAndroidVer} (${pkg.sizeFormatted})`
            : `${selectedBrand} baseline package: Android ${pkg.targetAndroidVer} (${pkg.sizeFormatted})`
        );
      } else {
        triggerToast(
          language === 'th'
            ? 'ซอฟต์แวร์ของยี่ห้อนี้เป็นเวอร์ชันล่าสุดแล้ว'
            : 'Brand ecosystem firmware is up to date'
        );
      }
    }, 900);
  };

  const handleTabChange = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleOpenRegistration = () => {
    handleTabChange('community');
  };

  const handleTriggerShieldScan = () => {
    setShieldTriggerCount((prev) => prev + 1);
    const el = document.getElementById('bustore-shield-scanner');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      setActiveTab('security');
    }
  };

  const handleOpenUsbSync = () => {
    const el = document.getElementById('usb-root-sync-panel');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      setActiveTab('security');
      setTimeout(() => {
        document.getElementById('usb-root-sync-panel')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 120);
    }
  };

  const handleOpenProfileViewer = (override?: Partial<ProfileSubject>) => {
    const defaultDisplayName =
      communityProfile?.displayName || user?.displayName || 'Developer Google 2.6';
    const defaultHandle =
      communityProfile?.handle ||
      user?.email?.split('@')[0] ||
      'android_dev_26';
    const defaultSubtitle = communityProfile
      ? `Bu Store · g.dev/ ${communityProfile.memberTier} · ${communityProfile.primaryBrand}`
      : 'Android Developer News 2.6 · Verified Avatar';

    setProfileModalSubject({
      displayName: override?.displayName || defaultDisplayName,
      handle: override?.handle || defaultHandle,
      subtitle: override?.subtitle || defaultSubtitle,
    });
  };

  const handleToggleAggressiveWikiCache = async (enabled: boolean) => {
    setIsWikiCacheBusy(true);
    try {
      const result = await setAggressiveWikiCacheEnabled(enabled);
      setAggressiveWikiCache(result.enabled);
      setWikiCacheStats(result.stats);
      triggerToast(
        enabled
          ? language === 'th'
            ? `เปิดแคชออฟไลน์ขั้นสูง Wikipedia แล้ว (${result.stats.count} รุ่น)`
            : `Aggressive Offline Caching enabled (${result.stats.count} models cached)`
          : language === 'th'
            ? 'ปิดแคชออฟไลน์ขั้นสูงและล้างสแนปช็อตแล้ว'
            : 'Aggressive Offline Caching disabled & snapshot cleared'
      );
    } finally {
      setIsWikiCacheBusy(false);
    }
  };

  const handleRefreshWikiCache = async () => {
    setIsWikiCacheBusy(true);
    try {
      await persistWikipediaOfflineSnapshot();
      const updated = await getWikipediaCacheStats();
      setWikiCacheStats(updated);
      triggerToast(
        language === 'th'
          ? `รีเฟรชสแนปช็อตตาราง Wikipedia เรียบร้อย (${updated.count} รุ่น)`
          : `Refreshed Wikipedia Master Table snapshot (${updated.count} models)`
      );
    } finally {
      setIsWikiCacheBusy(false);
    }
  };

  const handleCompleteUpdate = (
    newAndroidVer: number,
    newUiVer: string,
    newBuild: string,
    newPatch: string
  ) => {
    setCurrentDevice((prev) => ({
      ...prev,
      currentAndroidVer: newAndroidVer,
      currentUiVer: newUiVer,
      buildNumber: newBuild,
      securityPatchDate: newPatch,
      storageFreeGb: Math.max(10, Number((prev.storageFreeGb - 2.5).toFixed(1))),
    }));
    setAvailableUpdate(null);
    triggerToast(
      language === 'th'
        ? `จำลองอัปเกรด ${selectedBrand} เป็น Android ${newAndroidVer} สำเร็จแล้ว`
        : `Simulated ${selectedBrand} upgrade to Android ${newAndroidVer} complete!`
    );
  };

  const handleSwitchMobileEdition = (enable: boolean) => {
    setIsMobileEdition(enable);
    try {
      const targetPath = enable ? '/mobile' : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    } catch {
      // ignore history errors
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isThai = language === 'th';

  if (isMobileEdition) {
    return (
      <>
        <Suspense fallback={<AppLoadingFallback />}>
          <MobilePwaEdition
            language={language}
            onLanguageChange={handleLanguageChange}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            selectedBrand={selectedBrand}
            onSelectBrand={handleSelectBrand}
            device={currentDevice}
            availableUpdate={availableUpdate}
            onExitMobileMode={() => handleSwitchMobileEdition(false)}
            onOpenApkModal={() => setShowApkModal(true)}
            onNotify={triggerToast}
          />
        </Suspense>

        <OfflineIndicator language={language} />

        {showApkModal && (
          <Suspense fallback={null}>
            <ApkDownloadModal
              isOpen={showApkModal}
              onClose={() => setShowApkModal(false)}
              language={language}
              onOpenMobileEdition={() => handleSwitchMobileEdition(true)}
            />
          </Suspense>
        )}

        {toastMessage && (
          <div className="fixed top-16 right-4 z-50 max-w-xs">
            <div className="bg-white dark:bg-[#1E242B] border-2 border-[#1877F2] text-[#1E242B] dark:text-slate-100 px-3.5 py-2.5 rounded-2xl shadow-lg flex items-center gap-2 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 text-[#1877F2] shrink-0" />
              <span>{toastMessage}</span>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white dark:bg-[#121519] text-[#1E242B] dark:text-slate-100 flex flex-col font-sans selection:bg-[#136F9D] selection:text-white border-x-2 sm:border-x-4 border-[#1877F2] transition-colors">
      {showSplash && (
        <Suspense fallback={null}>
          <BrandSplashIntro onDismiss={handleDismissSplash} />
        </Suspense>
      )}

      <Navbar
        language={language}
        onLanguageChange={handleLanguageChange}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onQuickCheck={handleCheckUpdates}
        onOpenRegistration={handleOpenRegistration}
        onOpenSettings={() => setShowSettingsModal(true)}
        onOpenProfile={() => handleOpenProfileViewer()}
        onOpenMobileEdition={() => handleSwitchMobileEdition(true)}
        onOpenInstallModal={() => setShowApkModal(true)}
        isChecking={isChecking}
      />

      <main className="flex-1 pb-20 md:pb-0">
        <Suspense fallback={<AppLoadingFallback />}>
          {activeTab === 'overview' && (
          <>
            <HeroStatusCard
              selectedBrand={selectedBrand}
              onSelectBrand={handleSelectBrand}
              device={currentDevice}
              availableUpdate={availableUpdate}
              isChecking={isChecking}
              onCheckUpdates={handleCheckUpdates}
              onStartOtaSimulation={() => setShowOtaModal(true)}
              onOpenSettingsGuide={() => setShowSettingsModal(true)}
              onOpenApkModal={() => setShowApkModal(true)}
              onGoToPolicyAudit={() => handleTabChange('security')}
              onGoToCommunity={() => handleTabChange('community')}
              onOpenProfile={() => handleOpenProfileViewer()}
              onTriggerShieldScan={handleTriggerShieldScan}
              onOpenUsbSync={handleOpenUsbSync}
              autoUpdateEnabled={autoUpdateConfig.enabled}
              language={language}
            />

            <SecurityScanner
              device={currentDevice}
              language={language}
              onNotify={triggerToast}
              onOpenApkModal={() => setShowApkModal(true)}
              onDetectedBrand={handleSelectBrand}
              shieldTriggerSignal={shieldTriggerCount}
            />

            {/* Balanced Left-Right Google-style Shortcut Cards */}
            <section className="py-10 bg-[#F4F6F9] dark:bg-[#181C22] border-t border-[#E2E8F0] dark:border-slate-700/80 transition-colors">
              <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white dark:bg-[#1E242B] border-2 border-[#136F9D]/25 dark:border-[#38BDF8]/25 rounded-3xl p-6 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] mb-1">
                      {isThai ? 'อัปเดต OTA & ฮาร์ดแวร์' : 'OTA & Battery Diagnostics'}
                    </div>
                    <h3 className="text-lg font-bold text-[#1E242B] dark:text-slate-100">
                      {isThai
                        ? 'ดูกราฟแบตเตอรี่ 24 ชม., ตาราง Wikipedia และคู่มือแก้ปัญหา'
                        : 'Battery 24h Telemetry, Wikipedia Table & Recovery'}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-1.5">
                      {isThai
                        ? 'ตรวจสุขภาพแบตเตอรี่ก่อนอัปเดต ตั้งค่าอัปเดตอัตโนมัติ และส่งออกตาราง Wikitext ทุกยี่ห้อในไฟล์เดียว'
                        : 'Inspect 24h discharge curves, configure background OTA, and export the single-file Wikipedia matrix.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTabChange('updates')}
                    className="self-start min-h-[42px] px-4 py-2 bg-[#136F9D] hover:bg-[#0E567A] dark:bg-[#1E82B3] dark:hover:bg-[#136F9D] text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center gap-2"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>{isThai ? 'เปิดศูนย์อัปเดต & แบตเตอรี่' : 'Open Updates & Battery'}</span>
                  </button>
                </div>

                <div className="bg-white dark:bg-[#1E242B] border-2 border-[#136F9D]/25 dark:border-[#38BDF8]/25 rounded-3xl p-6 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] mb-1">
                      g.dev/ Team Pilot
                    </div>
                    <h3 className="text-lg font-bold text-[#1E242B] dark:text-slate-100">
                      {isThai
                        ? 'รายชื่อสมาชิกทีม & คิวตรวจสอบนโยบาย Bu Store'
                        : 'Bu Store Team Directory & Policy Moderation'}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-1.5">
                      {isThai
                        ? 'ดูรายชื่อทีมทดสอบที่ลงทะเบียน g.dev/ ส่งเคสตรวจสอบเข้าคิวอนุมัติ และบันทึกโปรไฟล์บน Firebase'
                        : 'Browse registered g.dev/ team handles, submit policy findings, and manage approvals.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTabChange('community')}
                    className="self-start min-h-[42px] px-4 py-2 bg-[#EBF5FA] hover:bg-[#DCEEF8] dark:bg-[#152B39] dark:hover:bg-[#1B384A] text-[#136F9D] dark:text-[#38BDF8] border border-[#136F9D]/30 dark:border-[#38BDF8]/30 text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center gap-2"
                  >
                    <Users className="w-4 h-4" />
                    <span>{isThai ? 'ไปที่หน้าชุมชนทีม g.dev/' : 'Open Team Portal'}</span>
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'security' && (
          <>
            <SecurityScanner
              device={currentDevice}
              language={language}
              onNotify={triggerToast}
              onOpenApkModal={() => setShowApkModal(true)}
              onDetectedBrand={handleSelectBrand}
              shieldTriggerSignal={shieldTriggerCount}
            />
            <PreUpdateChecklist device={currentDevice} language={language} />
          </>
        )}

        {activeTab === 'updates' && (
          <>
            <BatteryHealthCard
              device={currentDevice}
              onToggleCharging={handleToggleCharging}
              language={language}
              onNotify={triggerToast}
            />
            <AutoUpdateSection
              device={currentDevice}
              config={autoUpdateConfig}
              onUpdateConfig={handleUpdateConfig}
              language={language}
            />
            <PreUpdateChecklist device={currentDevice} language={language} />
            <RoadmapExplorer language={language} />
            <WikipediaMasterTable
              language={language}
              aggressiveCacheEnabled={aggressiveWikiCache}
              cacheStats={wikiCacheStats}
              onOpenSettings={() => setShowSettingsModal(true)}
            />
            <TroubleshootingSection language={language} />
          </>
        )}

          {activeTab === 'community' && (
            <CommunityPortal
              language={language}
              selectedBrand={selectedBrand}
              onNotify={triggerToast}
              onOpenProfile={handleOpenProfileViewer}
            />
          )}
        </Suspense>
      </main>

      <Footer language={language} onTabChange={handleTabChange} />

      <OfflineIndicator language={language} />

      {/* Mobile Floating Quick Action Bar */}
      <div className="md:hidden fixed bottom-3 left-3 right-3 z-30">
        <div className="bg-white/95 dark:bg-[#1A1F26]/95 backdrop-blur-md border-2 border-[#1877F2] p-2 rounded-2xl shadow-lg flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleTabChange('security')}
            className="flex-1 min-h-[42px] px-3 bg-[#F4F6F9] hover:bg-[#EBEEF3] dark:bg-[#242B34] dark:hover:bg-[#2C3440] text-xs font-semibold text-[#1E242B] dark:text-slate-100 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
            <span>{isThai ? 'ตรวจนโยบาย' : 'Policy Audit'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (availableUpdate) {
                setShowOtaModal(true);
              } else {
                handleCheckUpdates();
              }
            }}
            className="flex-1 min-h-[42px] px-3 bg-[#136F9D] hover:bg-[#0E567A] dark:bg-[#1E82B3] dark:hover:bg-[#136F9D] text-xs font-bold text-white rounded-xl flex items-center justify-center gap-1.5 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>
              {availableUpdate
                ? isThai
                  ? 'จำลอง OTA'
                  : 'Simulate OTA'
                : isThai
                  ? 'เช็คอัปเดต'
                  : 'Check'}
            </span>
          </button>
        </div>
      </div>

      {/* Modals */}
      {showOtaModal && availableUpdate && (
        <Suspense fallback={null}>
          <OtaSimulatorModal
            isOpen={showOtaModal}
            onClose={() => setShowOtaModal(false)}
            device={currentDevice}
            updatePackage={availableUpdate}
            onCompleteUpdate={handleCompleteUpdate}
            language={language}
          />
        </Suspense>
      )}

      {showSettingsModal && (
        <Suspense fallback={null}>
          <SettingsGuideModal
            isOpen={showSettingsModal}
            onClose={() => setShowSettingsModal(false)}
            language={language}
            aggressiveWikiCache={aggressiveWikiCache}
            onToggleAggressiveWikiCache={handleToggleAggressiveWikiCache}
            wikiCacheStats={wikiCacheStats}
            onRefreshWikiCache={handleRefreshWikiCache}
            isCacheBusy={isWikiCacheBusy}
          />
        </Suspense>
      )}

      {showApkModal && (
        <Suspense fallback={null}>
          <ApkDownloadModal
            isOpen={showApkModal}
            onClose={() => setShowApkModal(false)}
            language={language}
            onOpenMobileEdition={() => handleSwitchMobileEdition(true)}
          />
        </Suspense>
      )}

      {profileModalSubject && (
        <Suspense fallback={null}>
          <ProfilePreviewModal
            isOpen
            onClose={() => setProfileModalSubject(null)}
            language={language}
            subject={profileModalSubject}
            onNotify={triggerToast}
          />
        </Suspense>
      )}

      {/* Crisp Dual-Mode System Notification Toast */}
      {toastMessage && (
        <div className="fixed top-20 right-4 sm:right-8 z-50 max-w-sm">
          <div className="bg-white dark:bg-[#1E242B] border-2 border-[#1877F2] text-[#1E242B] dark:text-slate-100 px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2.5 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8] shrink-0" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
}
