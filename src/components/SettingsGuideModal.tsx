import React, { useState } from 'react';
import {
  X,
  Smartphone,
  Check,
  Copy,
  Layers,
  Database,
  RefreshCw,
  SlidersHorizontal,
  WifiOff,
  CheckCircle2,
} from 'lucide-react';
import { Language } from '../types';
import { BRAND_SETTINGS_GUIDES } from '../data/androidData';
import { WikipediaCacheStats } from '../utils/wikipediaOfflineCache';

interface SettingsGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  aggressiveWikiCache: boolean;
  onToggleAggressiveWikiCache: (enabled: boolean) => void | Promise<void>;
  wikiCacheStats: WikipediaCacheStats;
  onRefreshWikiCache?: () => void | Promise<void>;
  isCacheBusy?: boolean;
}

function formatCacheTimestamp(iso: string | null, isThai: boolean): string {
  if (!iso) return isThai ? 'ยังไม่มีข้อมูลแคช' : 'Not cached yet';
  try {
    const date = new Date(iso);
    return date.toLocaleString(isThai ? 'th-TH' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return iso;
  }
}

export const SettingsGuideModal: React.FC<SettingsGuideModalProps> = ({
  isOpen,
  onClose,
  language,
  aggressiveWikiCache,
  onToggleAggressiveWikiCache,
  wikiCacheStats,
  onRefreshWikiCache,
  isCacheBusy = false,
}) => {
  const isThai = language === 'th';
  const [selectedBrandIndex, setSelectedBrandIndex] = useState(0);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  const activeGuide = BRAND_SETTINGS_GUIDES[selectedBrandIndex];

  const handleCopySteps = () => {
    const textToCopy = (isThai ? activeGuide.stepsTh : activeGuide.stepsEn).join('\n');
    navigator.clipboard.writeText(textToCopy);
    setCopiedIndex(selectedBrandIndex);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E242B]/60 dark:bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#1E242B] border-2 border-[#1877F2]/60 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-700/80 bg-[#F4F6F9] dark:bg-[#181C22]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EBF5FA] dark:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8] flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h3 id="settings-modal-title" className="text-base font-bold text-[#1E242B] dark:text-slate-100">
                {isThai ? 'การตั้งค่า Bu Store & คู่มือเครื่อง' : 'Bu Store Settings & Device Guide'}
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                {isThai
                  ? 'จัดการแคชออฟไลน์และวิธีเช็คอัปเดตตามยี่ห้อ'
                  : 'Offline resilience controls & manufacturer update paths'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isThai ? 'ปิดหน้าต่างตั้งค่า' : 'Close Settings'}
            className="p-2 text-[#64748B] dark:text-slate-400 hover:text-[#1E242B] dark:hover:text-white rounded-xl hover:bg-white dark:hover:bg-[#242B34] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* Section 1: Offline & Data Resilience Settings */}
          <div className="border-2 border-[#136F9D]/25 dark:border-[#38BDF8]/25 rounded-2xl p-5 bg-[#F4F6F9] dark:bg-[#181C22] space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EBF5FA] dark:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#136F9D] dark:text-[#38BDF8]">
                    {isThai ? 'ความเสถียรของข้อมูลออฟไลน์' : 'Offline & Data Resilience'}
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-[#1E242B] dark:text-slate-100 mt-0.5">
                    {isThai
                      ? 'แคชออฟไลน์ขั้นสูง (Aggressive Offline Caching)'
                      : 'Aggressive Offline Caching'}
                  </h4>
                  <p className="text-xs text-[#475569] dark:text-slate-300 mt-1 leading-relaxed">
                    {isThai
                      ? 'บันทึกข้อมูล Wikipedia Master Table ทั้งตารางพร้อมไฟล์ส่งออก (Wikitext, Markdown, CSV) ลงใน Cache API และพื้นที่จัดเก็บถาวร เพื่อให้เปิดใช้งานได้ต่อเนื่องแม้อินเทอร์เน็ตไม่เสถียรหรือหลุดการเชื่อมต่อ'
                      : 'Persist the full Wikipedia Master Table dataset and pre-rendered Wikitext, Markdown, and CSV exports in Cache Storage and local snapshots so data stays immediately available on unstable or offline connections.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={aggressiveWikiCache}
                aria-label={
                  isThai
                    ? 'สลับ Aggressive Offline Caching สำหรับ Wikipedia Master Table'
                    : 'Toggle Aggressive Offline Caching for Wikipedia Master Table'
                }
                disabled={isCacheBusy}
                onClick={() => onToggleAggressiveWikiCache(!aggressiveWikiCache)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#136F9D] disabled:opacity-60 ${
                  aggressiveWikiCache
                    ? 'bg-[#136F9D] dark:bg-[#1E82B3]'
                    : 'bg-[#CBD5E1] dark:bg-slate-600'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                    aggressiveWikiCache ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Live Cache Telemetry Strip */}
            <div className="bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E242B] dark:text-slate-100">
                  {aggressiveWikiCache ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
                      <span>
                        {isThai
                          ? `พร้อมใช้งานออฟไลน์ · ${wikiCacheStats.count} รุ่น (${wikiCacheStats.sizeKb} KB)`
                          : `Offline Ready · ${wikiCacheStats.count} models (~${wikiCacheStats.sizeKb} KB)`}
                      </span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-4 h-4 text-[#64748B] dark:text-slate-400 shrink-0" />
                      <span>
                        {isThai
                          ? 'โหมดมาตรฐาน · ไม่ได้เก็บสแนปช็อตออฟไลน์เชิงรุก'
                          : 'Standard Mode · Aggressive snapshot cleared'}
                      </span>
                    </>
                  )}
                </div>
                <div className="text-[11px] text-[#64748B] dark:text-slate-400 font-mono">
                  {aggressiveWikiCache ? (
                    <>
                      {isThai ? 'อัปเดตล่าสุด: ' : 'Synced: '}
                      {formatCacheTimestamp(wikiCacheStats.cachedAt, isThai)}
                      {' · '}
                      {wikiCacheStats.hasSwCache ? 'Cache API' : 'Local'}
                      {wikiCacheStats.hasLocalSnapshot ? ' + Snapshot' : ''}
                    </>
                  ) : isThai ? (
                    'เปิดสวิตช์ด้านบนเพื่อสำรองข้อมูล Wikipedia Master Table ออฟไลน์'
                  ) : (
                    'Enable the switch above to persist the Wikipedia Master Table offline'
                  )}
                </div>
              </div>

              {aggressiveWikiCache && onRefreshWikiCache && (
                <button
                  type="button"
                  onClick={() => onRefreshWikiCache()}
                  disabled={isCacheBusy}
                  className="self-start sm:self-center min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] bg-[#EBF5FA] dark:bg-[#152B39] hover:bg-[#DCEEF7] dark:hover:bg-[#1B384A] border border-[#136F9D]/30 dark:border-[#38BDF8]/30 rounded-xl transition-colors flex items-center gap-1.5 shrink-0 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCacheBusy ? 'animate-spin' : ''}`} />
                  <span>{isThai ? 'รีเฟรชแคชทันที' : 'Refresh Snapshot'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Section 2: Manufacturer Update Steps */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#1E242B] dark:text-slate-100">
              <Smartphone className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
              <span>
                {isThai ? 'วิธีเช็คอัปเดตบนมือถือจริงตามยี่ห้อ' : 'How to Check Updates on Your Phone'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {BRAND_SETTINGS_GUIDES.map((g, idx) => (
                <button
                  key={g.brand}
                  type="button"
                  onClick={() => setSelectedBrandIndex(idx)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                    selectedBrandIndex === idx
                      ? 'bg-[#136F9D] dark:bg-[#1E82B3] text-white'
                      : 'bg-[#F4F6F9] dark:bg-[#181C22] text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700/80'
                  }`}
                >
                  {g.brand}
                </button>
              ))}
            </div>

            <div className="bg-[#F4F6F9] dark:bg-[#181C22] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-bold text-[#1E242B] dark:text-slate-100">{activeGuide.brand}</h4>
                <button
                  type="button"
                  onClick={handleCopySteps}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] bg-white dark:bg-[#1E242B] rounded-xl border border-[#E2E8F0] dark:border-slate-700"
                >
                  {copiedIndex === selectedBrandIndex ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400" />
                      <span>{isThai ? 'คัดลอกแล้ว' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{isThai ? 'คัดลอกขั้นตอน' : 'Copy Steps'}</span>
                    </>
                  )}
                </button>
              </div>

              <ol className="space-y-3">
                {(isThai ? activeGuide.stepsTh : activeGuide.stepsEn).map((step, sIdx) => (
                  <li key={sIdx} className="flex items-start gap-3 text-xs sm:text-sm text-[#1E242B] dark:text-slate-100">
                    <div className="w-6 h-6 rounded-full bg-[#136F9D] dark:bg-[#1E82B3] text-white flex items-center justify-center font-mono text-xs font-bold shrink-0">
                      {sIdx + 1}
                    </div>
                    <span className="pt-0.5 leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl p-5 bg-white dark:bg-[#1E242B] space-y-3">
            <h4 className="text-sm font-bold text-[#1E242B] dark:text-slate-100 flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
              <span>{isThai ? '3 รูปแบบการอัปเดตบน Android' : '3 Types of Android Updates'}</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#475569] dark:text-slate-300">
              <div className="p-3 bg-[#F4F6F9] dark:bg-[#181C22] rounded-xl border border-[#E2E8F0] dark:border-slate-700/80">
                <div className="font-bold text-[#136F9D] dark:text-[#38BDF8]">1. Major OS Upgrade</div>
                <p className="mt-1">{isThai ? 'อัปเกรดเวอร์ชัน Android หลัก (2–5 GB)' : 'Full Android version jump.'}</p>
              </div>
              <div className="p-3 bg-[#F4F6F9] dark:bg-[#181C22] rounded-xl border border-[#E2E8F0] dark:border-slate-700/80">
                <div className="font-bold text-[#136F9D] dark:text-[#38BDF8]">2. Security Patch</div>
                <p className="mt-1">{isThai ? 'ปิดช่องโหว่ความปลอดภัยรายเดือน' : 'Monthly kernel & CVE patches.'}</p>
              </div>
              <div className="p-3 bg-[#F4F6F9] dark:bg-[#181C22] rounded-xl border border-[#E2E8F0] dark:border-slate-700/80">
                <div className="font-bold text-[#136F9D] dark:text-[#38BDF8]">3. Google Play System</div>
                <p className="mt-1">{isThai ? 'โมดูล Project Mainline ตรงจาก Google' : 'Direct Google Mainline modules.'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
