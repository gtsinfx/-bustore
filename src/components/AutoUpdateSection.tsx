import React, { useEffect, useRef, useState } from 'react';
import {
  Zap,
  Moon,
  Wifi,
  BatteryCharging,
  Clock,
  Play,
  Settings,
  BellRing,
  RotateCw,
} from 'lucide-react';
import { AutoUpdateConfig, DeviceProfile, Language } from '../types';

interface AutoUpdateSectionProps {
  device: DeviceProfile;
  config: AutoUpdateConfig;
  onUpdateConfig: (newConfig: Partial<AutoUpdateConfig>) => void;
  language: Language;
}

export const AutoUpdateSection: React.FC<AutoUpdateSectionProps> = ({
  device,
  config,
  onUpdateConfig,
  language,
}) => {
  const isThai = language === 'th';
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationLogs, setSimulationLogs] = useState<string[]>([]);
  const simIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (simIntervalRef.current) {
        clearInterval(simIntervalRef.current);
      }
    };
  }, []);

  const toggleEnabled = () => {
    onUpdateConfig({ enabled: !config.enabled });
  };

  const runBackgroundSimulation = () => {
    if (simIntervalRef.current) {
      clearInterval(simIntervalRef.current);
    }
    setIsSimulating(true);
    setSimulationLogs([]);

    const steps = isThai
      ? [
          `[02:15:00] เริ่มต้น JobScheduler สำหรับยี่ห้อ ${device.brand}`,
          '[02:15:01] ตรวจเงื่อนไข: Wi-Fi (ผ่าน) · แบตเตอรี่ >= 50% (ผ่าน) · หน้าจอดับ (ผ่าน)',
          '[02:15:03] ตรวจสอบแพ็กเกจ OTA & ลายเซ็นดิจิทัลผู้ผลิตสำเร็จ',
          '[02:15:06] ดาวน์โหลดแพ็กเกจแบบเงียบในเบื้องหลัง',
          '[02:15:10] ยืนยัน SHA-256 และความถูกต้องของพาร์ทิชัน Slot B 100%',
          '[02:15:14] เสร็จสมบูรณ์! พร้อมสลับบูตอัตโนมัติในรอบบำรุงรักษา 03:00 น.',
        ]
      : [
          `[02:15:00] Triggering JobScheduler for ${device.brand} profile`,
          '[02:15:01] Hardware constraints: Wi-Fi (PASS) · Battery >= 50% (PASS) · Idle (PASS)',
          '[02:15:03] Verified OEM OTA CDN signature',
          '[02:15:06] Streaming delta OTA blocks quietly in background',
          '[02:15:10] SHA-256 and Slot B A/B partition integrity verified 100%',
          '[02:15:14] Complete! Scheduled seamless reboot for 03:00 AM window.',
        ];

    let current = 0;
    simIntervalRef.current = setInterval(() => {
      if (current < steps.length) {
        const nextStepText = steps[current];
        setSimulationLogs((prev) => [...prev, nextStepText]);
        current++;
      } else {
        if (simIntervalRef.current) {
          clearInterval(simIntervalRef.current);
          simIntervalRef.current = null;
        }
        setIsSimulating(false);
        onUpdateConfig({ backgroundStatus: 'ready_to_reboot' });
      }
    }, 900);
  };

  return (
    <section id="auto-update" className="py-10 bg-white dark:bg-[#121519] border-t border-[#E2E8F0] dark:border-slate-700/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#136F9D] dark:text-[#38BDF8] font-semibold mb-1">
              <span>Smart System Automation</span>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span>Background OTA Engine</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E242B] dark:text-slate-100 tracking-tight">
              {isThai ? 'ระบบอัปเดตอัตโนมัติในเบื้องหลัง' : 'Automatic Background Update Engine'}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-1 max-w-2xl">
              {isThai
                ? 'ตั้งค่าการตรวจสอบและติดตั้งแพ็กเกจความปลอดภัยช่วงกลางคืนอย่างโปร่งใสด้วยสวิตช์ควบคุมแบบเรียบง่าย'
                : 'Configure transparent overnight OTA checks and seamless A/B staging policies.'}
            </p>
          </div>

          <div className="flex items-center gap-3 p-2.5 px-4 bg-[#F4F6F9] dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl">
            <span className="text-xs font-semibold text-[#1E242B] dark:text-slate-100">
              {config.enabled
                ? (isThai ? 'เปิดอัปเดตอัตโนมัติ' : 'Auto-Update ON')
                : (isThai ? 'ปิดอยู่' : 'Auto-Update OFF')}
            </span>
            <button
              type="button"
              onClick={toggleEnabled}
              role="switch"
              aria-checked={config.enabled}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                config.enabled ? 'bg-[#136F9D] dark:bg-[#2B92C4]' : 'bg-[#CBD5E1] dark:bg-slate-600'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ${
                  config.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-[#F4F6F9] dark:bg-[#181C22] border border-[#E2E8F0] dark:border-slate-700/80 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-slate-700/80">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
                <h3 className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                  {isThai ? 'เงื่อนไขการทำงานเบื้องหลัง' : 'Execution Constraints'}
                </h3>
              </div>
              <span className={`text-xs font-mono font-semibold ${config.enabled ? 'text-[#136F9D] dark:text-[#38BDF8]' : 'text-[#64748B] dark:text-slate-400'}`}>
                {config.enabled ? (isThai ? 'พร้อมทำงาน' : 'Active') : (isThai ? 'ไม่ได้เปิด' : 'Inactive')}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 p-4 bg-white dark:bg-[#1E242B] rounded-2xl border border-[#E2E8F0] dark:border-slate-700/80">
              <div className="flex items-start gap-3">
                <Wifi className="w-5 h-5 text-[#136F9D] dark:text-[#38BDF8] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs sm:text-sm font-bold text-[#1E242B] dark:text-slate-100">
                    {isThai ? 'ดาวน์โหลดผ่าน Wi-Fi เท่านั้น' : 'Download via Wi-Fi Only'}
                  </div>
                  <div className="text-xs text-[#475569] dark:text-slate-300 mt-0.5">
                    {isThai
                      ? 'ป้องกันการใช้เน็ตมือถือโดยไม่จำเป็นสำหรับไฟล์ขนาด 1.5 - 4 GB'
                      : 'Prevents cellular data usage for multi-gigabyte OTA payloads.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.wifiOnly}
                disabled={!config.enabled}
                onClick={() => onUpdateConfig({ wifiOnly: !config.wifiOnly })}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors disabled:opacity-50 ${
                  config.wifiOnly ? 'bg-[#136F9D] dark:bg-[#2B92C4]' : 'bg-[#CBD5E1] dark:bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                    config.wifiOnly ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 p-4 bg-white dark:bg-[#1E242B] rounded-2xl border border-[#E2E8F0] dark:border-slate-700/80">
              <div className="flex items-start gap-3">
                <Moon className="w-5 h-5 text-[#136F9D] dark:text-[#38BDF8] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs sm:text-sm font-bold text-[#1E242B] dark:text-slate-100">
                    {isThai ? 'ติดตั้งช่วงเวลากลางคืน (02:00 - 05:00 น.)' : 'Overnight Idle Maintenance'}
                  </div>
                  <div className="text-xs text-[#475569] dark:text-slate-300 mt-0.5">
                    {isThai
                      ? 'ทำงานเฉพาะตอนหน้าจอดับและไม่ได้ใช้งานเครื่อง'
                      : 'Runs strictly while display is off and device is idle.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.idleOnly}
                disabled={!config.enabled}
                onClick={() => onUpdateConfig({ idleOnly: !config.idleOnly })}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors disabled:opacity-50 ${
                  config.idleOnly ? 'bg-[#136F9D] dark:bg-[#2B92C4]' : 'bg-[#CBD5E1] dark:bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                    config.idleOnly ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 p-4 bg-white dark:bg-[#1E242B] rounded-2xl border border-[#E2E8F0] dark:border-slate-700/80">
              <div className="flex items-start gap-3">
                <BatteryCharging className="w-5 h-5 text-[#15803D] dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs sm:text-sm font-bold text-[#1E242B] dark:text-slate-100">
                    {isThai ? 'เกณฑ์แบตเตอรี่ปลอดภัย (≥ 50%)' : 'Battery Threshold Safeguard'}
                  </div>
                  <div className="text-xs text-[#475569] dark:text-slate-300 mt-0.5">
                    {isThai
                      ? 'ยกเลิกทันทีหากแบตเตอรี่ต่ำกว่าเกณฑ์เพื่อป้องกันเครื่องดับกลางคัน'
                      : 'Aborts flashing if charge drops below safe level.'}
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-[#136F9D] dark:text-[#38BDF8]">≥ 50%</span>
            </div>

            <div className="p-4 bg-white dark:bg-[#1E242B] rounded-2xl border border-[#E2E8F0] dark:border-slate-700/80">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#1E242B] dark:text-slate-100">
                  <Clock className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
                  <span>{isThai ? 'รอบตรวจสอบเบื้องหลัง' : 'Poll Interval'}</span>
                </div>
                <span className="text-xs text-[#64748B] dark:text-slate-400 font-mono">
                  {isThai ? `ทุก ${config.checkIntervalHours} ชม.` : `Every ${config.checkIntervalHours}h`}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[6, 12, 24].map((hours) => (
                  <button
                    key={hours}
                    type="button"
                    disabled={!config.enabled}
                    onClick={() => onUpdateConfig({ checkIntervalHours: hours })}
                    className={`py-2 text-xs font-semibold rounded-xl transition-colors border ${
                      config.checkIntervalHours === hours && config.enabled
                        ? 'bg-[#EBF5FA] dark:bg-[#152B39] border-[#136F9D] dark:border-[#38BDF8] text-[#136F9D] dark:text-[#38BDF8]'
                        : 'bg-[#F4F6F9] dark:bg-[#181C22] border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 disabled:opacity-50'
                    }`}
                  >
                    {isThai ? `ทุก ${hours} ชม.` : `${hours} Hours`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-3 bg-white dark:bg-[#1E242B] rounded-xl border border-[#E2E8F0] dark:border-slate-700/80 text-xs text-[#475569] dark:text-slate-300">
              <BellRing className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8] shrink-0" />
              <span>
                {isThai
                  ? 'แจ้งเตือนแบบเงียบเมื่อพาร์ทิชัน A/B พร้อมสลับบูต'
                  : 'Silent notification fires once Slot B is staged.'}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F4F6F9] dark:bg-[#181C22] border border-[#E2E8F0] dark:border-slate-700/80 rounded-3xl p-6 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-slate-700/80">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
                  <h3 className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                    {isThai ? 'จำลองการทำงานเบื้องหลัง' : 'Background Daemon Simulator'}
                  </h3>
                </div>
                {isSimulating && <RotateCw className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8] animate-spin" />}
              </div>

              <p className="text-xs text-[#475569] dark:text-slate-300 mt-3 leading-relaxed">
                {isThai
                  ? 'ทดสอบลำดับการตรวจสอบ Wi-Fi, แบตเตอรี่ และการเขียนลง A/B Seamless Partition แบบไม่รบกวนผู้ใช้'
                  : 'Preview overnight JobScheduler verification and Slot B image staging.'}
              </p>

              <div className="mt-4 p-4 bg-white dark:bg-[#121519] rounded-2xl border border-[#E2E8F0] dark:border-slate-700/80 font-mono text-[11px] min-h-[220px] max-h-[260px] overflow-y-auto space-y-1.5 text-[#1E242B] dark:text-slate-200">
                {simulationLogs.length === 0 ? (
                  <div className="text-[#64748B] dark:text-slate-400 flex flex-col items-center justify-center py-12 text-center">
                    <Moon className="w-6 h-6 mb-2 text-[#94A3B8] dark:text-slate-500" />
                    <span>{isThai ? 'กดปุ่มด้านล่างเพื่อจำลอง' : 'Press below to start simulation'}</span>
                  </div>
                ) : (
                  simulationLogs.map((log, i) => (
                    <div
                      key={i}
                      className={`leading-relaxed ${
                        log.includes('เสร็จ') || log.includes('Complete') || log.includes('ผ่าน') || log.includes('PASS')
                          ? 'text-[#15803D] dark:text-emerald-400 font-semibold'
                          : 'text-[#475569] dark:text-slate-300'
                      }`}
                    >
                      {log}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-[#E2E8F0] dark:border-slate-700/80">
              <button
                type="button"
                onClick={runBackgroundSimulation}
                disabled={isSimulating}
                className="w-full min-h-[44px] py-2.5 px-4 bg-[#136F9D] hover:bg-[#0E567A] dark:bg-[#1E82B3] dark:hover:bg-[#136F9D] disabled:opacity-50 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                {isSimulating ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin" />
                    <span>{isThai ? 'กำลังจำลอง...' : 'Simulating...'}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>{isThai ? 'ทดสอบรันอัปเดตอัตโนมัติ' : 'Test Background Auto-Update'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
