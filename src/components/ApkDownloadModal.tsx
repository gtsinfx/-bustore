import React, { useState } from 'react';
import {
  X,
  Download,
  Check,
  Copy,
  ShieldCheck,
  Smartphone,
  Monitor,
  Terminal,
  AlertTriangle,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { Language } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import {
  buildLinuxDesktopEntry,
  buildLinuxMintInstallScript,
  buildWindows11BatchScript,
  buildWindows11PowerShellScript,
  detectDesktopPlatform,
  getAppBaseOrigin,
  triggerTextDownload,
} from '../utils/desktopInstallers';

interface ApkDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  onOpenMobileEdition?: () => void;
}

type InstallPlatformTab = 'linux-mint' | 'windows11' | 'android';

export const ApkDownloadModal: React.FC<ApkDownloadModalProps> = ({
  isOpen,
  onClose,
  language,
  onOpenMobileEdition,
}) => {
  const isThai = language === 'th';
  const detected = detectDesktopPlatform();
  const [platformTab, setPlatformTab] = useState<InstallPlatformTab>(() =>
    detected === 'linux-mint' ? 'linux-mint' : detected === 'windows11' ? 'windows11' : 'android'
  );
  const [copiedSha, setCopiedSha] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  const apkDetails = {
    fileName: 'BuStore_Compliant_AndroidManifest.xml',
    packageName: 'dev.g.gtsinfx.bustore.mobile',
    versionName: '2.6.2-mobile (Build 28)',
    fileSize: 'Multi-OS PWA · g.dev/gtsinfx',
    targetSdk: 'Android 16 (API 36)',
    sha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
  };

  if (!isOpen) return null;

  const origin = getAppBaseOrigin();
  const mintTerminalCmd = `curl -fsSL ${origin}/api/installers/linux-mint.sh | bash`;

  const handleDownloadManifestTemplate = () => {
    setIsDownloading(true);
    setDownloadMsg(null);

    setTimeout(() => {
      const fileDataStr = `<?xml version="1.0" encoding="utf-8"?>\n<manifest xmlns:android="http://schemas.android.com/apk/res/android"\n    package="${apkDetails.packageName}"\n    android:versionCode="28"\n    android:versionName="2.6.2-mobile">\n    <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="36" />\n    <uses-permission android:name="android.permission.INTERNET" />\n    <application\n        android:label="Bu Mobile"\n        android:allowBackup="false"\n        android:usesCleartextTraffic="false">\n        <activity android:name=".MainActivity" android:exported="true" />\n    </application>\n</manifest>\n`;
      triggerTextDownload(apkDetails.fileName, fileDataStr, 'application/xml;charset=utf-8');
      setIsDownloading(false);
      setDownloadMsg(
        isThai ? 'ดาวน์โหลดเทมเพลต AndroidManifest.xml เรียบร้อยแล้ว' : 'AndroidManifest.xml downloaded.'
      );
    }, 250);
  };

  const handleDownloadTwaConfig = () => {
    const host = origin.replace(/^https?:\/\//, '');
    const twa = {
      packageId: apkDetails.packageName,
      host,
      name: 'Bu Store Mobile · g.dev/gtsinfx',
      launcherName: 'Bu Mobile',
      display: 'standalone',
      themeColor: '#1877F2',
      navigationColor: '#FFFFFF',
      backgroundColor: '#FFFFFF',
      startUrl: '/mobile',
      iconUrl: `${origin}/pwa-512x512.png`,
      maskableIconUrl: `${origin}/pwa-maskable-512x512.png`,
      developerProfile: 'https://g.dev/gtsinfx',
      appVersionName: '2.6.2-mobile',
      appVersionCode: 28,
    };
    triggerTextDownload(
      'twa-manifest.mobile.gtsinfx.json',
      JSON.stringify(twa, null, 2),
      'application/json;charset=utf-8'
    );
    setDownloadMsg(
      isThai ? 'ดาวน์โหลดไฟล์ twa-manifest.mobile.gtsinfx.json เรียบร้อยแล้ว' : 'twa-manifest.json downloaded.'
    );
  };

  const handleCopySha = () => {
    navigator.clipboard.writeText(apkDetails.sha256);
    setCopiedSha(true);
    setTimeout(() => setCopiedSha(false), 2000);
  };

  const handleCopyMintCommand = () => {
    navigator.clipboard.writeText(mintTerminalCmd);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1E242B]/60 dark:bg-black/75 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#1E242B] border-2 border-[#1877F2] rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-700/80 bg-[#1877F2] text-white gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white p-0.5 flex items-center justify-center shrink-0">
              <img
                src="/assets/aistudio/received_28584626341216518_9c48fc9f.jpeg"
                alt="Bu Store Logo"
                className="w-full h-full object-contain rounded-lg"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold truncate">
                {isThai ? 'ติดตั้ง Bu Store (Linux Mint · Win 11 · มือถือ)' : 'Install Bu Store (Linux Mint · Win 11 · Mobile)'}
              </h3>
              <p className="text-[11px] sm:text-xs text-white/85 font-mono truncate">
                {apkDetails.packageName} · v2.6.2
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-white/85 hover:text-white rounded-xl hover:bg-white/15 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Platform Switcher Tabs */}
        <div className="px-4 sm:px-6 pt-3 pb-2 bg-[#F4F6F9] dark:bg-[#181C22] border-b border-[#E2E8F0] dark:border-slate-700/80 flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setPlatformTab('linux-mint')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              platformTab === 'linux-mint'
                ? 'bg-[#1877F2] text-white'
                : 'bg-white dark:bg-[#1E242B] text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Linux Mint</span>
          </button>

          <button
            type="button"
            onClick={() => setPlatformTab('windows11')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              platformTab === 'windows11'
                ? 'bg-[#1877F2] text-white'
                : 'bg-white dark:bg-[#1E242B] text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Windows 11</span>
          </button>

          <button
            type="button"
            onClick={() => setPlatformTab('android')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              platformTab === 'android'
                ? 'bg-[#1877F2] text-white'
                : 'bg-white dark:bg-[#1E242B] text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>{isThai ? 'Android / มือถือ' : 'Android / Mobile'}</span>
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {platformTab === 'linux-mint' && (
            <div className="space-y-4">
              <div className="p-4 bg-[#EBF5FA] dark:bg-[#152B39] border-2 border-[#1877F2] rounded-2xl space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1877F2] dark:text-[#38BDF8]">
                  <Terminal className="w-4 h-4 shrink-0" />
                  <span>Linux Mint (Cinnamon / MATE / XFCE · Chrome / Chromium / Edge)</span>
                </div>
                <h4 className="text-sm sm:text-base font-extrabold text-[#1E242B] dark:text-slate-100">
                  {isThai ? 'ติดตั้งลงเมนู Linux Mint และหน้า Desktop ทันที' : 'Install to Linux Mint Menu & Desktop'}
                </h4>
                <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                  {isThai
                    ? 'สคริปต์จะติดตั้งไอคอน Bu Store และสร้างทางลัด bustore.desktop เปิดใช้งานแบบหน้าต่างแอปแยก (App Mode) บน Linux Mint โดยอัตโนมัติ หรือกดติดตั้ง Desktop PWA จากเบราว์เซอร์ได้ทันที'
                    : 'Adds the Bu Store icon and bustore.desktop launcher into ~/.local/share/applications and Desktop in standalone Chrome/Chromium/Edge app mode.'}
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  <PWAInstallButton language={language} appTitle="Bu Store" />
                  <button
                    type="button"
                    onClick={() => {
                      triggerTextDownload(
                        'install-bustore-mint.sh',
                        buildLinuxMintInstallScript(origin),
                        'application/x-sh;charset=utf-8'
                      );
                      setDownloadMsg(
                        isThai
                          ? 'โหลด install-bustore-mint.sh แล้ว (รัน: bash ~/Downloads/install-bustore-mint.sh)'
                          : 'Downloaded install-bustore-mint.sh'
                      );
                    }}
                    className="min-h-[42px] px-4 py-2 bg-white dark:bg-[#121519] hover:bg-[#F4F6F9] text-[#1877F2] dark:text-[#38BDF8] border-2 border-[#1877F2] font-bold text-xs rounded-2xl transition-colors flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" />
                    <span>install-bustore-mint.sh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerTextDownload(
                        'bustore.desktop',
                        buildLinuxDesktopEntry(origin),
                        'application/x-desktop;charset=utf-8'
                      );
                      setDownloadMsg(
                        isThai ? 'ดาวน์โหลด bustore.desktop เรียบร้อยแล้ว' : 'Downloaded bustore.desktop'
                      );
                    }}
                    className="min-h-[42px] px-3.5 py-2 bg-white dark:bg-[#121519] hover:bg-[#EBEEF3] text-[#1E242B] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 font-semibold text-xs rounded-2xl transition-colors flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-[#1877F2]" />
                    <span>bustore.desktop</span>
                  </button>
                </div>
              </div>

              <div className="p-4 bg-[#F4F6F9] dark:bg-[#181C22] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1E242B] dark:text-slate-100">
                    {isThai ? 'คำสั่งติดตั้งบรรทัดเดียวใน Terminal Linux Mint:' : 'One-line Linux Mint Terminal Installer:'}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyMintCommand}
                    className="px-2.5 py-1 bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[11px] font-semibold text-[#1877F2] dark:text-[#38BDF8] flex items-center gap-1"
                  >
                    {copiedCmd ? <Check className="w-3 h-3 text-[#15803D]" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCmd ? (isThai ? 'คัดลอกแล้ว' : 'Copied') : isThai ? 'คัดลอก' : 'Copy'}</span>
                  </button>
                </div>
                <div className="p-2.5 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-slate-700 rounded-xl font-mono text-[11px] text-[#1E242B] dark:text-slate-200 overflow-x-auto whitespace-nowrap">
                  {mintTerminalCmd}
                </div>
              </div>
            </div>
          )}

          {platformTab === 'windows11' && (
            <div className="space-y-4">
              <div className="p-4 bg-[#EBF5FA] dark:bg-[#152B39] border-2 border-[#1877F2] rounded-2xl space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1877F2] dark:text-[#38BDF8]">
                  <Monitor className="w-4 h-4 shrink-0" />
                  <span>Windows 11 (Microsoft Edge · Google Chrome · Desktop App)</span>
                </div>
                <h4 className="text-sm sm:text-base font-extrabold text-[#1E242B] dark:text-slate-100">
                  {isThai ? 'ติดตั้งลง Windows 11 Start Menu และ Desktop' : 'Install on Windows 11 Start Menu & Desktop'}
                </h4>
                <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                  {isThai
                    ? 'เลือกติดตั้งได้ทั้งแบบกดไอคอน PWA บน Edge/Chrome หรือดาวน์โหลดสคริปต์ .bat / .ps1 เพื่อสร้างทางลัดเปิด Bu Store เป็นหน้าต่างแอป Windows 11 โดยไม่ต้องใช้สิทธิ์ Admin'
                    : 'Install directly as an Edge/Chrome Windows 11 app, or run the .bat / .ps1 launcher to pin Bu Store to your Desktop and Start Menu without admin rights.'}
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  <PWAInstallButton language={language} appTitle="Bu Store" />
                  <button
                    type="button"
                    onClick={() => {
                      triggerTextDownload('BuStore-Win11-Setup.bat', buildWindows11BatchScript(origin));
                      setDownloadMsg(
                        isThai
                          ? 'ดาวน์โหลด BuStore-Win11-Setup.bat แล้ว (ดับเบิลคลิกเพื่อติดตั้งลง Desktop & Start Menu)'
                          : 'Downloaded BuStore-Win11-Setup.bat'
                      );
                    }}
                    className="min-h-[42px] px-4 py-2 bg-white dark:bg-[#121519] hover:bg-[#F4F6F9] text-[#1877F2] dark:text-[#38BDF8] border-2 border-[#1877F2] font-bold text-xs rounded-2xl transition-colors flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" />
                    <span>BuStore-Win11-Setup.bat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerTextDownload('Install-BuStore-Win11.ps1', buildWindows11PowerShellScript(origin));
                      setDownloadMsg(
                        isThai ? 'ดาวน์โหลด Install-BuStore-Win11.ps1 เรียบร้อยแล้ว' : 'Downloaded Install-BuStore-Win11.ps1'
                      );
                    }}
                    className="min-h-[42px] px-3.5 py-2 bg-white dark:bg-[#121519] hover:bg-[#EBEEF3] text-[#1E242B] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 font-semibold text-xs rounded-2xl transition-colors flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-[#1877F2]" />
                    <span>PowerShell (.ps1)</span>
                  </button>
                </div>
              </div>

              <div className="p-4 bg-[#F4F6F9] dark:bg-[#181C22] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl text-xs text-[#475569] dark:text-slate-300 space-y-1.5">
                <div className="font-bold text-[#1E242B] dark:text-slate-100">
                  {isThai ? 'วิธีติดตั้งผ่าน Microsoft Edge บน Windows 11:' : 'Native Windows 11 Edge Install:'}
                </div>
                <p>
                  {isThai
                    ? 'เปิดหน้าเว็บนี้ใน Microsoft Edge → กดเมนู ⋯ มุมขวาบน → แอป (Apps) → ติดตั้งไซต์นี้เป็นแอป (Install this site as an app) เพื่อปักหมุดลง Taskbar ได้ทันที'
                    : 'Open this app in Microsoft Edge -> ⋯ menu -> Apps -> Install this site as an app to pin it cleanly to your Windows 11 Taskbar.'}
                </p>
              </div>
            </div>
          )}

          {platformTab === 'android' && (
            <>
              {/* Dedicated Separate Mobile Edition Card */}
              <div className="p-4 bg-[#EBF5FA] dark:bg-[#152B39] border-2 border-[#1877F2] rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1877F2] dark:text-[#38BDF8]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isThai ? 'แยกเฉพาะมือถือ · โทนฟ้าขาว Facebook' : 'Separate Mobile PWA · Facebook Blue/White'}</span>
                  </div>
                  <a
                    href="https://g.dev/gtsinfx"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#1877F2] dark:text-[#38BDF8] hover:underline"
                  >
                    <span>g.dev/gtsinfx</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div>
                  <h4 className="text-sm sm:text-base font-extrabold text-[#1E242B] dark:text-slate-100">
                    {isThai ? 'ติดตั้ง Bu Mobile PWA แยกต่างหากจากเว็บหลัก' : 'Install Bu Mobile PWA (Standalone Edition)'}
                  </h4>
                  <p className="text-xs text-[#475569] dark:text-slate-300 mt-1">
                    {isThai
                      ? 'แยก Manifest (/mobile) และไอคอนหน้าจอหลักเป็นของเวอร์ชันมือถือโดยเฉพาะ พร้อมทดสอบสแกนโล่ Gemini AI บนโทรศัพท์ทันที'
                      : 'Uses an independent /mobile manifest and home-screen icon so you can install and test Mobile Shield Scanning separately.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {onOpenMobileEdition && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenMobileEdition();
                      }}
                      className="min-h-[44px] px-4 py-2.5 bg-white dark:bg-[#121519] hover:bg-[#F4F6F9] text-[#1877F2] dark:text-[#38BDF8] border-2 border-[#1877F2] font-bold text-xs sm:text-sm rounded-2xl transition-colors flex items-center gap-2"
                    >
                      <Smartphone className="w-4 h-4 shrink-0" />
                      <span>{isThai ? 'เปิดโหมดมือถือ (/mobile)' : 'Open /mobile Mode'}</span>
                    </button>
                  )}
                  <PWAInstallButton language={language} appTitle="Bu Mobile" />
                </div>
              </div>

              <div className="p-4 bg-[#F4F6F9] dark:bg-[#181C22] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-slate-300">
                    <ShieldCheck className="w-4 h-4 text-[#1877F2]" />
                    <span>Bubblewrap TWA · Target SDK 36</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#1E242B] dark:text-slate-100 mt-0.5">
                    {isThai ? 'ไฟล์ตั้งค่า TWA (.apk) & AndroidManifest.xml' : 'TWA APK Config & AndroidManifest.xml'}
                  </h4>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleDownloadTwaConfig}
                    className="min-h-[40px] px-3.5 py-2 bg-[#1877F2] hover:bg-[#1565C0] text-white font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>twa-manifest.json</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadManifestTemplate}
                    disabled={isDownloading}
                    className="min-h-[40px] px-3.5 py-2 bg-white dark:bg-[#1E242B] hover:bg-[#EBEEF3] dark:hover:bg-[#242B34] text-[#1E242B] dark:text-slate-100 font-semibold text-xs rounded-xl border border-[#E2E8F0] dark:border-slate-700 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-[#1877F2]" />
                    <span>{isDownloading ? (isThai ? 'กำลังเตรียม...' : 'Preparing...') : '.XML'}</span>
                  </button>
                </div>
              </div>

              <div className="p-4 bg-[#FFFBEB] dark:bg-amber-950/35 border border-[#FDE68A] dark:border-amber-800/60 rounded-2xl flex items-start gap-2.5 text-xs text-[#78350F] dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-amber-400 shrink-0 mt-0.5" />
                <span>
                  {isThai
                    ? 'หมายเหตุ: มือถือสามารถติดตั้งผ่าน WebAPK ด้านบนได้ทันที ส่วนการคอมไพล์เป็นไฟล์ .apk เนทีฟที่ลงนามดิจิทัลจริงต้องสร้างผ่าน Bubblewrap / Android Studio'
                    : 'Note: Android devices can install immediately via WebAPK above. Compiling a signed native .apk requires Bubblewrap / Android Studio.'}
                </span>
              </div>
            </>
          )}

          {downloadMsg && (
            <div className="p-3 bg-[#F0FDF4] dark:bg-emerald-950/40 border border-[#BBF7D0] dark:border-emerald-800/60 rounded-xl flex items-center gap-2 text-xs font-medium text-[#166534] dark:text-emerald-300">
              <Check className="w-4 h-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
              <span>{downloadMsg}</span>
            </div>
          )}

          <div className="p-4 bg-[#F4F6F9] dark:bg-[#181C22] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl text-xs space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#475569] dark:text-slate-300">
              <div>
                <span className="font-semibold text-[#1E242B] dark:text-slate-100">Version:</span> {apkDetails.versionName}
              </div>
              <div>
                <span className="font-semibold text-[#1E242B] dark:text-slate-100">Target SDK:</span> {apkDetails.targetSdk}
              </div>
            </div>
            <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-700/80 flex items-center justify-between gap-2">
              <div className="truncate font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                SHA-256: {apkDetails.sha256}
              </div>
              <button
                type="button"
                onClick={handleCopySha}
                className="p-1.5 text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white bg-white dark:bg-[#1E242B] rounded-lg border border-[#E2E8F0] dark:border-slate-700 shrink-0"
                title="Copy SHA-256"
              >
                {copiedSha ? <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
