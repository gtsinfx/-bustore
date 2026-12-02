import React from 'react';
import { WifiOff } from 'lucide-react';
import { Language } from '../types';
import { useOnlineStatus } from '../hooks/usePWA';

export const OfflineIndicator: React.FC<{ language: Language }> = ({ language }) => {
  const isOnline = useOnlineStatus();
  const isThai = language === 'th';

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#1E242B] border-2 border-[#1877F2] px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>
        {isThai
          ? 'โหมดออฟไลน์ — กำลังใช้ข้อมูลแคชของ Bu Store'
          : 'Offline Mode — Cached Bu Store workspace active'}
      </span>
    </div>
  );
};
