import React from 'react';
import {
  Download,
  Globe,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
  Smartphone,
  SlidersHorizontal,
} from 'lucide-react';
import { Language } from '../types';
import { useFirebase } from '../context/FirebaseContext';
import { DEV_GOOGLE_26_PROFILE_PNG } from '../utils/developerProfileAsset';
import { PWAInstallButton } from './PWAInstallButton';

export type WorkspaceTab = 'overview' | 'updates' | 'security' | 'community';
export type ThemeMode = 'light' | 'dark';

interface NavbarProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  onQuickCheck: () => void;
  onOpenRegistration: () => void;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
  onOpenMobileEdition?: () => void;
  onOpenInstallModal?: () => void;
  isChecking: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  language,
  onLanguageChange,
  theme,
  onToggleTheme,
  activeTab,
  onTabChange,
  onQuickCheck,
  onOpenRegistration,
  onOpenSettings,
  onOpenProfile,
  onOpenMobileEdition,
  onOpenInstallModal,
  isChecking,
}) => {
  const isThai = language === 'th';
  const { user, communityProfile, isSigningIn, signOutUser } = useFirebase();

  const navItems: { id: WorkspaceTab; labelTh: string; labelEn: string }[] = [
    { id: 'overview', labelTh: 'หน้าหลัก & ยี่ห้อ', labelEn: 'Overview & Brands' },
    { id: 'security', labelTh: 'USB Root & นโยบาย', labelEn: 'USB Root & Policy' },
    { id: 'updates', labelTh: 'อัปเดต & แบตเตอรี่', labelEn: 'Updates & Battery' },
    { id: 'community', labelTh: 'ชุมชนทีม g.dev/', labelEn: 'Team g.dev/' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#121519]/95 backdrop-blur-md border-b-2 border-[#1877F2] text-[#1E242B] dark:text-slate-100 transition-colors">
      <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-2.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-1.5 sm:gap-3 min-w-0">
        {/* Zone 1: Brand Emblem + English Wordmark */}
        <button
          type="button"
          onClick={() => onTabChange('overview')}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 min-w-0 group"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white border-2 border-[#136F9D] p-0.5 flex items-center justify-center shrink-0 shadow-xs">
            <img
              src="/assets/aistudio/received_28584626341216518_9c48fc9f.jpeg"
              alt="Bu Store Emblem"
              className="w-full h-full object-contain rounded-lg"
              referrerPolicy="no-referrer"
            />
          </div>
          <span className="text-sm sm:text-lg font-extrabold tracking-tight text-[#1E242B] dark:text-slate-100 group-hover:text-[#136F9D] dark:group-hover:text-[#38BDF8] transition-colors">
            Bu Store
          </span>
        </button>

        {/* Zone 2: Single-line Primary Navigation (Desktop & Large Tablets) */}
        <nav className="hidden lg:flex items-center gap-1 min-w-0" aria-label="Primary Workspace">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`px-3 py-2 text-xs xl:text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#EBF5FA] dark:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8] font-semibold'
                    : 'text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white hover:bg-[#F4F6F9] dark:hover:bg-[#1A1F26]'
                }`}
              >
                {isThai ? item.labelTh : item.labelEn}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Responsive Controls (fits cleanly from 320px phones to 2560px monitors) */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {onOpenMobileEdition && (
            <button
              type="button"
              onClick={onOpenMobileEdition}
              title={isThai ? 'เปิดโหมด Mobile PWA แยกเฉพาะมือถือ (g.dev/gtsinfx)' : 'Open Separate Mobile PWA (/mobile)'}
              className="hidden sm:flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#1877F2] dark:text-[#38BDF8] bg-[#EBF5FA] dark:bg-[#152B39] hover:bg-[#DCEEF7] border border-[#1877F2]/40 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{isThai ? 'โหมดมือถือ' : 'Mobile PWA'}</span>
            </button>
          )}

          {onOpenInstallModal && (
            <button
              type="button"
              onClick={onOpenInstallModal}
              title={isThai ? 'ติดตั้งลง Windows 11 / Linux Mint / มือถือ' : 'Install on Win 11 / Linux Mint / Android'}
              className="hidden md:flex min-h-[40px] items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1877F2] dark:text-[#38BDF8] bg-white dark:bg-[#1A1F26] hover:bg-[#EBF5FA] border border-[#1877F2]/45 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden 2xl:inline">{isThai ? 'ติดตั้งลงเครื่อง' : 'Install OS'}</span>
            </button>
          )}

          <div className="hidden xl:block">
            <PWAInstallButton language={language} variant="compact" appTitle="Bu Store" />
          </div>

          {/* Light / Dark Mode Switch */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={
              theme === 'dark'
                ? isThai
                  ? 'สลับเป็นโหมดสว่าง'
                  : 'Switch to Light Mode'
                : isThai
                  ? 'สลับเป็นโหมดมืด'
                  : 'Switch to Dark Mode'
            }
            className="min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-xl bg-[#F4F6F9] dark:bg-[#1A1F26] hover:bg-[#EBEEF3] dark:hover:bg-[#232A34] border border-[#E2E8F0] dark:border-[#2C3542] text-[#475569] dark:text-amber-300 transition-colors shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4 text-[#136F9D]" />
            )}
          </button>

          {/* Settings Modal Button (Desktop/Tablet header; moved to sub-strip on ultra-narrow mobile) */}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={isThai ? 'การตั้งค่าและคู่มือเครื่อง' : 'Settings & Device Guide'}
            title={isThai ? 'การตั้งค่า & แคชออฟไลน์' : 'Settings & Offline Cache'}
            className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-[#F4F6F9] dark:bg-[#1A1F26] hover:bg-[#EBEEF3] dark:hover:bg-[#232A34] border border-[#E2E8F0] dark:border-[#2C3542] text-[#136F9D] dark:text-[#38BDF8] transition-colors shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          {/* Language Toggle */}
          <button
            type="button"
            onClick={() => onLanguageChange(isThai ? 'en' : 'th')}
            className="min-h-[36px] sm:min-h-[40px] flex items-center gap-1 px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-[#475569] dark:text-slate-200 hover:text-[#1E242B] bg-[#F4F6F9] dark:bg-[#1A1F26] hover:bg-[#EBEEF3] dark:hover:bg-[#232A34] rounded-xl border border-[#E2E8F0] dark:border-[#2C3542] transition-colors whitespace-nowrap shrink-0"
            title="Switch Language"
          >
            <Globe className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
            <span>{isThai ? 'EN' : 'ไทย'}</span>
          </button>

          {/* Member Profile Avatar (Developer Google 2.6) + Registration / Sign-In Button */}
          {user ? (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label={isThai ? 'เปิดดูและโหลดรูปโปรไฟล์ Developer Google 2.6' : 'View & Download Developer Google 2.6 Profile'}
                title={isThai ? 'เปิดดูรูปโปรไฟล์ Developer Google 2.6 (โหลดลงเครื่อง)' : 'View & download Developer Google 2.6 profile'}
                className="min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] p-1 rounded-xl bg-[#F4F6F9] dark:bg-[#1A1F26] hover:bg-[#EBF5FA] dark:hover:bg-[#152B39] border border-[#3DDC84]/60 flex items-center justify-center transition-colors shrink-0"
              >
                <img
                  src={DEV_GOOGLE_26_PROFILE_PNG}
                  alt="Developer Google 2.6 Profile"
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg object-cover"
                />
              </button>
              <button
                type="button"
                onClick={onOpenRegistration}
                className="min-h-[36px] sm:min-h-[40px] flex items-center gap-1 px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] bg-[#EBF5FA] dark:bg-[#152B39] hover:bg-[#DCEEF7] border border-[#136F9D]/30 rounded-xl transition-colors whitespace-nowrap shrink-0"
                title={
                  communityProfile
                    ? `@${communityProfile.handle}`
                    : isThai
                      ? 'สมัครสมาชิกชุมชน g.dev/'
                      : 'Complete Member Registration'
                }
              >
                <span className="max-w-[74px] sm:max-w-[120px] truncate">
                  {communityProfile
                    ? `@${communityProfile.handle}`
                    : isThai
                      ? 'สมัครสมาชิก'
                      : 'Register'}
                </span>
              </button>
              <button
                type="button"
                onClick={signOutUser}
                aria-label="Sign Out"
                title={isThai ? 'ออกจากระบบ' : 'Sign Out'}
                className="min-h-[40px] min-w-[38px] hidden sm:flex items-center justify-center rounded-xl bg-[#F4F6F9] dark:bg-[#1A1F26] hover:bg-[#EBEEF3] dark:hover:bg-[#232A34] border border-[#E2E8F0] dark:border-[#2C3542] text-[#64748B] dark:text-slate-300 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label={isThai ? 'เปิดดูและโหลดรูปโปรไฟล์ Developer Google 2.6' : 'View & Download Developer Google 2.6 Profile'}
                title={isThai ? 'รูปโปรไฟล์ Developer Google 2.6 (แตะเพื่อดูและโหลดลงเครื่อง)' : 'Developer Google 2.6 Profile (Tap to view & save)'}
                className="min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] p-1 rounded-xl bg-[#F4F6F9] dark:bg-[#1A1F26] hover:bg-[#EBF5FA] dark:hover:bg-[#152B39] border border-[#3DDC84]/60 flex items-center justify-center transition-colors shrink-0"
              >
                <img
                  src={DEV_GOOGLE_26_PROFILE_PNG}
                  alt="Developer Google 2.6 Profile"
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg object-cover"
                />
              </button>
              <button
                type="button"
                onClick={onOpenRegistration}
                disabled={isSigningIn}
                className="min-h-[36px] sm:min-h-[40px] flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1 text-[11px] sm:text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] bg-[#EBF5FA] dark:bg-[#152B39] hover:bg-[#DCEEF7] border border-[#136F9D]/35 rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>
                  {isSigningIn
                    ? isThai
                      ? 'กำลังเข้า...'
                      : 'Connecting...'
                    : isThai
                      ? 'สมัครสมาชิก'
                      : 'Register'}
                </span>
              </button>
            </div>
          )}

          {/* Primary Check CTA (Desktop) */}
          <button
            type="button"
            onClick={onQuickCheck}
            disabled={isChecking}
            className="min-h-[40px] hidden md:flex px-3.5 xl:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#136F9D] hover:bg-[#0E567A] active:scale-[0.98] rounded-xl transition-all disabled:opacity-60 whitespace-nowrap shrink-0 items-center gap-1.5 shadow-sm"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {isChecking ? (isThai ? 'กำลังเช็ค...' : 'Checking...') : isThai ? 'เช็คสถานะ' : 'Run Check'}
            </span>
          </button>
        </div>
      </div>

      {/* Compact Mobile & Tablet Tab Strip + Quick Device Utilities */}
      <div className="lg:hidden border-t border-[#E2E8F0] dark:border-[#2C3542] bg-[#F4F6F9] dark:bg-[#1A1F26] px-2.5 sm:px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#136F9D] text-white'
                  : 'bg-white dark:bg-[#121519] text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-[#2C3542]'
              }`}
            >
              {isThai ? item.labelTh : item.labelEn}
            </button>
          );
        })}

        {onOpenMobileEdition && (
          <button
            type="button"
            onClick={onOpenMobileEdition}
            className="sm:hidden px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 bg-[#EBF5FA] dark:bg-[#152B39] text-[#1877F2] dark:text-[#38BDF8] border border-[#1877F2]/35 flex items-center gap-1"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>{isThai ? 'โหมดมือถือ' : 'Mobile PWA'}</span>
          </button>
        )}

        {onOpenInstallModal && (
          <button
            type="button"
            onClick={onOpenInstallModal}
            className="md:hidden px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 bg-white dark:bg-[#121519] text-[#1877F2] dark:text-[#38BDF8] border border-[#1877F2]/35 flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isThai ? 'ติดตั้งลงเครื่อง' : 'Install OS'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSettings}
          className="sm:hidden px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 bg-white dark:bg-[#121519] text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-[#2C3542] flex items-center gap-1"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#136F9D]" />
          <span>{isThai ? 'ตั้งค่า' : 'Settings'}</span>
        </button>
      </div>
    </header>
  );
};
