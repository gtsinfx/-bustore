import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Moon,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sun,
  Terminal,
} from 'lucide-react';
import { BrandId, DeviceProfile, Language, UpdatePackage } from '../types';
import { BRAND_SUMMARIES } from '../data/brandProfiles';
import { BuStoreShieldScanner } from './BuStoreShieldScanner';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeMode } from './Navbar';

interface MobilePwaEditionProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  selectedBrand: BrandId;
  onSelectBrand: (brand: BrandId) => void;
  device: DeviceProfile;
  availableUpdate: UpdatePackage | null;
  onExitMobileMode: () => void;
  onOpenApkModal: () => void;
  onNotify: (msg: string) => void;
}

export const MobilePwaEdition: React.FC<MobilePwaEditionProps> = ({
  language,
  onLanguageChange,
  theme,
  onToggleTheme,
  selectedBrand,
  onSelectBrand,
  device,
  availableUpdate,
  onExitMobileMode,
  onOpenApkModal,
  onNotify,
}) => {
  const isThai = language === 'th';
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isUpdatingSw, setIsUpdatingSw] = useState(false);

  const mobileOriginUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/mobile` : 'https://g.dev/gtsinfx';

  const handleCheckSwUpdate = async () => {
    setIsUpdatingSw(true);
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
          reg.waiting?.postMessage({ type: 'SKIP_WAITING' });
        }
      }
      onNotify(
        isThai
          ? 'อัปเดตเวอร์ชันและแคชล่าสุด (Bu Store v2.6.2 · ธ.ค. 2026) เรียบร้อยแล้ว'
          : 'Synced latest Bu Store v2.6.2 (Dec 2026) cache & Service Worker'
      );
    } catch {
      onNotify(isThai ? 'พร้อมใช้งานเวอร์ชันล่าสุด 2.6.2 แล้ว' : 'Running latest v2.6.2');
    } finally {
      setTimeout(() => setIsUpdatingSw(false), 500);
    }
  };

  const handleCopyMobileUrl = async () => {
    try {
      await navigator.clipboard.writeText(mobileOriginUrl);
      setCopiedUrl(true);
      onNotify(
        isThai
          ? 'คัดลอกลิงก์ Mobile PWA (/mobile) เพื่อนำไปเปิดใน Chrome มือถือแล้ว'
          : 'Copied Mobile PWA link (/mobile) for Android Chrome'
      );
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      onNotify(mobileOriginUrl);
    }
  };

  const handleDownloadTwaManifest = () => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://bustore.web.app';
    const host = origin.replace(/^https?:\/\//, '');

    const twaManifest = {
      packageId: 'dev.g.gtsinfx.bustore.mobile',
      host,
      name: 'Bu Store Mobile · g.dev/gtsinfx',
      launcherName: 'Bu Mobile',
      display: 'standalone',
      themeColor: '#1877F2',
      navigationColor: '#FFFFFF',
      navigationColorDark: '#121519',
      backgroundColor: '#FFFFFF',
      enableNotifications: true,
      startUrl: '/mobile',
      iconUrl: `${origin}/pwa-512x512.png`,
      maskableIconUrl: `${origin}/pwa-maskable-512x512.png`,
      appVersionName: '2.6.2-mobile',
      appVersionCode: 28,
      signingKey: {
        path: './android.keystore',
        alias: 'gtsinfx_bustore',
      },
      developerProfile: 'https://g.dev/gtsinfx',
      fallbackType: 'customtabs',
    };

    const blob = new Blob([JSON.stringify(twaManifest, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'twa-manifest.mobile.gtsinfx.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    onNotify(
      isThai
        ? 'ดาวน์โหลดไฟล์ตั้งค่า TWA / Bubblewrap APK (g.dev/gtsinfx) เรียบร้อย'
        : 'Downloaded TWA Bubblewrap APK config for g.dev/gtsinfx'
    );
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] dark:bg-[#121519] text-[#1E242B] dark:text-slate-100 flex flex-col">
      {/* Facebook Blue + Crisp White Mobile Top Bar */}
      <header className="sticky top-0 z-40 bg-[#1877F2] text-white shadow-sm">
        <div className="max-w-lg mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white p-0.5 flex items-center justify-center shrink-0 shadow-xs">
              <img
                src="/assets/aistudio/received_28584626341216518_9c48fc9f.jpeg"
                alt="Bu Store Mobile Logo"
                className="w-full h-full object-contain rounded-lg"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold leading-tight truncate">
                Bu Store Mobile
              </div>
              <div className="text-[10px] sm:text-[11px] text-white/85 font-mono truncate">
                g.dev/gtsinfx · v2.6.2
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleCheckSwUpdate}
              disabled={isUpdatingSw}
              aria-label={isThai ? 'เช็คอัปเดตเวอร์ชัน' : 'Check App Update'}
              title={isThai ? 'อัปเดตแคชและเวอร์ชันล่าสุด' : 'Refresh App Update'}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isUpdatingSw ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle Theme"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => onLanguageChange(isThai ? 'en' : 'th')}
              className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold transition-colors"
            >
              {isThai ? 'EN' : 'ไทย'}
            </button>

            <button
              type="button"
              onClick={onExitMobileMode}
              title={isThai ? 'กลับหน้าหลัก (เวอร์ชันเต็ม)' : 'Full Desktop Hub'}
              className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-xl bg-white text-[#1877F2] hover:bg-white/90 text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isThai ? 'หลัก' : 'Hub'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Viewport Content (max-w-lg phone column) */}
      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-5 space-y-5 pb-20">
        {/* Developer Profile + Facebook Blue/White Brand Card */}
        <section className="bg-white dark:bg-[#161B22] border-2 border-[#1877F2] rounded-3xl p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-2xl bg-white border-2 border-[#1877F2] p-1.5 shrink-0 flex items-center justify-center">
              <img
                src="/assets/aistudio/received_28584626341216518_9c48fc9f.jpeg"
                alt="Bu Store Logo"
                className="w-full h-full object-contain rounded-xl"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#1877F2] dark:text-[#38BDF8]">
                {isThai ? 'เวอร์ชันแยกเฉพาะมือถือ (Mobile PWA)' : 'Dedicated Mobile PWA Edition'}
              </div>
              <h1 className="text-lg font-extrabold text-[#1E242B] dark:text-slate-100 truncate">
                Bu Store × g.dev/gtsinfx
              </h1>
              <a
                href="https://g.dev/gtsinfx"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-mono text-[#475569] dark:text-slate-300 hover:text-[#1877F2] mt-0.5"
              >
                <span>https://g.dev/gtsinfx</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
            {isThai
              ? 'แพ็กเกจ PWA เฉพาะมือถือแยกไอคอนและการติดตั้งออกจากเว็บหลัก ใช้โทนสีฟ้า-ขาว Facebook พร้อมโลโก้ Bu Store สำหรับทดสอบสแกนโล่และตรวจอุปกรณ์บนมือถือจริง'
              : 'Standalone Mobile PWA edition separate from the main hub, styled in Facebook Blue & White with the Bu Store emblem for direct mobile testing.'}
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex-1">
              <PWAInstallButton language={language} appTitle="Bu Mobile" />
            </div>
            <button
              type="button"
              onClick={handleCopyMobileUrl}
              className="min-h-[44px] px-4 py-2.5 bg-[#F4F6F9] dark:bg-[#1E242B] hover:bg-[#EBF5FA] text-[#1877F2] dark:text-[#38BDF8] border border-[#1877F2]/35 font-bold text-xs rounded-2xl transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              {copiedUrl ? <Check className="w-4 h-4 text-[#15803D]" /> : <Copy className="w-4 h-4" />}
              <span>{copiedUrl ? (isThai ? 'คัดลอกลิงก์แล้ว' : 'Copied') : isThai ? 'คัดลอกลิงก์เปิดบนมือถือ' : 'Copy /mobile URL'}</span>
            </button>
          </div>
        </section>

        {/* Mobile Brand Quick Selector */}
        <section className="bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#1E242B] dark:text-slate-100 flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-[#1877F2]" />
              <span>{isThai ? 'โปรไฟล์มือถือทดสอบ' : 'Test Device Profile'}</span>
            </span>
            <span className="font-mono text-[#1877F2] dark:text-[#38BDF8] font-semibold">
              Android {device.currentAndroidVer}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {BRAND_SUMMARIES.map((b) => {
              const active = selectedBrand === b.brand;
              return (
                <button
                  key={b.brand}
                  type="button"
                  onClick={() => onSelectBrand(b.brand)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#1877F2] text-white'
                      : 'bg-white dark:bg-[#121519] text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-[#2C3542]'
                  }`}
                >
                  {b.brand}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl">
              <div className="text-[#64748B] dark:text-slate-400">OS / UI</div>
              <div className="font-bold text-[#1E242B] dark:text-slate-100 mt-0.5 truncate">
                {device.currentUiVer}
              </div>
            </div>
            <div className="p-3 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl">
              <div className="text-[#64748B] dark:text-slate-400">
                {isThai ? 'แพทช์ความปลอดภัย' : 'Security Patch'}
              </div>
              <div className="font-bold font-mono text-[#1877F2] dark:text-[#38BDF8] mt-0.5">
                {device.securityPatchDate}
              </div>
            </div>
          </div>

          {availableUpdate && (
            <div className="p-3 bg-white dark:bg-[#121519] border border-[#1877F2]/30 rounded-2xl flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="font-bold text-[#1877F2] dark:text-[#38BDF8]">
                  Android {availableUpdate.targetAndroidVer} · {availableUpdate.sizeFormatted}
                </div>
                <div className="text-[#475569] dark:text-slate-300 truncate">
                  {availableUpdate.targetUiVer}
                </div>
              </div>
              <ShieldCheck className="w-5 h-5 text-[#1877F2] shrink-0" />
            </div>
          )}
        </section>

        {/* Embedded Mobile Shield + Gemini AI Scanner */}
        <BuStoreShieldScanner
          device={device}
          language={language}
          onNotify={onNotify}
          onOpenApkModal={onOpenApkModal}
        />

        {/* Bubblewrap / TWA Native APK Export Card for g.dev/gtsinfx */}
        <section className="bg-white dark:bg-[#161B22] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1877F2] dark:text-[#38BDF8]">
            <Terminal className="w-4 h-4" />
            <span>Bubblewrap Trusted Web Activity (TWA → .APK)</span>
          </div>
          <h2 className="text-base font-bold text-[#1E242B] dark:text-slate-100">
            {isThai
              ? 'แพ็กเป็นไฟล์ .APK แท้สำหรับ g.dev/gtsinfx'
              : 'Package as Signed Android .APK (TWA)'}
          </h2>
          <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
            {isThai
              ? 'หลังทดสอบ PWA บนมือถือแล้ว หากต้องการคอมไพล์เป็นไฟล์ .apk ที่ลงนาม Play App Signing จริง สามารถโหลดไฟล์ twa-manifest.json ที่ตั้งค่า startUrl เป็น /mobile และไอคอนครบชุดนี้ไปรัน Bubblewrap ได้ทันที'
              : 'After testing the Mobile PWA, export this pre-configured twa-manifest.json targeting /mobile and run Bubblewrap CLI to compile a signed Android .apk.'}
          </p>
          <div className="p-2.5 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-[11px] font-mono text-[#1E242B] dark:text-slate-300 overflow-x-auto whitespace-nowrap">
            npx @bubblewrap/cli init --manifest={typeof window !== 'undefined' ? `${window.location.origin}/mobile-manifest.json` : '/mobile-manifest.json'}
          </div>
          <button
            type="button"
            onClick={handleDownloadTwaManifest}
            className="w-full min-h-[42px] px-4 py-2 bg-[#1877F2] hover:bg-[#1565C0] text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>{isThai ? 'ดาวน์โหลด twa-manifest.json (g.dev/gtsinfx)' : 'Download twa-manifest.json'}</span>
          </button>
        </section>
      </main>
    </div>
  );
};
