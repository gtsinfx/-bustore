import React, { useEffect } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';

interface BrandSplashIntroProps {
  onDismiss: () => void;
}

export const BrandSplashIntro: React.FC<BrandSplashIntroProps> = ({ onDismiss }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss();
    }, 3500);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div
      className="fixed inset-0 z-50 bg-white dark:bg-[#121519] flex flex-col items-center justify-between select-none border-x-4 border-[#1877F2]"
      role="dialog"
      aria-label="Bu Store Welcome Screen"
    >
      {/* Top Facebook Blue Perimeter Bar */}
      <div className="w-full h-1.5 bg-[#1877F2]" />

      {/* Centered Google-style Card with Facebook Blue Border & Original #136F9D Logo Accent */}
      <div className="px-6 w-full flex justify-center">
        <div className="w-full max-w-md bg-white dark:bg-[#1A1F26] border-2 border-[#1877F2] rounded-3xl p-8 sm:p-10 shadow-lg flex flex-col items-center text-center animate-splash-logo">
          <div className="text-[11px] font-bold tracking-wider uppercase text-[#136F9D] dark:text-[#38BDF8] mb-5">
            Bu Store · Android Policy &amp; Community Hub
          </div>

          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-white border-2 border-[#136F9D]/30 shadow-sm p-3 flex items-center justify-center mb-6">
            <img
              src="/assets/aistudio/received_28584626341216518_9c48fc9f.jpeg"
              alt="Bu Store Logo"
              className="w-full h-full object-contain rounded-2xl"
              referrerPolicy="no-referrer"
            />
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#1E242B] dark:text-slate-100">
            Bu Store
          </h1>

          <p className="mt-2.5 text-sm font-medium text-[#475569] dark:text-slate-300">
            Trusted Policy Guard, Brand Status &amp; g.dev/ Team Hub
          </p>

          {/* Original Bu Store Ocean Blue (#136F9D) 3.5s Progress Track */}
          <div className="mt-7 w-full max-w-[220px] h-1.5 bg-[#E2E8F0] dark:bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full bg-[#136F9D] dark:bg-[#2B92C4] rounded-full animate-splash-progress" />
          </div>

          <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8]">
            <ShieldCheck className="w-4 h-4" />
            <span>Initializing Bu Store Workspace</span>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className="mt-7 min-h-[42px] px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#136F9D] hover:bg-[#0E567A] rounded-xl transition-colors flex items-center gap-2"
          >
            <span>Enter Bu Store</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Facebook Blue Perimeter Bar */}
      <div className="w-full h-1.5 bg-[#1877F2]" />
    </div>
  );
};
