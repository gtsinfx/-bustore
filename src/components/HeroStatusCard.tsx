import React from 'react';
import {
  ShieldCheck,
  Smartphone,
  RefreshCw,
  CheckCircle2,
  ArrowUpRight,
  HelpCircle,
  Download,
  Wifi,
  Battery,
  BatteryCharging,
  HardDrive,
  EyeOff,
  Users,
  Cloud,
  FileCode2,
  ChevronDown,
  UserPlus,
  Shield,
  Usb,
} from 'lucide-react';
import {
  BrandId,
  BrandSummaryProfile,
  DeviceProfile,
  Language,
  UpdatePackage,
} from '../types';
import { BRAND_SUMMARIES } from '../data/brandProfiles';
import { useFirebase } from '../context/FirebaseContext';
import { DEV_GOOGLE_26_PROFILE_PNG } from '../utils/developerProfileAsset';

interface HeroStatusCardProps {
  selectedBrand: BrandId;
  onSelectBrand: (brand: BrandId) => void;
  device: DeviceProfile;
  availableUpdate: UpdatePackage | null;
  isChecking: boolean;
  onCheckUpdates: () => void;
  onStartOtaSimulation: () => void;
  onOpenSettingsGuide: () => void;
  onOpenApkModal: () => void;
  onGoToPolicyAudit: () => void;
  onGoToCommunity: () => void;
  onOpenProfile: () => void;
  onTriggerShieldScan?: () => void;
  onOpenUsbSync?: () => void;
  autoUpdateEnabled: boolean;
  language: Language;
}

