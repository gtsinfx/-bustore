import React, { useState } from 'react';
import { Search, Shield, CheckCircle2, Clock, AlertOctagon } from 'lucide-react';
import { Language } from '../types';
import { ANDROID_VERSIONS, BRAND_ROADMAPS } from '../data/androidData';
import androidOsMatrixImg from '../assets/images/android_os_matrix_1792840490340.jpg';

interface RoadmapExplorerProps {
  language: Language;
}

export const RoadmapExplorer: React.FC<RoadmapExplorerProps> = ({ language }) => {
  const isThai = language === 'th';
  const [selectedVer, setSelectedVer] = useState<number>(16);
  const [activeBrand, setActiveBrand] = useState<string>('Samsung');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const currentVersionData = ANDROID_VERSIONS.find((v) => v.version === selectedVer) || ANDROID_VERSIONS[1];
  const currentBrandData = BRAND_ROADMAPS.find((b) => b.brand === activeBrand) || BRAND_ROADMAPS[0];

  const allEligibleDevices = BRAND_ROADMAPS.flatMap((b) =>
    b.eligibleDevices.map((d) => ({
      ...d,
      brand: b.brand,
      uiName: b.uiName,
    }))
  );

  const filteredDevices = searchQuery.trim()
    ? allEligibleDevices.filter(
        (d) =>
          d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          d.brand.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : currentBrandData.eligibleDevices.map((d) => ({
        ...d,
        brand: currentBrandData.brand,
        uiName: currentBrandData.uiName,
      }));

  return (
    <section id="roadmap" className="py-10 bg-white dark:bg-[#121519] border-t border-[#E2E8F0] dark:border-slate-700/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <div className="flex items-center gap-2 text-xs text-[#136F9D] dark:text-[#38BDF8] font-semibold mb-1">
            <span>Android OS Evolution</span>
            <span aria-hidden="true" className="text-[#94A3B8]">·</span>
            <span>Firmware Lifecycles</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E242B] dark:text-slate-100 tracking-tight">
            {isThai ? 'ไทม์ไลน์ Android 15, 16 & 17 Dev พร้อมนโยบายยี่ห้อ' : 'Android 15, 16 & 17 Roadmap'}
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-1 max-w-2xl">
            {isThai
              ? 'สรุปฟีเจอร์และมาตรฐานความปลอดภัยของแต่ละเวอร์ชัน Android พร้อมตรวจสอบนโยบายอัปเดต'
              : 'Explore OS version highlights and manufacturer update guarantees.'}
          </p>
        </div>

        <div className="bg-[#F4F6F9] dark:bg-[#181C22] border border-[#E2E8F0] dark:border-slate-700/80 rounded-3xl overflow-hidden mb-10">
          <div className="flex items-center gap-1.5 p-2.5 bg-white dark:bg-[#1E242B] border-b border-[#E2E8F0] dark:border-slate-700/80 overflow-x-auto">
            {ANDROID_VERSIONS.map((v) => (
              <button
                key={v.version}
                type="button"
                onClick={() => setSelectedVer(v.version)}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                  selectedVer === v.version
                    ? 'bg-[#136F9D] dark:bg-[#1E82B3] text-white'
                    : 'text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white hover:bg-[#F4F6F9] dark:hover:bg-[#242B34]'
                }`}
              >
                <span>Android {v.version}</span>
                <span className={`text-[11px] font-normal ${selectedVer === v.version ? 'text-white/80' : 'text-[#64748B] dark:text-slate-400'}`}>
                  ({v.codeName})
                </span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 sm:p-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-400 font-mono">
                <span>API Level {currentVersionData.apiLevel}</span>
                <span aria-hidden="true">·</span>
                <span>{currentVersionData.releaseYear}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#136F9D] dark:text-[#38BDF8] font-semibold">{currentVersionData.codeName}</span>
              </div>

              <h3 className="text-xl sm:text-2xl font-extrabold text-[#1E242B] dark:text-slate-100 tracking-tight">
                Android {currentVersionData.version}: {isThai ? currentVersionData.taglineTh : currentVersionData.taglineEn}
              </h3>

              <div className="space-y-2 pt-2">
                {(isThai ? currentVersionData.featuresTh : currentVersionData.featuresEn).map((feat, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#475569] dark:text-slate-300">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#136F9D] dark:bg-[#38BDF8] shrink-0 mt-2" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>

              <div className="p-4 bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl flex items-start gap-3 mt-4">
                <Shield className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8] shrink-0 mt-0.5" />
                <div className="text-xs text-[#475569] dark:text-slate-300">
                  <span className="font-bold text-[#1E242B] dark:text-slate-100">
                    {isThai ? 'ความปลอดภัย: ' : 'Security Architecture: '}
                  </span>
                  {isThai ? currentVersionData.securityHighlightsTh : currentVersionData.securityHighlightsEn}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-slate-700/80 bg-white dark:bg-[#1E242B] aspect-[4/3]">
              <img
                src={androidOsMatrixImg}
                alt="Android OS Architecture Matrix"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        <div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-[#1E242B] dark:text-slate-100 tracking-tight">
                {isThai ? 'ตัวอย่างรุ่นอ้างอิงในแต่ละยี่ห้อ (Secondary Reference)' : 'Reference Models by Brand'}
              </h3>
              <p className="text-xs text-[#475569] dark:text-slate-300 mt-0.5">
                {isThai
                  ? 'ข้อมูลเสริมสำหรับผู้ที่ต้องการตรวจสอบรายชื่อรุ่นเฉพาะทาง'
                  : 'Optional model-level reference table.'}
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B] dark:text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isThai ? 'ค้นหารุ่น เช่น S24, Pixel 8...' : 'Search model...'}
                className="w-full min-h-[40px] pl-9 pr-4 py-2 bg-[#F4F6F9] dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700 rounded-xl text-xs sm:text-sm text-[#1E242B] dark:text-slate-100 placeholder-[#94A3B8] dark:placeholder-slate-500 focus:outline-none focus:border-[#136F9D] dark:focus:border-[#38BDF8]"
              />
            </div>
          </div>

          {!searchQuery && (
            <div className="flex flex-wrap items-center gap-2 mb-5">
              {BRAND_ROADMAPS.map((b) => (
                <button
                  key={b.brand}
                  type="button"
                  onClick={() => setActiveBrand(b.brand)}
                  className={`px-4 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                    activeBrand === b.brand
                      ? 'bg-[#136F9D] dark:bg-[#1E82B3] text-white'
                      : 'bg-[#F4F6F9] dark:bg-[#1E242B] text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white border border-[#E2E8F0] dark:border-slate-700/80'
                  }`}
                >
                  {b.brand} ({b.uiName})
                </button>
              ))}
            </div>
          )}

          <div className="bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl overflow-hidden divide-y divide-[#E2E8F0] dark:divide-slate-700/80">
            {filteredDevices.length > 0 ? (
              filteredDevices.map((item, idx) => {
                const isReady = item.statusEn === 'Available Now';
                const isRolling = item.statusEn === 'Rolling Out (Q4)';
                const isEol = item.statusEn === 'End of Life';

                return (
                  <div
                    key={idx}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F4F6F9] dark:hover:bg-[#242B34] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#EBF5FA] dark:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8] flex items-center justify-center text-xs font-bold">
                        {item.brand ? item.brand[0] : 'A'}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-[#1E242B] dark:text-slate-100">{item.name}</h4>
                        <div className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">{item.targetOS}</div>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-semibold flex items-center gap-1.5 ${
                        isReady
                          ? 'text-[#15803D] dark:text-emerald-400'
                          : isRolling
                          ? 'text-[#136F9D] dark:text-[#38BDF8]'
                          : isEol
                          ? 'text-[#B91C1C] dark:text-red-400'
                          : 'text-[#B45309] dark:text-amber-400'
                      }`}
                    >
                      {isReady ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : isEol ? (
                        <AlertOctagon className="w-4 h-4" />
                      ) : (
                        <Clock className="w-4 h-4" />
                      )}
                      <span>{isThai ? item.statusTh : item.statusEn}</span>
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center text-[#64748B] dark:text-slate-400 text-sm">
                {isThai ? `ไม่พบข้อมูลสำหรับ "${searchQuery}"` : `No models matching "${searchQuery}"`}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
