import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Download,
  CheckCircle2,
  RotateCw,
  AlertTriangle,
  HardDrive,
  Battery,
  Wifi,
  Sparkles,
  Shield,
  FileCheck,
  Play,
  Pause,
} from 'lucide-react';
import { DeviceProfile, UpdatePackage, Language } from '../types';

interface OtaSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  device: DeviceProfile;
  updatePackage: UpdatePackage;
  onCompleteUpdate: (newAndroidVer: number, newUiVer: string, newBuild: string, newPatch: string) => void;
  language: Language;
}

type OtaStage = 'readiness' | 'downloading' | 'verifying' | 'installing' | 'rebooting' | 'completed';

export const OtaSimulatorModal: React.FC<OtaSimulatorModalProps> = ({
  isOpen,
  onClose,
  device,
  updatePackage,
  onCompleteUpdate,
  language,
}) => {
  const isThai = language === 'th';
  const [stage, setStage] = useState<OtaStage>('readiness');
  const [progress, setProgress] = useState(0);
  const [downloadSpeed, setDownloadSpeed] = useState(32.4);
  const [isPaused, setIsPaused] = useState(false);
  const [installedAppCount, setInstalledAppCount] = useState(0);
  const totalAppsToOptimize = 74;

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStage('readiness');
      setProgress(0);
      setIsPaused(false);
      setInstalledAppCount(0);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
  }, [isOpen]);

  useEffect(() => {
    if (stage === 'downloading' && !isPaused) {
      timerRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(timerRef.current!);
            setStage('verifying');
            return 100;
          }
          setDownloadSpeed(Number((26 + Math.random() * 18).toFixed(1)));
          return prev + 4;
        });
      }, 100);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stage, isPaused]);

  useEffect(() => {
    if (stage === 'verifying') {
      setProgress(0);
      timerRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(timerRef.current!);
            setStage('installing');
            return 100;
          }
          return prev + 6;
        });
      }, 70);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stage]);

  useEffect(() => {
    if (stage === 'installing') {
      setProgress(0);
      timerRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(timerRef.current!);
            setStage('rebooting');
            return 100;
          }
          setInstalledAppCount(Math.floor((prev / 100) * totalAppsToOptimize));
          return prev + 2.5;
        });
      }, 90);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stage]);

  useEffect(() => {
    if (stage === 'rebooting') {
      setProgress(0);
      timerRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(timerRef.current!);
            setStage('completed');
            onCompleteUpdate(
              updatePackage.targetAndroidVer,
              updatePackage.targetUiVer,
              updatePackage.buildNumber,
              updatePackage.securityPatchDate
            );
            return 100;
          }
          return prev + 4;
        });
      }, 90);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stage]);

  if (!isOpen) return null;

  const downloadedGb = (((progress / 100) * updatePackage.sizeBytes) / (1024 * 1024 * 1024)).toFixed(2);
  const totalGb = (updatePackage.sizeBytes / (1024 * 1024 * 1024)).toFixed(2);
  const isBatteryReady = device.batteryLevel >= updatePackage.minBatteryPercent || device.isCharging;
  const isStorageReady = device.storageFreeGb >= updatePackage.minFreeSpaceGb;
  const isAllReady = isBatteryReady && isStorageReady;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E242B]/60 dark:bg-black/75 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#1E242B] border-2 border-[#1877F2]/60 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-700/80 bg-[#F4F6F9] dark:bg-[#181C22]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EBF5FA] dark:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8] flex items-center justify-center">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1E242B] dark:text-slate-100">
                {isThai ? 'จำลองการติดตั้ง OTA' : 'OTA Update Simulator'}
              </h3>
              <div className="text-xs text-[#64748B] dark:text-slate-400 font-mono">
                {device.brand} · {updatePackage.buildNumber}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#64748B] dark:text-slate-400 hover:text-[#1E242B] dark:hover:text-white rounded-xl hover:bg-white dark:hover:bg-[#242B34] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {stage === 'readiness' && (
            <div className="space-y-5">
              <div className="p-4 bg-[#F4F6F9] dark:bg-[#181C22] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                    {isThai ? 'ตรวจสอบความพร้อมก่อนเริ่ม' : 'Pre-installation Verification'}
                  </h4>
                  <span className={`text-xs font-bold ${isAllReady ? 'text-[#15803D] dark:text-emerald-400' : 'text-[#B45309] dark:text-amber-400'}`}>
                    {isAllReady ? (isThai ? 'พร้อมติดตั้ง' : 'Ready') : (isThai ? 'ตรวจสอบเงื่อนไข' : 'Check Needed')}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-white dark:bg-[#1E242B] rounded-xl border border-[#E2E8F0] dark:border-slate-700/80">
                  <div className="flex items-center gap-3">
                    <Battery className="w-5 h-5 text-[#136F9D] dark:text-[#38BDF8]" />
                    <div>
                      <div className="text-sm font-semibold text-[#1E242B] dark:text-slate-100">{isThai ? 'แบตเตอรี่' : 'Battery'}</div>
                      <div className="text-xs text-[#475569] dark:text-slate-300">
                        {isThai ? `ขั้นต่ำ ${updatePackage.minBatteryPercent}% (ปัจจุบัน ${device.batteryLevel}%)` : `Min ${updatePackage.minBatteryPercent}% (Now ${device.batteryLevel}%)`}
                      </div>
                    </div>
                  </div>
                  {isBatteryReady ? <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-emerald-400" /> : <AlertTriangle className="w-5 h-5 text-[#B45309] dark:text-amber-400" />}
                </div>

                <div className="flex items-center justify-between p-3 bg-white dark:bg-[#1E242B] rounded-xl border border-[#E2E8F0] dark:border-slate-700/80">
                  <div className="flex items-center gap-3">
                    <HardDrive className="w-5 h-5 text-[#136F9D] dark:text-[#38BDF8]" />
                    <div>
                      <div className="text-sm font-semibold text-[#1E242B] dark:text-slate-100">{isThai ? 'พื้นที่ว่าง' : 'Storage'}</div>
                      <div className="text-xs text-[#475569] dark:text-slate-300">
                        {isThai ? `ขั้นต่ำ ${updatePackage.minFreeSpaceGb} GB (มี ${device.storageFreeGb} GB)` : `Min ${updatePackage.minFreeSpaceGb} GB (Now ${device.storageFreeGb} GB)`}
                      </div>
                    </div>
                  </div>
                  {isStorageReady ? <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-emerald-400" /> : <AlertTriangle className="w-5 h-5 text-[#B45309] dark:text-amber-400" />}
                </div>

                <div className="flex items-center justify-between p-3 bg-white dark:bg-[#1E242B] rounded-xl border border-[#E2E8F0] dark:border-slate-700/80">
                  <div className="flex items-center gap-3">
                    <Wifi className="w-5 h-5 text-[#136F9D] dark:text-[#38BDF8]" />
                    <div>
                      <div className="text-sm font-semibold text-[#1E242B] dark:text-slate-100">{isThai ? 'เครือข่าย' : 'Network'}</div>
                      <div className="text-xs text-[#475569] dark:text-slate-300">{device.isWifi ? 'Wi-Fi Connected' : 'Cellular Data'}</div>
                    </div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-emerald-400" />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStage('downloading')}
                disabled={!isAllReady}
                className="w-full min-h-[46px] py-3 bg-[#136F9D] hover:bg-[#0E567A] dark:bg-[#1E82B3] dark:hover:bg-[#136F9D] disabled:opacity-50 text-white font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>{isThai ? 'เริ่มดาวน์โหลดและติดตั้ง OTA' : 'Start OTA Download & Install'}</span>
              </button>
            </div>
          )}

          {stage === 'downloading' && (
            <div className="py-8 text-center space-y-5">
              <div className="inline-flex p-4 rounded-full bg-[#EBF5FA] dark:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8]">
                <Download className="w-8 h-8" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-[#1E242B] dark:text-slate-100">
                  {isThai ? 'กำลังดาวน์โหลดแพ็กเกจ OTA...' : 'Downloading OTA Package...'}
                </h4>
                <div className="text-xs text-[#475569] dark:text-slate-300 mt-1 font-mono tabular-nums">
                  {downloadedGb} GB / {totalGb} GB · {downloadSpeed} MB/s
                </div>
              </div>
              <div className="max-w-md mx-auto">
                <div className="w-full bg-[#E2E8F0] dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                  <div className="h-full bg-[#136F9D] dark:bg-[#38BDF8] rounded-full transition-all duration-150" style={{ width: `${Math.min(progress, 100)}%` }} />
                </div>
                <div className="text-xs text-[#64748B] dark:text-slate-400 mt-2 font-mono tabular-nums">{Math.round(progress)}%</div>
              </div>
              <button
                type="button"
                onClick={() => setIsPaused(!isPaused)}
                className="px-4 py-2 bg-[#F4F6F9] dark:bg-[#181C22] hover:bg-[#EBEEF3] dark:hover:bg-[#242B34] text-[#1E242B] dark:text-slate-100 text-xs font-semibold rounded-xl border border-[#E2E8F0] dark:border-slate-700 inline-flex items-center gap-2"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{isPaused ? (isThai ? 'ดาวน์โหลดต่อ' : 'Resume') : (isThai ? 'พักชั่วคราว' : 'Pause')}</span>
              </button>
            </div>
          )}

          {stage === 'verifying' && (
            <div className="py-8 text-center space-y-5">
              <div className="inline-flex p-4 rounded-full bg-[#EBF5FA] dark:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8]">
                <FileCheck className="w-8 h-8" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-[#1E242B] dark:text-slate-100">
                  {isThai ? 'กำลังตรวจสอบลายเซ็น SHA-256...' : 'Verifying Package Integrity...'}
                </h4>
                <div className="text-xs text-[#475569] dark:text-slate-300 mt-1 font-mono">Checking RSA OEM Root Anchor</div>
              </div>
              <div className="max-w-md mx-auto">
                <div className="w-full bg-[#E2E8F0] dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                  <div className="h-full bg-[#136F9D] dark:bg-[#38BDF8] rounded-full transition-all duration-100" style={{ width: `${Math.min(progress, 100)}%` }} />
                </div>
              </div>
              <div className="p-3 bg-[#F4F6F9] dark:bg-[#181C22] rounded-xl border border-[#E2E8F0] dark:border-slate-700/80 max-w-md mx-auto flex items-center justify-center gap-2 text-xs text-[#475569] dark:text-slate-300">
                <Shield className="w-4 h-4 text-[#15803D] dark:text-emerald-400" />
                <span>{isThai ? 'ลายเซ็นดิจิทัลถูกต้อง 100%' : 'Signature Verified'}</span>
              </div>
            </div>
          )}

          {stage === 'installing' && (
            <div className="py-8 text-center space-y-5">
              <div className="inline-flex p-4 rounded-full bg-[#EBF5FA] dark:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8]">
                <RotateCw className="w-8 h-8 animate-spin" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-[#1E242B] dark:text-slate-100">
                  {isThai ? 'กำลังเขียนพาร์ทิชัน A/B เบื้องหลัง...' : 'Flashing A/B Partition in Background...'}
                </h4>
                <div className="text-xs text-[#136F9D] dark:text-[#38BDF8] mt-1 font-mono tabular-nums">
                  {isThai ? `ปรับแต่งแอพ ${installedAppCount}/${totalAppsToOptimize}` : `Optimizing apps ${installedAppCount}/${totalAppsToOptimize}`}
                </div>
              </div>
              <div className="max-w-md mx-auto">
                <div className="w-full bg-[#E2E8F0] dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                  <div className="h-full bg-[#136F9D] dark:bg-[#38BDF8] rounded-full transition-all duration-150" style={{ width: `${Math.min(progress, 100)}%` }} />
                </div>
              </div>
            </div>
          )}

          {stage === 'rebooting' && (
            <div className="py-10 text-center space-y-5 bg-[#F4F6F9] dark:bg-[#181C22] rounded-2xl p-6 border border-[#E2E8F0] dark:border-slate-700/80">
              <div className="w-16 h-16 rounded-full bg-[#EBF5FA] dark:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8] flex items-center justify-center mx-auto">
                <RotateCw className="w-8 h-8 animate-spin" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-[#1E242B] dark:text-slate-100 font-mono">
                  {isThai ? 'กำลังรีสตาร์ตสลับ Slot B...' : 'Rebooting into Slot B...'}
                </h4>
                <p className="text-xs text-[#475569] dark:text-slate-300 mt-1">{isThai ? 'กรุณารอสักครู่' : 'Do not power off'}</p>
              </div>
              <div className="max-w-xs mx-auto w-full bg-[#E2E8F0] dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                <div className="h-full bg-[#136F9D] dark:bg-[#38BDF8] rounded-full transition-all duration-150" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {stage === 'completed' && (
            <div className="py-6 text-center space-y-5">
              <div className="inline-flex p-4 rounded-full bg-[#F0FDF4] dark:bg-emerald-950/50 text-[#15803D] dark:text-emerald-400">
                <CheckCircle2 className="w-12 h-12" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#15803D] dark:text-emerald-400 uppercase tracking-wider">
                  {isThai ? 'อัปเดตสำเร็จแล้ว' : 'Update Completed'}
                </div>
                <h3 className="text-2xl font-extrabold text-[#1E242B] dark:text-slate-100 mt-1">
                  Android {updatePackage.targetAndroidVer} · {updatePackage.targetUiVer}
                </h3>
              </div>
              <div className="p-4 bg-[#F4F6F9] dark:bg-[#181C22] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl text-left">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1E242B] dark:text-slate-100 mb-2">
                  <Sparkles className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
                  <span>{isThai ? 'ฟีเจอร์ที่เปิดใช้งาน:' : 'Highlights Activated:'}</span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#475569] dark:text-slate-300">
                  {updatePackage.changelogCategories[0]?.itemsTh.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#136F9D] dark:text-[#38BDF8] font-bold">✓</span>
                      <span>{isThai ? item : updatePackage.changelogCategories[0]?.itemsEn[idx] || item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[44px] py-3 bg-[#136F9D] hover:bg-[#0E567A] dark:bg-[#1E82B3] dark:hover:bg-[#136F9D] text-white font-bold text-sm rounded-xl transition-colors"
              >
                {isThai ? 'เสร็จสิ้น' : 'Done'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
