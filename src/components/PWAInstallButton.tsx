import React, { useState } from 'react';
import {
  Download,
  Smartphone,
  Monitor,
  Terminal,
  X,
  Share2,
  MoreVertical,
} from 'lucide-react';
import { Language } from '../types';
import { usePWAInstall } from '../hooks/usePWA';
import {
  buildLinuxMintInstallScript,
  buildWindows11BatchScript,
  buildWindows11PowerShellScript,
  getAppBaseOrigin,
  triggerTextDownload,
} from '../utils/desktopInstallers';

interface PWAInstallButtonProps {
  language: Language;
  variant?: 'compact' | 'primary';
  appTitle?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  variant = 'primary',
  appTitle = 'Bu Store',
}) => {
  const isThai = language === 'th';
  const { isInstallable, isInstalled, isIOS, platform, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const isDesktopOs = platform === 'windows11' || platform === 'linux-mint' || platform === 'macos';
  const origin = getAppBaseOrigin();

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  const buttonLabel = isInstallable
    ? isThai
      ? platform === 'windows11'
        ? `ติดตั้ง ${appTitle} (Win 11)`
        : platform === 'linux-mint'
          ? `ติดตั้ง ${appTitle} (Linux Mint)`
          : `ติดตั้ง ${appTitle}`
      : `Install ${appTitle}`
    : isIOS
      ? isThai
        ? 'ติดตั้งบน iOS'
        : 'Install iOS'
      : platform === 'windows11'
        ? isThai
          ? 'ติดตั้งลง Win 11'
          : 'Install Win 11'
        : platform === 'linux-mint'
          ? isThai
            ? 'ติดตั้งลง Linux Mint'
            : 'Install Mint'
          : isThai
            ? 'ติดตั้งลงเครื่อง'
            : 'Install App';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'compact'
            ? 'min-h-[38px] sm:min-h-[40px] flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white bg-[#1877F2] hover:bg-[#1565C0] rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-xs'
            : 'w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#1877F2] hover:bg-[#1565C0] active:scale-[0.98] rounded-2xl transition-all whitespace-nowrap shrink-0 shadow-sm'
        }
      >
        {isDesktopOs ? <Monitor className="w-4 h-4 shrink-0" /> : <Download className="w-4 h-4 shrink-0" />}
        <span>{buttonLabel}</span>
      </button>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E242B]/65 dark:bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-[#1E242B] border-2 border-[#1877F2] rounded-3xl overflow-hidden shadow-2xl">
            <div className="px-5 py-4 bg-[#1877F2] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {platform === 'linux-mint' ? (
                  <Terminal className="w-5 h-5 shrink-0" />
                ) : isDesktopOs ? (
                  <Monitor className="w-5 h-5 shrink-0" />
                ) : (
                  <Smartphone className="w-5 h-5 shrink-0" />
                )}
                <h3 className="text-sm sm:text-base font-bold truncate">
                  {platform === 'linux-mint'
                    ? isThai
                      ? `ติดตั้ง ${appTitle} บน Linux Mint`
                      : `Install ${appTitle} on Linux Mint`
                    : platform === 'windows11'
                      ? isThai
                        ? `ติดตั้ง ${appTitle} บน Windows 11`
                        : `Install ${appTitle} on Windows 11`
                      : isIOS
                        ? isThai
                          ? `ติดตั้ง ${appTitle} บน iPhone / iPad`
                          : `Install ${appTitle} on iOS`
                        : isThai
                          ? `ติดตั้ง ${appTitle} ลงเครื่องของคุณ`
                          : `Install ${appTitle} on Your Device`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs sm:text-sm text-[#1E242B] dark:text-slate-200 max-h-[80vh] overflow-y-auto">
              {platform === 'linux-mint' ? (
                <div className="space-y-3">
                  <ol className="space-y-2 list-decimal list-inside leading-relaxed">
                    <li>
                      {isThai
                        ? 'ใน Chrome / Chromium / Edge บน Linux Mint กดไอคอน "Install" มุมขวาของแถบที่อยู่ (Address Bar)'
                        : 'In Chrome / Chromium / Edge on Linux Mint, click the Install icon in the address bar.'}
                    </li>
                    <li>
                      {isThai
                        ? 'หรือดาวน์โหลดสคริปต์ติดตั้งด้านล่างเพื่อเพิ่มไอคอนเข้าสู่ Linux Mint Menu และหน้าจอ Desktop โดยตรง'
                        : 'Or download the Linux Mint launcher installer below to add Bu Store to Cinnamon Menu & Desktop.'}
                    </li>
                  </ol>
                  <button
                    type="button"
                    onClick={() =>
                      triggerTextDownload(
                        'install-bustore-mint.sh',
                        buildLinuxMintInstallScript(origin),
                        'application/x-sh;charset=utf-8'
                      )
                    }
                    className="w-full min-h-[42px] px-4 py-2 bg-[#EBF5FA] dark:bg-[#152B39] hover:bg-[#DCEEF7] text-[#1877F2] dark:text-[#38BDF8] border border-[#1877F2]/40 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isThai ? 'ดาวน์โหลดตัวติดตั้ง Linux Mint (.sh)' : 'Download Linux Mint Installer (.sh)'}</span>
                  </button>
                </div>
              ) : platform === 'windows11' ? (
                <div className="space-y-3">
                  <ol className="space-y-2 list-decimal list-inside leading-relaxed">
                    <li>
                      {isThai
                        ? 'ใน Microsoft Edge หรือ Chrome บน Windows 11 กดปุ่มไอคอนติดตั้งแอปมุมขวาของแถบ URL (หรือ เมนู ⋯ → แอป → ติดตั้งไซต์นี้เป็นแอป)'
                        : 'In Microsoft Edge or Chrome on Windows 11, click the Install icon in the address bar (or Menu -> Apps -> Install this site as an app).'}
                    </li>
                    <li>
                      {isThai
                        ? 'หรือโหลดตัวติดตั้งอัตโนมัติสำหรับสร้างทางลัดใน Windows 11 Start Menu & Desktop ด้านล่าง'
                        : 'Or download our quick launcher for Windows 11 Desktop & Start Menu below.'}
                    </li>
                  </ol>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        triggerTextDownload(
                          'BuStore-Win11-Setup.bat',
                          buildWindows11BatchScript(origin)
                        )
                      }
                      className="min-h-[40px] px-3 py-2 bg-[#EBF5FA] dark:bg-[#152B39] hover:bg-[#DCEEF7] text-[#1877F2] dark:text-[#38BDF8] border border-[#1877F2]/40 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Windows 11 (.bat)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        triggerTextDownload(
                          'Install-BuStore-Win11.ps1',
                          buildWindows11PowerShellScript(origin)
                        )
                      }
                      className="min-h-[40px] px-3 py-2 bg-[#F4F6F9] dark:bg-[#121519] hover:bg-[#EBEEF3] text-[#1E242B] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-[#1877F2]" />
                      <span>PowerShell (.ps1)</span>
                    </button>
                  </div>
                </div>
              ) : isIOS ? (
                <ol className="space-y-2.5 list-decimal list-inside leading-relaxed">
                  <li>
                    {isThai ? 'แตะปุ่ม ' : 'Tap the '}
                    <span className="inline-flex items-center gap-1 font-bold text-[#1877F2]">
                      <Share2 className="w-3.5 h-3.5" />
                      {isThai ? 'แชร์ (Share)' : 'Share'}
                    </span>
                    {isThai ? ' ในแถบ Safari ด้านล่าง' : ' button in the Safari toolbar.'}
                  </li>
                  <li>
                    {isThai
                      ? 'เลื่อนลงแล้วเลือก "เพิ่มไปยังหน้าจอโฮม" (Add to Home Screen)'
                      : 'Scroll down and tap "Add to Home Screen".'}
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2.5 list-decimal list-inside leading-relaxed">
                  <li>
                    {isThai
                      ? 'เปิดลิงก์หน้าจอนี้ในแอป Chrome บนมือถือ Android โดยตรง (หากดูผ่านหน้าต่างพรีวิวเบราว์เซอร์จะซ่อนตัวติดตั้งอัตโนมัติ)'
                      : 'Open this URL directly in Chrome on Android (embedded preview frames defer the native prompt).'}
                  </li>
                  <li>
                    {isThai ? 'แตะเมนู ' : 'Tap '}
                    <span className="inline-flex items-center gap-0.5 font-bold text-[#1877F2]">
                      <MoreVertical className="w-3.5 h-3.5" />
                      {isThai ? '3 จุดมุมขวาบน' : '3-dots menu'}
                    </span>
                    {isThai
                      ? ' แล้วเลือก "เพิ่มลงในหน้าจอหลัก" (Add to Home screen) → "ติดตั้งแอป" (Install app)'
                      : ' and select "Add to Home screen" -> "Install app".'}
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full min-h-[42px] py-2 bg-[#1877F2] hover:bg-[#1565C0] text-white font-bold text-xs sm:text-sm rounded-xl transition-colors"
              >
                {isThai ? 'เข้าใจแล้ว' : 'Got it'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
