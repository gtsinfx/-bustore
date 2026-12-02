import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  HardDrive,
  Zap,
  RotateCw,
  Search,
  Key,
} from 'lucide-react';
import { Language } from '../types';
import { TROUBLESHOOTING_TOPICS } from '../data/androidData';

interface TroubleshootingSectionProps {
  language: Language;
}

export const TroubleshootingSection: React.FC<TroubleshootingSectionProps> = ({ language }) => {
  const isThai = language === 'th';
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string>('parse-error');
  const [query, setQuery] = useState<string>('');

  const categories = [
    { id: 'all', labelTh: 'ทั้งหมด', labelEn: 'All Guides' },
    { id: 'storage', labelTh: 'พื้นที่ไม่พอ', labelEn: 'Storage Full' },
    { id: 'install_error', labelTh: 'ติดตั้งล้มเหลว', labelEn: 'Install Errors' },
    { id: 'battery', labelTh: 'แบตหมดไว', labelEn: 'Battery Drain' },
    { id: 'bootloop', labelTh: 'เครื่องค้าง', labelEn: 'Bootloop' },
  ];

  const filteredTopics = TROUBLESHOOTING_TOPICS.filter((t) => {
    const matchesCategory = activeCategory === 'all' || t.category === activeCategory;
    const matchesSearch =
      query.trim() === '' ||
      t.titleTh.toLowerCase().includes(query.toLowerCase()) ||
      t.titleEn.toLowerCase().includes(query.toLowerCase()) ||
      t.causeTh.toLowerCase().includes(query.toLowerCase()) ||
      t.causeEn.toLowerCase().includes(query.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <section id="troubleshoot" className="py-10 bg-white dark:bg-[#121519] border-t border-[#E2E8F0] dark:border-slate-700/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#136F9D] dark:text-[#38BDF8] font-semibold mb-1">
              <span>Diagnostics &amp; Recovery</span>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span>Self-Help Center</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E242B] dark:text-slate-100 tracking-tight">
              {isThai ? 'คู่มือแก้ปัญหาอัปเดตและแยกวิเคราะห์แพ็กเกจ' : 'Troubleshooting & System Recovery'}
            </h2>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B] dark:text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isThai ? 'ค้นหาปัญหา...' : 'Search issues...'}
              className="w-full min-h-[40px] pl-9 pr-4 py-2 bg-[#F4F6F9] dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700 rounded-xl text-xs sm:text-sm text-[#1E242B] dark:text-slate-100 placeholder-[#94A3B8] dark:placeholder-slate-500 focus:outline-none focus:border-[#136F9D] dark:focus:border-[#38BDF8]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-6">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                activeCategory === cat.id
                  ? 'bg-[#136F9D] dark:bg-[#1E82B3] text-white'
                  : 'bg-[#F4F6F9] dark:bg-[#1E242B] text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white border border-[#E2E8F0] dark:border-slate-700/80'
              }`}
            >
              {isThai ? cat.labelTh : cat.labelEn}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {filteredTopics.map((topic) => {
            const isExpanded = expandedId === topic.id;
            return (
              <div key={topic.id} className="bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? '' : topic.id)}
                  className="w-full p-5 text-left flex items-start sm:items-center justify-between gap-4 hover:bg-[#F4F6F9] dark:hover:bg-[#242B34] transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#EBF5FA] dark:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                      {topic.category === 'storage' && <HardDrive className="w-4 h-4" />}
                      {topic.category === 'battery' && <Zap className="w-4 h-4" />}
                      {topic.category === 'install_error' && <AlertTriangle className="w-4 h-4" />}
                      {topic.category === 'bootloop' && <RotateCw className="w-4 h-4" />}
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-[#1E242B] dark:text-slate-100">
                        {isThai ? topic.titleTh : topic.titleEn}
                      </h3>
                      <p className="text-xs text-[#475569] dark:text-slate-300 mt-1 line-clamp-1">
                        {isThai ? topic.causeTh : topic.causeEn}
                      </p>
                    </div>
                  </div>
                  <div className="text-[#64748B] dark:text-slate-400 shrink-0">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="p-5 sm:p-6 bg-[#F4F6F9] dark:bg-[#181C22] border-t border-[#E2E8F0] dark:border-slate-700/80 space-y-4">
                    <div className="p-4 bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-xl text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                      <span className="font-bold text-[#1E242B] dark:text-slate-100">
                        {isThai ? 'สาเหตุ: ' : 'Root Cause: '}
                      </span>
                      {isThai ? topic.causeTh : topic.causeEn}
                    </div>

                    <div className="space-y-2">
                      {(isThai ? topic.solutionStepsTh : topic.solutionStepsEn).map((step, sIdx) => (
                        <div key={sIdx} className="flex items-start gap-3 text-xs sm:text-sm text-[#1E242B] dark:text-slate-100">
                          <div className="w-5 h-5 rounded-full bg-[#136F9D] dark:bg-[#1E82B3] text-white flex items-center justify-center font-mono text-[11px] font-bold shrink-0 mt-0.5">
                            {sIdx + 1}
                          </div>
                          <span className="leading-relaxed">{step}</span>
                        </div>
                      ))}
                    </div>

                    {(topic.brandSpecificNoteTh || topic.brandSpecificNoteEn) && (
                      <div className="p-3 bg-[#EBF5FA] dark:bg-[#152B39] border border-[#136F9D]/20 dark:border-[#38BDF8]/30 rounded-xl flex items-start gap-2.5 text-xs text-[#1E242B] dark:text-slate-100">
                        <Key className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8] shrink-0 mt-0.5" />
                        <div>{isThai ? topic.brandSpecificNoteTh : topic.brandSpecificNoteEn}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
