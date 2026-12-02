import React, { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Download,
  FileCode2,
  Loader2,
  Smartphone,
  X,
} from 'lucide-react';
import { Language } from '../types';
import {
  DEV_GOOGLE_26_DOWNLOAD_PNG_NAME,
  DEV_GOOGLE_26_PROFILE_PNG,
  ProfileSubject,
  downloadDeveloperProfileToDevice,
} from '../utils/developerProfileAsset';

interface ProfilePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  subject: ProfileSubject;
  onNotify?: (msg: string) => void;
}

export const ProfilePreviewModal: React.FC<ProfilePreviewModalProps> = ({
  isOpen,
  onClose,
  language,
  subject,
  onNotify,
}) => {
  const isThai = language === 'th';
  const [downloadState, setDownloadState] = useState<'idle' | 'downloading' | 'saved' | 'error'>(
    'idle'
  );
  const [downloadedBytes, setDownloadedBytes] = useState<number>(0);
  const [lastFileName, setLastFileName] = useState<string>(DEV_GOOGLE_26_DOWNLOAD_PNG_NAME);
  const autoTriggeredRef = useRef<boolean>(false);

  const runDownload = async (format: 'png' | 'svg', notifyUser: boolean) => {
    setDownloadState('downloading');
    const result = await downloadDeveloperProfileToDevice(format);
    if (result.ok) {
      setDownloadState('saved');
      setLastFileName(result.fileName);
      setDownloadedBytes(result.byteSize);
      if (notifyUser && onNotify) {
        onNotify(
          isThai
            ? `บันทึกรูปโปรไฟล์ Developer Google 2.6 (${result.fileName}) ลงอุปกรณ์แล้ว`
            : `Saved Developer Google 2.6 profile (${result.fileName}) to your device`
        );
      }
    } else {
      setDownloadState('error');
    }
  };

  useEffect(() => {
    if (!isOpen) {
      autoTriggeredRef.current = false;
      setDownloadState('idle');
      return;
    }

    if (!autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      void runDownload('png', true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  const sizeKb = downloadedBytes > 0 ? Math.max(1, Math.round(downloadedBytes / 1024)) : 68;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E242B]/65 dark:bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-preview-title"
    >
      <div className="relative w-full max-w-md bg-white dark:bg-[#1E242B] border-2 border-[#1877F2] rounded-3xl overflow-hidden shadow-2xl flex flex-col">
        <div className="h-1.5 w-full bg-[#1877F2]" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-700/80 bg-[#F4F6F9] dark:bg-[#181C22]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#EBF5FA] dark:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
              <BadgeCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="profile-preview-title"
                className="text-sm sm:text-base font-bold text-[#1E242B] dark:text-slate-100 truncate"
              >
                {isThai ? 'รูปโปรไฟล์ Developer Google 2.6' : 'Developer Google 2.6 Profile'}
              </h3>
              <p className="text-[11px] font-mono text-[#64748B] dark:text-slate-400 truncate">
                @{subject.handle} · 1024×1024 PNG
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isThai ? 'ปิดหน้ารูปโปรไฟล์' : 'Close Profile Viewer'}
            className="p-2 text-[#64748B] dark:text-slate-400 hover:text-[#1E242B] dark:hover:text-white rounded-xl hover:bg-white dark:hover:bg-[#242B34] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-center">
          <div className="mx-auto w-56 h-56 sm:w-64 sm:h-64 rounded-3xl bg-[#F5F9F6] border-2 border-[#3DDC84] p-2 shadow-md flex items-center justify-center overflow-hidden">
            <img
              src={DEV_GOOGLE_26_PROFILE_PNG}
              alt="Authentic Developer Google 2.6 Profile Picture"
              className="w-full h-full object-contain rounded-2xl"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#136F9D] dark:text-[#38BDF8]">
              <BadgeCheck className="w-4 h-4 text-[#15803D] dark:text-[#3DDC84]" />
              <span>Android Developer News · Google 2.6 Authentic</span>
            </div>
            <div className="text-lg font-extrabold text-[#1E242B] dark:text-slate-100">
              {subject.displayName}
            </div>
            {subject.subtitle && (
              <div className="text-xs text-[#64748B] dark:text-slate-400">{subject.subtitle}</div>
            )}
          </div>

          {/* Automatic Device Download Status */}
          <div className="p-3.5 rounded-2xl bg-[#F4F6F9] dark:bg-[#181C22] border border-[#E2E8F0] dark:border-slate-700/80 text-left flex items-start gap-2.5">
            {downloadState === 'downloading' ? (
              <Loader2 className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8] animate-spin shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div className="text-xs leading-relaxed">
              <div className="font-bold text-[#1E242B] dark:text-slate-100 flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
                <span>
                  {downloadState === 'downloading'
                    ? isThai
                      ? 'กำลังโหลดรูปโปรไฟล์ลงอุปกรณ์ของคุณ...'
                      : 'Downloading profile image to your device...'
                    : downloadState === 'error'
                      ? isThai
                        ? 'แตะปุ่มด้านล่างเพื่อบันทึกรูปลงอุปกรณ์'
                        : 'Tap below to save profile image to device'
                      : isThai
                        ? 'โหลดลงอุปกรณ์เรียบร้อยแล้ว'
                        : 'Downloaded to your device'}
                </span>
              </div>
              <div className="font-mono text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5 break-all">
                {lastFileName} · ~{sizeKb} KB
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void runDownload('png', true)}
              className="min-h-[42px] px-3.5 py-2 bg-[#136F9D] hover:bg-[#0E567A] dark:bg-[#1E82B3] dark:hover:bg-[#136F9D] text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>{isThai ? 'โหลดซ้ำ (.PNG)' : 'Download PNG'}</span>
            </button>

            <button
              type="button"
              onClick={() => void runDownload('svg', true)}
              className="min-h-[42px] px-3.5 py-2 bg-[#F4F6F9] hover:bg-[#EBEEF3] dark:bg-[#181C22] dark:hover:bg-[#242B34] text-[#1E242B] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5"
            >
              <FileCode2 className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
              <span>{isThai ? 'บันทึก (.SVG)' : 'Save SVG'}</span>
            </button>
          </div>
        </div>

        <div className="h-1.5 w-full bg-[#1877F2]" />
      </div>
    </div>
  );
};
