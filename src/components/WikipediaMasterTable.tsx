import React, { useState, useMemo, useEffect } from 'react';
import {
  Copy,
  Check,
  Download,
  Search,
  Table,
  Globe,
  Info,
  Database,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react';
import { Language } from '../types';
import { WIKIPEDIA_MASTER_DATASET, WikipediaDeviceEntry } from './wikipediaDataset';
import { useOnlineStatus } from '../hooks/usePWA';
import {
  WikipediaCacheStats,
  buildCsvExport,
  buildMarkdownExport,
  buildWikitextExport,
  loadWikipediaTableWithCache,
} from '../utils/wikipediaOfflineCache';

interface WikipediaMasterTableProps {
  language: Language;
  aggressiveCacheEnabled: boolean;
  cacheStats: WikipediaCacheStats;
  onOpenSettings: () => void;
}

const TABLE_PAGE_SIZE = 25;

export const WikipediaMasterTable: React.FC<WikipediaMasterTableProps> = ({
  language,
  aggressiveCacheEnabled,
  cacheStats,
  onOpenSettings,
}) => {
  const isThai = language === 'th';
  const isOnline = useOnlineStatus();
  const [entries, setEntries] = useState<WikipediaDeviceEntry[]>(WIKIPEDIA_MASTER_DATASET);
  const [dataSource, setDataSource] = useState<'live' | 'aggressive-cache'>('live');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterBrand, setFilterBrand] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [page, setPage] = useState(0);
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 180);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    loadWikipediaTableWithCache(aggressiveCacheEnabled)
      .then((res) => {
        if (cancelled) return;
        setEntries(res.data);
        setDataSource(res.source);
      })
      .catch(() => {
        if (cancelled) return;
        setEntries(WIKIPEDIA_MASTER_DATASET);
        setDataSource('live');
      });

    return () => {
      cancelled = true;
    };
  }, [aggressiveCacheEnabled, cacheStats.cachedAt, isOnline]);

  const brands = useMemo(() => {
    return ['All', ...Array.from(new Set(entries.map((d) => d.brand)))];
  }, [entries]);

  const searchableEntries = useMemo(
    () =>
      entries.map((entry) => ({
        entry,
        searchText: `${entry.model} ${entry.brand} ${entry.modelCode} ${entry.targetOS}`.toLowerCase(),
      })),
    [entries]
  );

  const filteredData = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return searchableEntries
      .filter(({ entry, searchText }) => {
        const matchSearch = query === '' || searchText.includes(query);

        const matchBrand = filterBrand === 'All' || entry.brand === filterBrand;
        const matchStatus =
          filterStatus === 'All' ||
          (filterStatus === 'ready' &&
            (entry.statusEn === 'Available Now' || entry.statusEn === 'Rolling Out')) ||
          (filterStatus === 'eol' && entry.statusEn === 'End of Life');

        return matchSearch && matchBrand && matchStatus;
      })
      .map(({ entry }) => entry);
  }, [searchableEntries, debouncedSearch, filterBrand, filterStatus]);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, entries, filterBrand, filterStatus]);

  const visibleData = filteredData.slice(page * TABLE_PAGE_SIZE, (page + 1) * TABLE_PAGE_SIZE);

  const generateWikitext = () => buildWikitextExport(filteredData);
  const generateMarkdown = () => buildMarkdownExport(filteredData);
  const generateCsv = () => buildCsvExport(filteredData);

  const handleCopy = (format: 'wiki' | 'md') => {
    const text = format === 'wiki' ? generateWikitext() : generateMarkdown();
    navigator.clipboard.writeText(text);
    setCopiedFormat(format);
    setTimeout(() => setCopiedFormat(null), 2500);
  };

  const handleDownloadFile = (type: 'wiki' | 'md' | 'csv') => {
    const content = type === 'wiki' ? generateWikitext() : type === 'md' ? generateMarkdown() : generateCsv();
    const fileName =
      type === 'wiki'
        ? 'Android_Updates_Wikipedia_Table.txt'
        : type === 'md'
        ? 'Android_Updates_Master_Table.md'
        : 'Android_Updates_Master_Dataset.csv';
    const mime = type === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section id="wikipedia-view" className="py-10 bg-[#F4F6F9] dark:bg-[#181C22] border-t border-[#E2E8F0] dark:border-slate-700/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-6 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#136F9D] dark:text-[#38BDF8] font-semibold mb-1">
              <Globe className="w-3.5 h-3.5" />
              <span>Unified Reference Table</span>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span>Wikipedia / MediaWiki Export</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E242B] dark:text-slate-100 tracking-tight">
              {isThai ? 'ตารางรวมทุกแบรนด์เป็นไฟล์เดียว (แบบวิกิพีเดีย)' : 'Unified All-Brand Master Table'}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-1 max-w-3xl leading-relaxed">
              {isThai
                ? 'ตารางข้อมูลรวมสำหรับนำไปใช้งานหรืออัปโหลดลงบทความวิกิพีเดีย (Wikitext / Markdown / CSV)'
                : 'Master encyclopedic table formatted for MediaWiki, Markdown, or CSV export.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy('wiki')}
              className="min-h-[40px] px-4 py-2 bg-[#136F9D] hover:bg-[#0E567A] dark:bg-[#1E82B3] dark:hover:bg-[#136F9D] text-white font-semibold text-xs sm:text-sm rounded-xl transition-colors flex items-center gap-2"
            >
              {copiedFormat === 'wiki' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedFormat === 'wiki' ? (isThai ? 'คัดลอกแล้ว' : 'Copied!') : (isThai ? 'คัดลอกโค้ดวิกิพีเดีย' : 'Copy Wikitext')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleDownloadFile('md')}
              className="min-h-[40px] px-3.5 py-2 bg-white dark:bg-[#1E242B] hover:bg-[#EBEEF3] dark:hover:bg-[#242B34] text-[#1E242B] dark:text-slate-100 font-semibold text-xs sm:text-sm rounded-xl border border-[#E2E8F0] dark:border-slate-700 transition-colors flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
              <span>.MD</span>
            </button>

            <button
              type="button"
              onClick={() => handleDownloadFile('csv')}
              className="min-h-[40px] px-3.5 py-2 bg-white dark:bg-[#1E242B] hover:bg-[#EBEEF3] dark:hover:bg-[#242B34] text-[#1E242B] dark:text-slate-100 font-semibold text-xs sm:text-sm rounded-xl border border-[#E2E8F0] dark:border-slate-700 transition-colors flex items-center gap-1.5"
            >
              <Table className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Aggressive Offline Cache Readiness Strip */}
        <div className="mb-4 p-4 bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EBF5FA] dark:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
              {!isOnline ? <WifiOff className="w-4 h-4 text-amber-500" /> : <Database className="w-4 h-4" />}
            </div>
            <div className="text-xs leading-relaxed">
              <div className="font-bold text-[#1E242B] dark:text-slate-100">
                {!isOnline && dataSource === 'aggressive-cache'
                  ? isThai
                    ? `โหมดออฟไลน์สำรองทำงานอยู่ · แสดงผลจากแคช ${entries.length} รุ่น`
                    : `Offline Fallback Active · Serving ${entries.length} cached models`
                  : aggressiveCacheEnabled
                    ? isThai
                      ? `Aggressive Offline Caching เปิดใช้งานอยู่ (${cacheStats.count || entries.length} รุ่น · ${cacheStats.sizeKb || 1} KB)`
                      : `Aggressive Offline Caching Active (${cacheStats.count || entries.length} models · ~${cacheStats.sizeKb || 1} KB)`
                    : isThai
                      ? 'โหมดออนไลน์ปกติ — ยังไม่ได้เปิดแคชออฟไลน์ขั้นสูง'
                      : 'Standard Online Mode — Aggressive Offline Caching is off'}
              </div>
              <div className="text-[#64748B] dark:text-slate-400">
                {aggressiveCacheEnabled
                  ? isThai
                    ? 'ตารางและไฟล์ส่งออกพร้อมใช้งานทันทีแม้เน็ตหลุดหรือสัญญาณไม่เสถียร'
                    : 'Full table & export payloads are cached for unstable or offline connections.'
                  : isThai
                    ? 'เปิดใช้งานได้ในหน้าตั้งค่าเพื่อให้ตารางวิกิพีเดียพร้อมใช้งานแม้สัญญาณขาดหาย'
                    : 'Enable in Settings to guarantee Wikipedia Master Table availability offline.'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="self-start sm:self-center min-h-[38px] px-3.5 py-1.5 bg-[#EBF5FA] hover:bg-[#DCEEF7] dark:bg-[#152B39] dark:hover:bg-[#1B384A] text-[#136F9D] dark:text-[#38BDF8] border border-[#136F9D]/30 dark:border-[#38BDF8]/30 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{isThai ? 'ตั้งค่าแคชออฟไลน์' : 'Cache Settings'}</span>
          </button>
        </div>

        <div className="mb-6 p-4 bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl flex items-start gap-3">
          <Info className="w-5 h-5 text-[#136F9D] dark:text-[#38BDF8] shrink-0 mt-0.5" />
          <div className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
            <span className="font-bold text-[#1E242B] dark:text-slate-100">
              {isThai ? 'บันทึกทางเทคนิค (PSP / Play System Package): ' : 'Technical Brief (PSP / Play System Package): '}
            </span>
            {isThai
              ? 'หากพบปัญหา Package Parser หรือ PSP ล่มทั่วระบบ สามารถล้างแคช Google Play Services หรือใช้การติดตั้งผ่าน WebAPK ได้ทันที'
              : 'If encountering Play System parser failures, clear Google Play Services cache or install via WebAPK.'}
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl p-4 mb-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B] dark:text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isThai ? 'ค้นหาแบรนด์, รหัสรุ่น, ระบบปฏิบัติการ...' : 'Search brand, code, or OS...'}
              className="w-full min-h-[40px] pl-9 pr-4 py-2 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-slate-700 rounded-xl text-xs sm:text-sm text-[#1E242B] dark:text-slate-100 placeholder-[#94A3B8] dark:placeholder-slate-500 focus:outline-none focus:border-[#136F9D] dark:focus:border-[#38BDF8]"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filterBrand}
              onChange={(e) => setFilterBrand(e.target.value)}
              className="min-h-[40px] px-3 py-2 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-slate-700 rounded-xl text-xs text-[#1E242B] dark:text-slate-100 focus:outline-none focus:border-[#136F9D] dark:focus:border-[#38BDF8]"
            >
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b === 'All' ? (isThai ? 'ทุกยี่ห้อ' : 'All Brands') : b}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="min-h-[40px] px-3 py-2 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-slate-700 rounded-xl text-xs text-[#1E242B] dark:text-slate-100 focus:outline-none focus:border-[#136F9D] dark:focus:border-[#38BDF8]"
            >
              <option value="All">{isThai ? 'ทุกสถานะ' : 'All Statuses'}</option>
              <option value="ready">{isThai ? 'พร้อมอัปเดต / กำลังปล่อย' : 'Active Rollout'}</option>
              <option value="eol">{isThai ? 'สิ้นสุดการสนับสนุน' : 'End of Life'}</option>
            </select>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#475569] dark:text-slate-300 divide-y divide-[#E2E8F0] dark:divide-slate-700/80">
              <thead className="bg-[#F4F6F9] dark:bg-[#181C22] text-[#475569] dark:text-slate-300 font-bold uppercase tracking-wider text-[11px] font-mono">
                <tr>
                  <th className="py-3.5 px-4">{isThai ? 'ยี่ห้อ' : 'Brand'}</th>
                  <th className="py-3.5 px-4">{isThai ? 'รุ่นอ้างอิง' : 'Model'}</th>
                  <th className="py-3.5 px-3">{isThai ? 'รหัส' : 'Code'}</th>
                  <th className="py-3.5 px-3 text-center">{isThai ? 'ปี' : 'Year'}</th>
                  <th className="py-3.5 px-4">{isThai ? 'ระบบปัจจุบัน' : 'Current'}</th>
                  <th className="py-3.5 px-4">{isThai ? 'เป้าหมาย OS' : 'Target OS'}</th>
                  <th className="py-3.5 px-4">{isThai ? 'สถานะ' : 'Status'}</th>
                  <th className="py-3.5 px-3 text-right">{isThai ? 'EOL' : 'EOL'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-700/80">
                {visibleData.map((row) => {
                  const isReady = row.statusEn === 'Available Now';
                  const isEol = row.statusEn === 'End of Life';
                  return (
                    <tr key={row.modelCode} className="hover:bg-[#F4F6F9] dark:hover:bg-[#242B34] transition-colors">
                      <td className="py-3 px-4 font-bold text-[#1E242B] dark:text-slate-100 whitespace-nowrap">{row.brand}</td>
                      <td className="py-3 px-4 font-medium text-[#1E242B] dark:text-slate-100 whitespace-nowrap">{row.model}</td>
                      <td className="py-3 px-3 font-mono text-[11px] whitespace-nowrap">{row.modelCode}</td>
                      <td className="py-3 px-3 text-center font-mono whitespace-nowrap">{row.releaseYear}</td>
                      <td className="py-3 px-4 whitespace-nowrap">{row.currentOS}</td>
                      <td className="py-3 px-4 font-semibold text-[#136F9D] dark:text-[#38BDF8] whitespace-nowrap">{row.targetOS}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`font-semibold ${isReady ? 'text-[#15803D] dark:text-emerald-400' : isEol ? 'text-[#B91C1C] dark:text-red-400' : 'text-[#136F9D] dark:text-[#38BDF8]'}`}>
                          {isThai ? row.statusTh : row.statusEn}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono whitespace-nowrap">{row.eolYear}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        {filteredData.length > TABLE_PAGE_SIZE && (
          <div className="mt-4 flex items-center justify-between gap-3 text-xs text-[#64748B] dark:text-slate-400">
            <span>
              {page * TABLE_PAGE_SIZE + 1}-
              {Math.min((page + 1) * TABLE_PAGE_SIZE, filteredData.length)} / {filteredData.length}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(0, current - 1))}
                disabled={page === 0}
                className="min-h-[38px] px-3 rounded-lg border border-[#E2E8F0] disabled:opacity-50"
              >
                {isThai ? 'ก่อนหน้า' : 'Previous'}
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={(page + 1) * TABLE_PAGE_SIZE >= filteredData.length}
                className="min-h-[38px] px-3 rounded-lg border border-[#E2E8F0] disabled:opacity-50"
              >
                {isThai ? 'ถัดไป' : 'Next'}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
