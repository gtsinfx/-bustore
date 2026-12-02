import React from 'react';
import { Language } from '../types';
import { WorkspaceTab } from './Navbar';

interface FooterProps {
  language: Language;
  onTabChange: (tab: WorkspaceTab) => void;
}

export const Footer: React.FC<FooterProps> = ({ language, onTabChange }) => {
  const isThai = language === 'th';

  return (
    <footer className="bg-[#F4F6F9] dark:bg-[#181C22] border-t-2 border-t-[#1877F2]/30 border-b-4 border-b-[#1877F2] text-[#475569] dark:text-slate-300 py-10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-[#E2E8F0] dark:border-slate-700/80">
          <div>
            <div className="flex items-center gap-2.5 text-[#1E242B] dark:text-slate-100 font-extrabold text-base mb-1.5">
              <div className="w-7 h-7 rounded-lg bg-white dark:bg-[#121519] border border-[#136F9D]/40 dark:border-[#38BDF8]/40 p-0.5 flex items-center justify-center">
                <img
                  src="/assets/aistudio/received_28584626341216518_9c48fc9f.jpeg"
                  alt="Bu Store Logo"
                  className="w-full h-full object-contain rounded-md"
                  referrerPolicy="no-referrer"
                />
              </div>
              <span>Bu Store</span>
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-md">
              {isThai
                ? 'แพลตฟอร์มตรวจสอบนโยบายแอพล้าหลัง พฤติกรรมอำพรางผู้ใช้ เช็คสถานะอัปเดตตามยี่ห้อหลัก และชุมชนนักพัฒนา Android 2.6+'
                : 'Bu Store Android policy transparency auditor, brand-first update tracker, and g.dev-style developer community.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#475569] dark:text-slate-300">
            <button
              type="button"
              onClick={() => onTabChange('overview')}
              className="hover:text-[#136F9D] dark:hover:text-[#38BDF8] transition-colors"
            >
              {isThai ? 'หน้าหลัก & ยี่ห้อ' : 'Overview & Brands'}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('security')}
              className="hover:text-[#136F9D] dark:hover:text-[#38BDF8] transition-colors"
            >
              {isThai ? 'ตรวจนโยบาย & สแกน' : 'Policy & Security'}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('updates')}
              className="hover:text-[#136F9D] dark:hover:text-[#38BDF8] transition-colors"
            >
              {isThai ? 'อัปเดต & แบตเตอรี่' : 'Updates & Battery'}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('community')}
              className="hover:text-[#136F9D] dark:hover:text-[#38BDF8] transition-colors"
            >
              {isThai ? 'ชุมชน g.dev/' : 'Community g.dev/'}
            </button>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B] dark:text-slate-400">
          <div>
            {isThai
              ? 'Android เป็นเครื่องหมายการค้าของ Google LLC · เชื่อมต่อความปลอดภัยผ่าน Firebase'
              : 'Android is a trademark of Google LLC · Secured with Firebase Authentication & Cloud Firestore'}
          </div>
          <div>© 2026 Bu Store · All Rights Reserved</div>
        </div>
      </div>
    </footer>
  );
};
