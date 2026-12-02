import React, { useState } from 'react';
import { CheckSquare, Square, RefreshCw, Info } from 'lucide-react';
import { DeviceProfile, Language } from '../types';
import { PRE_UPDATE_CHECKLIST_TEMPLATE } from '../data/androidData';

interface PreUpdateChecklistProps {
  device: DeviceProfile;
  language: Language;
}

export const PreUpdateChecklist: React.FC<PreUpdateChecklistProps> = ({ device, language }) => {
  const isThai = language === 'th';

  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => ({
    'battery-check': device.batteryLevel >= 50 || device.isCharging,
    'wifi-check': device.isWifi,
    'storage-check': device.storageFreeGb >= 8.0,
    'cloud-backup': false,
    'pin-memorized': true,
    'app-updates': true,
  }));

  const toggleItem = (id: string) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const autoVerify = () => {
    setCheckedItems({
      'battery-check': device.batteryLevel >= 50 || device.isCharging,
      'wifi-check': device.isWifi,
      'storage-check': device.storageFreeGb >= 8.0,
      'cloud-backup': checkedItems['cloud-backup'] || false,
      'pin-memorized': true,
      'app-updates': true,
    });
  };

  const totalCount = PRE_UPDATE_CHECKLIST_TEMPLATE.length;
  const completedCount = Object.values(checkedItems).filter(Boolean).length;
  const percentage = Math.round((completedCount / totalCount) * 100);

  return (
    <section id="checklist" className="py-10 bg-[#F4F6F9] dark:bg-[#181C22] border-t border-[#E2E8F0] dark:border-slate-700/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#136F9D] dark:text-[#38BDF8] font-semibold mb-1">
              <span>Safety &amp; Data Security</span>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span>Pre-flight Verification</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E242B] dark:text-slate-100 tracking-tight">
              {isThai ? 'เช็กลิสต์ความปลอดภัยก่อนกดอัปเดต' : 'Pre-Update Safety Checklist'}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-1 max-w-2xl">
              {isThai
                ? 'ตรวจสอบความพร้อมทั้ง 6 ข้อเพื่อป้องกันข้อมูลสูญหายระหว่างการอัปเกรดระบบ'
                : 'Follow these 6 safety checks before starting any major Android update.'}
            </p>
          </div>

          <button
            type="button"
            onClick={autoVerify}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#1E242B] dark:text-slate-100 bg-white dark:bg-[#1E242B] hover:bg-[#EBEEF3] dark:hover:bg-[#242B34] rounded-xl border border-[#E2E8F0] dark:border-slate-700 transition-colors flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
            <span>{isThai ? 'ตรวจสอบจากสเปกอัตโนมัติ' : 'Auto-Audit Specs'}</span>
          </button>
        </div>

        <div className="bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-3xl p-6 mb-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-lg font-mono tabular-nums shrink-0 ${
                percentage === 100
                  ? 'bg-[#EBF5FA] dark:bg-[#152B39] border border-[#136F9D]/30 dark:border-[#38BDF8]/30 text-[#136F9D] dark:text-[#38BDF8]'
                  : 'bg-[#FFFBEB] dark:bg-amber-950/40 border border-[#FDE68A] dark:border-amber-800/60 text-[#B45309] dark:text-amber-300'
              }`}
            >
              {percentage}%
            </div>
            <div>
              <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                {percentage === 100
                  ? (isThai ? 'พร้อมสำหรับการอัปเดตระบบแล้ว!' : 'All Safety Checks Cleared!')
                  : (isThai
                      ? `เตรียมพร้อมแล้ว ${completedCount} จาก ${totalCount} ข้อ`
                      : `${completedCount} of ${totalCount} checks cleared`)}
              </div>
              <div className="text-xs text-[#475569] dark:text-slate-300 mt-0.5">
                {percentage === 100
                  ? (isThai ? 'เงื่อนไขแบตเตอรี่ พื้นที่ และความปลอดภัยครบถ้วน' : 'Hardware conditions meet staging thresholds.')
                  : (isThai ? 'แนะนำให้ตรวจสอบข้อที่เหลือ โดยเฉพาะการจำรหัส PIN' : 'Review unchecked items prior to flashing.')}
              </div>
            </div>
          </div>

          <div className="w-full sm:w-64">
            <div className="w-full bg-[#E2E8F0] dark:bg-slate-700 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 rounded-full ${
                  percentage === 100 ? 'bg-[#136F9D] dark:bg-[#38BDF8]' : 'bg-[#B45309] dark:bg-amber-400'
                }`}
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PRE_UPDATE_CHECKLIST_TEMPLATE.map((item) => {
            const isChecked = !!checkedItems[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className={`text-left p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                  isChecked
                    ? 'bg-white dark:bg-[#1E242B] border-[#136F9D] dark:border-[#38BDF8]'
                    : 'bg-white/70 dark:bg-[#1E242B]/70 border-[#E2E8F0] dark:border-slate-700/80 hover:border-[#CBD5E1] dark:hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3 className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                      {isThai ? item.titleTh : item.titleEn}
                    </h3>
                    <div className="shrink-0 mt-0.5">
                      {isChecked ? (
                        <CheckSquare className="w-5 h-5 text-[#136F9D] dark:text-[#38BDF8]" />
                      ) : (
                        <Square className="w-5 h-5 text-[#94A3B8] dark:text-slate-500" />
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                    {isThai ? item.descTh : item.descEn}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-700/80 flex items-center justify-between text-[11px]">
                  <span className={item.required ? 'text-[#B45309] dark:text-amber-400 font-semibold' : 'text-[#64748B] dark:text-slate-400'}>
                    {item.required ? (isThai ? 'จำเป็นอย่างยิ่ง' : 'Required') : (isThai ? 'แนะนำเพิ่มเติม' : 'Recommended')}
                  </span>
                  <span className={isChecked ? 'text-[#15803D] dark:text-emerald-400 font-semibold' : 'text-[#64748B] dark:text-slate-400'}>
                    {isChecked ? (isThai ? 'ตรวจสอบแล้ว' : 'Verified') : (isThai ? 'รอดำเนินการ' : 'Pending')}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-6 p-4 bg-[#FFFBEB] dark:bg-amber-950/35 border border-[#FDE68A] dark:border-amber-800/60 rounded-2xl flex items-start gap-3">
          <Info className="w-5 h-5 text-[#B45309] dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-[#78350F] dark:text-amber-200 leading-relaxed">
            <span className="font-bold">
              {isThai ? 'ข้อควรทราบเกี่ยวกับรหัส PIN: ' : 'Lockscreen Notice: '}
            </span>
            {isThai
              ? 'หลังเครื่องรีสตาร์ตจากการอัปเดต Android จะปิดสแกนนิ้ว/ใบหน้าชั่วคราว ต้องกรอกรหัส PIN หรือ Pattern เพื่อเข้าสู่ระบบครั้งแรก'
              : 'Android disables biometric unlock on first boot after an OS update; enter your PIN or password.'}
          </div>
        </div>
      </div>
    </section>
  );
};