export const HeroStatusCard: React.FC<HeroStatusCardProps> = ({
  selectedBrand,
  onSelectBrand,
  device,
  availableUpdate,
  isChecking,
  onCheckUpdates,
  onStartOtaSimulation,
  onOpenSettingsGuide,
  onOpenApkModal,
  onGoToPolicyAudit,
  onGoToCommunity,
  onOpenProfile,
  onTriggerShieldScan,
  onOpenUsbSync,
  autoUpdateEnabled,
  language,
}) => {
  const isThai = language === 'th';
  const { user, signInWithGoogle, isSigningIn, communityProfile, auditReports } = useFirebase();

  const activeBrandProfile: BrandSummaryProfile =
    BRAND_SUMMARIES.find((b) => b.brand === selectedBrand) || BRAND_SUMMARIES[0];

  const usedPercentage = Math.round(
    ((device.storageTotalGb - device.storageFreeGb) / device.storageTotalGb) * 100
  );

  const scrollToBrands = () => {
    const el = document.getElementById('brand-overview-grid');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section id="status" className="bg-white dark:bg-[#121519] transition-colors">
      {/* FULL-SCREEN ARRIVAL VIEWPORT (Responsive across Mobile, Tablet, Linux Mint & Windows 11 Monitors) */}
      <div className="min-h-[calc(100svh-4.5rem)] flex flex-col justify-between px-3 sm:px-6 lg:px-8 py-3 sm:py-6 max-w-7xl 2xl:max-w-[1440px] mx-auto">
        <div className="flex-1 bg-white dark:bg-[#161B22] border-2 border-[#1877F2] rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm flex flex-col justify-between min-w-0">
          {/* Top Facebook Blue Edge */}
          <div className="h-1.5 w-full bg-[#1877F2]" />

          <div className="flex-1 flex flex-col justify-between p-4 sm:p-8 lg:p-12 gap-6 sm:gap-8">
            {/* Centered Prominent CTA & Bu Store Logo Arrival */}
            <div className="flex-1 flex flex-col items-center justify-center text-center max-w-3xl mx-auto py-2 min-w-0 w-full">
              <div className="mb-5 sm:mb-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 w-full">
                <button
                  type="button"
                  onClick={scrollToBrands}
                  className="min-h-[44px] px-5 sm:px-7 py-2.5 bg-[#136F9D] hover:bg-[#0E567A] active:scale-[0.98] text-white font-bold text-xs sm:text-base rounded-full shadow-sm transition-all flex items-center justify-center gap-2 text-center sm:whitespace-nowrap"
                >
                  <span>{isThai ? 'ดูแคตตาล็อก & ตรวจนโยบาย' : 'Browse Catalog & Policy Guard'}</span>
                </button>

                {onTriggerShieldScan && (
                  <button
                    type="button"
                    onClick={onTriggerShieldScan}
                    className="min-h-[44px] px-4 sm:px-5 py-2.5 bg-[#EBF5FA] hover:bg-[#DCEEF7] dark:bg-[#152B39] dark:hover:bg-[#1C384B] text-[#1877F2] dark:text-[#38BDF8] border-2 border-[#1877F2] font-bold text-xs sm:text-base rounded-full shadow-sm transition-all flex items-center justify-center gap-2 text-center sm:whitespace-nowrap"
                  >
                    <Shield className="w-4 h-4 fill-current/15 shrink-0" />
                    <span>{isThai ? 'ป้ายโล่สแกน Gemini AI' : 'Shield Scan (Gemini AI)'}</span>
                  </button>
                )}

                {onOpenUsbSync && (
                  <button
                    type="button"
                    onClick={onOpenUsbSync}
                    className="min-h-[44px] px-4 sm:px-5 py-2.5 bg-white hover:bg-[#F4F6F9] dark:bg-[#121519] dark:hover:bg-[#1E242D] text-[#136F9D] dark:text-[#38BDF8] border-2 border-[#136F9D]/45 font-bold text-xs sm:text-base rounded-full shadow-sm transition-all flex items-center justify-center gap-2 text-center sm:whitespace-nowrap"
                  >
                    <Usb className="w-4 h-4 shrink-0" />
                    <span>{isThai ? 'ซิงก์ USB & ตรวจ Root' : 'USB & Root Sync'}</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onTriggerShieldScan || onGoToPolicyAudit}
                title={isThai ? 'แตะโล่ Bu Store เพื่อเปิดสแกน' : 'Tap Bu Store Shield to scan'}
                className="group relative w-20 h-20 sm:w-28 sm:h-28 rounded-3xl bg-white border-2 border-[#1877F2] shadow-sm p-2 sm:p-2.5 flex items-center justify-center mb-4 sm:mb-5 hover:scale-[1.03] active:scale-95 transition-transform"
              >
                <Shield
                  className="absolute -top-3 -right-3 w-7 h-7 sm:w-8 sm:h-8 text-[#1877F2] fill-[#EBF5FA]"
                  strokeWidth={2.2}
                />
                <img
                  src="/assets/aistudio/received_28584626341216518_9c48fc9f.jpeg"
                  alt="Bu Store Official Emblem"
                  className="w-full h-full object-contain rounded-2xl"
                  referrerPolicy="no-referrer"
                />
              </button>

              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] sm:text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] mb-2">
                <span>Bu Store v2.6.2</span>
                <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                <span>Android 15/16/17</span>
                <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                <span>Linux Mint &amp; Win 11</span>
              </div>

              <h1 className="text-xl sm:text-4xl lg:text-5xl font-extrabold text-[#1E242B] dark:text-slate-100 tracking-tight text-balance">
                {isThai
                  ? 'Bu Store ศูนย์ตรวจนโยบายอำพราง & สถานะมือถือตามยี่ห้อ'
                  : 'Bu Store Policy Guard & Brand Status Hub'}
              </h1>

              <p className="text-xs sm:text-base text-[#475569] dark:text-slate-300 mt-3 leading-relaxed max-w-2xl">
                {isThai
                  ? 'มุ่งเน้นเครื่องมือตรวจสอบนโยบายล้าหลัง พฤติกรรมอำพรางผู้ใช้ วิเคราะห์ไฟล์ AndroidManifest.xml จริง และประสานงานกับทีมย่อยผ่านระบบ g.dev/'
                  : 'Focused self-audit workspace for outdated SDK policies, cloaked UI behaviors, live AndroidManifest.xml checks, and g.dev/ team collaboration.'}
              </p>
            </div>

            {/* Balanced Google-Style Left & Right Action Panels */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Left Panel: Brand Posture + Firebase Cloud Sync */}
              <div className="bg-[#F4F6F9] dark:bg-[#1E242D] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-white dark:bg-[#121519] border border-[#136F9D]/30 text-[#136F9D] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                        {isThai ? 'ดัชนีความโปร่งใสที่เลือก' : 'Selected Brand Policy Score'}
                      </div>
                      <div className="text-lg font-extrabold text-[#1E242B] dark:text-slate-100 font-mono tabular-nums">
                        {activeBrandProfile.policyComplianceScore}/100 · {selectedBrand}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#15803D] dark:text-emerald-400">
                    {isThai ? 'พร้อมใช้งาน' : 'Active'}
                  </span>
                </div>

                {user ? (
                  <div className="p-3 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-slate-300">
                    <button
                      type="button"
                      onClick={onOpenProfile}
                      className="flex items-center gap-2.5 min-w-0 text-left group"
                      title={isThai ? 'เปิดดูรูปโปรไฟล์ Developer Google 2.6 (โหลดลงเครื่อง)' : 'View & save Developer Google 2.6 profile'}
                    >
                      <img
                        src={DEV_GOOGLE_26_PROFILE_PNG}
                        alt="Developer Google 2.6 Profile"
                        className="w-8 h-8 rounded-lg border border-[#3DDC84] object-cover shrink-0"
                      />
                      <span className="truncate font-semibold text-[#1E242B] dark:text-slate-100 group-hover:text-[#136F9D] dark:group-hover:text-[#38BDF8] transition-colors">
                        {user.email || user.displayName}
                      </span>
                    </button>
                    <span className="font-mono text-[#136F9D] dark:text-[#38BDF8] font-semibold shrink-0">
                      {auditReports.length} {isThai ? 'รายงาน' : 'logs'}
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => signInWithGoogle()}
                      disabled={isSigningIn}
                      className="min-h-[42px] px-3 py-2 bg-white dark:bg-[#121519] hover:bg-[#EBF5FA] dark:hover:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8] border border-[#136F9D]/35 font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Cloud className="w-4 h-4 shrink-0" />
                      <span>
                        {isSigningIn
                          ? isThai
                            ? 'กำลังเข้า...'
                            : 'Signing in...'
                          : isThai
                            ? 'เข้าสู่ระบบ Google'
                            : 'Google Sign-In'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={onGoToCommunity}
                      className="min-h-[42px] px-3 py-2 bg-[#136F9D] hover:bg-[#0E567A] text-white font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5"
                    >
                      <UserPlus className="w-4 h-4 shrink-0" />
                      <span>{isThai ? 'สมัครสมาชิกทีม g.dev/' : 'Register g.dev/'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Right Panel: Google-Style Primary Tool Shortcuts */}
              <div className="bg-[#F4F6F9] dark:bg-[#1E242D] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] mb-1">
                    {isThai ? 'เครื่องมือตรวจสอบหลัก (Self-Audit Tools)' : 'Core Self-Audit Workspace'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                    {isThai
                      ? 'เริ่มสแกนนโยบายแอพ ตรวจวิเคราะห์ AndroidManifest.xml ของทีม หรือเข้าสู่หน้ารายชื่อทีม g.dev/'
                      : 'Audit installed package policies, inspect your own AndroidManifest.xml, or collaborate in the g.dev/ pilot directory.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={onGoToPolicyAudit}
                    className="min-h-[42px] px-3 py-2 bg-[#136F9D] hover:bg-[#0E567A] text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>{isThai ? 'ตรวจนโยบาย' : 'Policy Audit'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onGoToPolicyAudit}
                    className="min-h-[42px] px-3 py-2 bg-white dark:bg-[#121519] hover:bg-[#EBF5FA] dark:hover:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8] border border-[#136F9D]/30 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <FileCode2 className="w-3.5 h-3.5" />
                    <span>{isThai ? 'ตรวจ Manifest' : 'Manifest XML'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onGoToCommunity}
                    className="min-h-[42px] px-3 py-2 bg-white dark:bg-[#121519] hover:bg-[#EBEEF3] dark:hover:bg-[#232A34] text-[#1E242B] dark:text-slate-200 border border-[#E2E8F0] dark:border-[#2C3542] text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Users className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
                    <span>
                      {communityProfile
                        ? `@${communityProfile.handle}`
                        : isThai
                          ? 'ทีม g.dev/'
                          : 'Team g.dev/'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Pull / Scroll Down Hint */}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={scrollToBrands}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] dark:text-slate-400 hover:text-[#136F9D] dark:hover:text-[#38BDF8] transition-colors py-1"
              >
                <span>
                  {isThai
                    ? 'เลื่อนลงเพื่อเช็คสถานะมือถือตามยี่ห้อ & สแกนนโยบาย'
                    : 'Scroll down for Brand Status & Policy Scanner'}
                </span>
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom Facebook Blue Edge */}
          <div className="h-1.5 w-full bg-[#1877F2]" />
        </div>
      </div>

      {/* BELOW-THE-FOLD: Brand-First Consolidated Grid + Selected Brand Card */}
      <div id="brand-overview-grid" className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-6 pb-10 space-y-8">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#1E242B] dark:text-slate-100 tracking-tight">
                {isThai
                  ? 'เช็คสถานะมือถือแบบรวมตามยี่ห้อหลัก (Brand Overview)'
                  : 'Consolidated Brand Status (Select Smartphone Brand)'}
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-0.5">
                {isThai
                  ? 'เลือกยี่ห้อหลักเพื่อตรวจสอบภาพรวมระบบปฏิบัติการและแนวทางอัปเดตภายในทีมโดยไม่ต้องไล่รุ่นยิบย่อย'
                  : 'Inspect internal OS reference roadmaps and policy posture grouped cleanly by manufacturer.'}
              </p>
            </div>
            <span className="text-xs font-mono text-[#64748B] dark:text-slate-400 shrink-0">
              {BRAND_SUMMARIES.length} {isThai ? 'ยี่ห้อหลักที่รองรับ' : 'Major Android Brands'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {BRAND_SUMMARIES.map((item) => {
              const isSelected = selectedBrand === item.brand;
              return (
                <button
                  key={item.brand}
                  type="button"
                  onClick={() => onSelectBrand(item.brand)}
                  className={`text-left p-4 rounded-2xl border-2 transition-all flex flex-col justify-between min-h-[112px] ${
                    isSelected
                      ? 'bg-[#EBF5FA] dark:bg-[#152B39] border-[#136F9D] dark:border-[#38BDF8] shadow-sm'
                      : 'bg-[#F4F6F9] dark:bg-[#1A1F26] hover:bg-[#EBEEF3] dark:hover:bg-[#232A34] border-[#E2E8F0] dark:border-[#2C3542]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                        isSelected
                          ? 'bg-[#136F9D] text-white'
                          : 'bg-white dark:bg-[#121519] text-[#1E242B] dark:text-slate-100 border border-[#E2E8F0] dark:border-[#2C3542]'
                      }`}
                    >
                      {item.brand[0]}
                    </div>
                    <span
                      className={`text-xs font-mono font-semibold tabular-nums ${
                        isSelected
                          ? 'text-[#136F9D] dark:text-[#38BDF8]'
                          : 'text-[#64748B] dark:text-slate-400'
                      }`}
                    >
                      {item.policyComplianceScore}%
                    </span>
                  </div>

                  <div className="mt-3">
                    <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                      {item.brand}
                    </div>
                    <div className="text-xs text-[#475569] dark:text-slate-400 truncate mt-0.5">
                      {item.uiLayer} · {item.latestOs}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Brand Summary & Hardware Readiness Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 bg-white dark:bg-[#161B22] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-[#2C3542]">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#136F9D] dark:text-[#38BDF8] font-semibold mb-1">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>{activeBrandProfile.brand}</span>
                    <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                    <span>{activeBrandProfile.updateGuaranteeTh}</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#1E242B] dark:text-slate-100 tracking-tight">
                    {isThai
                      ? `ภาพรวมระบบปฏิบัติการ ${activeBrandProfile.brand}`
                      : `${activeBrandProfile.brand} Ecosystem Status`}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-1">
                    {isThai ? activeBrandProfile.taglineTh : activeBrandProfile.taglineEn}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-xs text-[#64748B] dark:text-slate-400">
                    {isThai ? 'เวอร์ชันอ้างอิงปัจจุบัน' : 'Current Baseline'}
                  </div>
                  <div className="text-xl font-extrabold text-[#136F9D] dark:text-[#38BDF8] font-mono tabular-nums">
                    Android {device.currentAndroidVer}
                  </div>
                  <div className="text-xs font-medium text-[#475569] dark:text-slate-300">
                    {device.currentUiVer}
                  </div>
                </div>
              </div>

              {/* 4-Metric Clean Telemetry Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
                <div className="bg-[#F4F6F9] dark:bg-[#1E242D] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-slate-300 mb-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
                    <span>{isThai ? 'รอบแพทช์อ้างอิง' : 'Reference Patch'}</span>
                  </div>
                  <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100 font-mono tabular-nums">
                    {device.securityPatchDate}
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                    {isThai ? activeBrandProfile.patchCadenceTh : activeBrandProfile.patchCadenceEn}
                  </div>
                </div>

                <div className="bg-[#F4F6F9] dark:bg-[#1E242D] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-slate-300 mb-1">
                    {device.isCharging ? (
                      <BatteryCharging className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400" />
                    ) : (
                      <Battery className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
                    )}
                    <span>{isThai ? 'แบตเตอรี่' : 'Battery'}</span>
                  </div>
                  <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100 font-mono tabular-nums">
                    {device.batteryLevel}% {device.isCharging ? (isThai ? '(ชาร์จ)' : '(Charging)') : ''}
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                    {device.batteryLevel >= 50
                      ? isThai
                        ? 'พร้อมติดตั้ง OTA'
                        : 'Ready for OTA'
                      : isThai
                        ? 'แนะนำเสียบชาร์จ'
                        : 'Charge advised'}
                  </div>
                </div>

                <div className="bg-[#F4F6F9] dark:bg-[#1E242D] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-slate-300 mb-1">
                    <HardDrive className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
                    <span>{isThai ? 'พื้นที่ว่าง' : 'Free Storage'}</span>
                  </div>
                  <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100 font-mono tabular-nums">
                    {device.storageFreeGb} GB
                  </div>
                  <div className="w-full bg-[#E2E8F0] dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full rounded-full ${usedPercentage > 85 ? 'bg-amber-600' : 'bg-[#136F9D]'}`}
                      style={{ width: `${usedPercentage}%` }}
                    />
                  </div>
                </div>

                <div className="bg-[#F4F6F9] dark:bg-[#1E242D] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-slate-300 mb-1">
                    <Wifi className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
                    <span>{isThai ? 'เครือข่าย' : 'Network'}</span>
                  </div>
                  <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                    {device.isWifi ? 'Wi-Fi Ready' : 'Cellular'}
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5 font-mono truncate">
                    {device.googlePlaySystemDate}
                  </div>
                </div>
              </div>

              {/* Update Availability Box */}
              <div className="p-4 bg-[#F4F6F9] dark:bg-[#1E242D] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl">
                {isChecking ? (
                  <div className="flex items-center gap-3 py-1">
                    <RefreshCw className="w-5 h-5 text-[#136F9D] dark:text-[#38BDF8] animate-spin" />
                    <div>
                      <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                        {isThai ? `กำลังตรวจสอบชุดข้อมูลอ้างอิง ${selectedBrand}...` : `Checking ${selectedBrand} baseline...`}
                      </div>
                      <div className="text-xs text-[#475569] dark:text-slate-300">
                        {isThai ? 'กำลังยืนยันความเข้ากันได้และลายเซ็นความปลอดภัย' : 'Verifying hardware signature'}
                      </div>
                    </div>
                  </div>
                ) : availableUpdate ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8]">
                        <span>{isThai ? 'แพ็กเกจจำลองพร้อมทดสอบ' : 'Simulation Package Ready'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{availableUpdate.sizeFormatted}</span>
                      </div>
                      <div className="text-base font-bold text-[#1E242B] dark:text-slate-100 mt-0.5">
                        Android {availableUpdate.targetAndroidVer} · {availableUpdate.targetUiVer}
                      </div>
                      <p className="text-xs text-[#475569] dark:text-slate-300 mt-1 line-clamp-2">
                        {isThai ? availableUpdate.summaryTh : availableUpdate.summaryEn}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={onStartOtaSimulation}
                      className="min-h-[44px] px-5 py-2.5 bg-[#136F9D] hover:bg-[#0E567A] text-white font-semibold text-xs sm:text-sm rounded-xl transition-colors flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      <span>{isThai ? 'จำลองติดตั้ง OTA' : 'Simulate OTA'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-emerald-400 shrink-0" />
                      <div>
                        <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                          {isThai ? 'ระบบของยี่ห้อนี้เป็นเวอร์ชันล่าสุดแล้ว' : 'Ecosystem baseline is up to date'}
                        </div>
                        <div className="text-xs text-[#475569] dark:text-slate-300">
                          {isThai
                            ? `แพทช์ความปลอดภัยอ้างอิง: ${device.securityPatchDate}`
                            : `Security Patch: ${device.securityPatchDate}`}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onCheckUpdates}
                      className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] bg-white dark:bg-[#121519] hover:bg-[#EBF5FA] border border-[#136F9D]/30 rounded-xl transition-colors whitespace-nowrap"
                    >
                      {isThai ? 'ตรวจอีกครั้ง' : 'Re-check'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-5 mt-5 border-t border-[#E2E8F0] dark:border-[#2C3542] text-xs text-[#475569] dark:text-slate-300">
              <div className="flex items-center gap-2">
                <span>
                  {autoUpdateEnabled
                    ? isThai
                      ? 'อัปเดตอัตโนมัติ: เปิดใช้งาน'
                      : 'Auto-Update: Enabled'
                    : isThai
                      ? 'อัปเดตอัตโนมัติ: ปิดอยู่'
                      : 'Auto-Update: Off'}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenApkModal}
                  className="px-3 py-1.5 bg-[#F4F6F9] dark:bg-[#1E242D] hover:bg-[#EBEEF3] dark:hover:bg-[#232A34] text-[#1E242B] dark:text-slate-200 border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
                  <span>{isThai ? 'ติดตั้งลง Win 11 / Linux Mint / มือถือ' : 'Install Win11 / Mint / APK'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSettingsGuide}
                  className="text-[#136F9D] dark:text-[#38BDF8] hover:text-[#0E567A] font-semibold flex items-center gap-1 transition-colors"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{isThai ? 'วิธีเช็คบนเครื่องจริง' : 'Settings Guide'}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Brand Policy Highlights */}
          <div className="lg:col-span-4 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-6 flex flex-col justify-between space-y-5">
            <div>
              <div className="text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] uppercase tracking-wider mb-1">
                {isThai ? 'จุดเด่นด้านนโยบายภายใน' : 'Policy Posture'}
              </div>
              <h4 className="text-lg font-bold text-[#1E242B] dark:text-slate-100">
                {selectedBrand} · {activeBrandProfile.uiLayer}
              </h4>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-2 leading-relaxed">
                {isThai ? activeBrandProfile.policyHighlightTh : activeBrandProfile.policyHighlightEn}
              </p>
            </div>

            <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#475569] dark:text-slate-300">{isThai ? 'ระยะเวลาการันตีอัปเดต' : 'Update Guarantee'}</span>
                <span className="font-semibold text-[#1E242B] dark:text-slate-100">
                  {isThai ? activeBrandProfile.updateGuaranteeTh : activeBrandProfile.updateGuaranteeEn}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-[#E2E8F0] dark:border-[#2C3542]">
                <span className="text-[#475569] dark:text-slate-300">{isThai ? 'ความโปร่งใส SDK & Intent' : 'SDK & Intent Transparency'}</span>
                <span className="font-mono font-bold text-[#136F9D] dark:text-[#38BDF8] tabular-nums">
                  {activeBrandProfile.policyComplianceScore}%
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onGoToPolicyAudit}
              className="w-full min-h-[44px] px-4 py-2.5 bg-white dark:bg-[#121519] hover:bg-[#EBF5FA] dark:hover:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8] border border-[#136F9D]/35 font-semibold text-xs sm:text-sm rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isThai ? 'เจาะลึกนโยบายล้าหลัง & Manifest' : 'Inspect Outdated Policies'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
