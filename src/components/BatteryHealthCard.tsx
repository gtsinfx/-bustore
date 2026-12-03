import React, { lazy, Suspense, useState } from 'react';
import {
  Battery,
  BatteryCharging,
  AlertTriangle,
  Zap,
  Thermometer,
  RotateCw,
  Sparkles,
  CheckCircle2,
  Cpu,
  Power,
  Download,
  Check,
} from 'lucide-react';
import { DeviceProfile, Language } from '../types';
import {
  calculateBatteryHealth,
  generateBatteryTelemetry24h,
  PRE_UPDATE_BATTERY_TIPS,
} from '../data/batteryHealthHelper';

const BatteryDischargeChart = lazy(() =>
  import('./BatteryDischargeChart').then((module) => ({ default: module.BatteryDischargeChart }))
);

interface BatteryHealthCardProps {
  device: DeviceProfile;
  onToggleCharging: () => void;
  language: Language;
  onNotify?: (msg: string) => void;
}

export const BatteryHealthCard: React.FC<BatteryHealthCardProps> = ({
  device,
  onToggleCharging,
  language,
  onNotify,
}) => {
  const isThai = language === 'th';
  const [isScanning, setIsScanning] = useState(false);
  const [scanOffset, setScanOffset] = useState(0);
  const [reportDownloaded, setReportDownloaded] = useState(false);

  const batteryData = calculateBatteryHealth(device);
  const displayHealth = Math.min(100, Math.max(70, batteryData.healthPercentage + scanOffset));
  const isReady = device.batteryLevel >= 50 || device.isCharging;

  const handleScanDiagnostics = () => {
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      setScanOffset((prev) => (prev === 0 ? 1 : 0));
    }, 1000);
  };

  const handleDownloadBatteryReport = () => {
    const telemetry24h = generateBatteryTelemetry24h(device);
    const levels = telemetry24h.map((p) => p.batteryLevel);
    const temps = telemetry24h.map((p) => p.temperature);
    const now = new Date();
    const dateStamp = now.toISOString().slice(0, 10);
    const safeBrand = device.brand.replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = `BuStore_Battery_Report_${safeBrand}_24h_${dateStamp}.json`;

    const reportPayload = {
      reportVersion: '1.0',
      generatedAt: now.toISOString(),
      windowHours: 24,
      device: {
        brand: device.brand,
        name: device.name,
        modelCode: device.modelCode,
        androidVersion: device.currentAndroidVer,
        uiVersion: device.currentUiVer,
      },
      healthSummary: {
        healthPercentage: displayHealth,
        condition: isThai ? batteryData.conditionTh : batteryData.conditionEn,
        designCapacityMah: batteryData.designCapacityMah,
        estimatedCurrentCapacityMah: batteryData.estimatedCurrentCapacityMah,
        cycleCount: batteryData.cycleCount,
        currentBatteryLevel: device.batteryLevel,
        isCharging: device.isCharging,
        temperatureCelsius: batteryData.temperatureCelsius,
        voltageVolts: batteryData.voltageVolts,
        chargingSpeedWatts: batteryData.chargingSpeedWatts,
        chargingProtocol: batteryData.chargingTech,
        isReadyForOtaUpdate: isReady,
      },
      telemetrySummary24h: {
        dataPointCount: telemetry24h.length,
        minBatteryLevel: Math.min(...levels),
        maxBatteryLevel: Math.max(...levels),
        avgBatteryLevel: Math.round(levels.reduce((sum, v) => sum + v, 0) / levels.length),
        avgTemperatureCelsius: Number(
          (temps.reduce((sum, v) => sum + v, 0) / temps.length).toFixed(1)
        ),
        peakTemperatureCelsius: Number(Math.max(...temps).toFixed(1)),
        chargingHoursCount: telemetry24h.filter((p) => p.state === 'charging').length,
        deepSleepHoursCount: telemetry24h.filter((p) => p.state === 'deep_sleep').length,
        screenOnHoursCount: telemetry24h.filter((p) => p.state === 'screen_on').length,
      },
      telemetry24h: telemetry24h.map((point) => ({
        hourIndex: point.hourIndex,
        timestamp: point.timestamp,
        timeLabel: point.timeLabel,
        batteryLevel: point.batteryLevel,
        temperatureCelsius: point.temperature,
        state: point.state,
        stateLabel: isThai ? point.stateLabelTh : point.stateLabelEn,
      })),
    };

    const blob = new Blob([JSON.stringify(reportPayload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    setReportDownloaded(true);
    setTimeout(() => setReportDownloaded(false), 2500);

    if (onNotify) {
      onNotify(
        isThai
          ? `ดาวน์โหลดรายงานแบตเตอรี่ 24 ชม. (${fileName}) เรียบร้อยแล้ว`
          : `Downloaded 24h battery telemetry report (${fileName})`
      );
    }
  };

  return (
    <section id="battery-health" className="py-10 bg-[#F4F6F9] dark:bg-[#181C22] border-t border-[#E2E8F0] dark:border-slate-700/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#136F9D] dark:text-[#38BDF8] font-semibold mb-1">
              <span>Hardware Telemetry</span>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span>Power Management</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E242B] dark:text-slate-100 tracking-tight">
              {isThai ? 'สถานะสุขภาพแบตเตอรี่ (Battery Health)' : 'Battery Health & Diagnostics'}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-1 max-w-2xl">
              {isThai
                ? 'ประเมินความจุจริง รอบการชาร์จ (Cycles) และความเสถียรของแรงดันไฟก่อนเริ่มติดตั้งอัปเดต OTA'
                : 'Estimates battery capacity, charge cycles, and thermal safety prior to OTA system flashing.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleCharging}
              className={`min-h-[42px] px-4 py-2 text-xs font-semibold rounded-xl border transition-all flex items-center gap-1.5 ${
                device.isCharging
                  ? 'bg-[#EBF5FA] dark:bg-[#152B39] border-[#136F9D] dark:border-[#38BDF8] text-[#136F9D] dark:text-[#38BDF8]'
                  : 'bg-white dark:bg-[#1E242B] hover:bg-[#EBEEF3] dark:hover:bg-[#242B34] border-[#E2E8F0] dark:border-slate-700 text-[#1E242B] dark:text-slate-100'
              }`}
            >
              {device.isCharging ? (
                <>
                  <BatteryCharging className="w-4 h-4 text-[#15803D] dark:text-emerald-400" />
                  <span>{isThai ? 'เสียบสายชาร์จอยู่' : 'Plugged In'}</span>
                </>
              ) : (
                <>
                  <Power className="w-4 h-4 text-[#475569] dark:text-slate-300" />
                  <span>{isThai ? 'จำลอง: เสียบชาร์จ' : 'Simulate: Plug In'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadBatteryReport}
              className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-white dark:bg-[#1E242B] hover:bg-[#EBF5FA] dark:hover:bg-[#152B39] text-[#136F9D] dark:text-[#38BDF8] border border-[#136F9D]/35 dark:border-[#38BDF8]/35 rounded-xl transition-colors flex items-center gap-1.5"
            >
              {reportDownloaded ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400" />
                  <span>{isThai ? 'บันทึก .JSON แล้ว' : 'Report Saved'}</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>{isThai ? 'ดาวน์โหลดรายงานแบตเตอรี่' : 'Download Battery Report'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleScanDiagnostics}
              disabled={isScanning}
              className="min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#136F9D] hover:bg-[#0E567A] dark:bg-[#1E82B3] dark:hover:bg-[#136F9D] rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-60"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              <span>{isScanning ? (isThai ? 'กำลังวินิจฉัย...' : 'Scanning...') : (isThai ? 'สแกนเซลล์แบต' : 'Scan Battery')}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch mb-8">
          <div className="lg:col-span-5 bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-3xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] dark:border-slate-700/80">
                <span className="text-xs font-bold text-[#64748B] dark:text-slate-400 uppercase tracking-wider font-mono">
                  {isThai ? 'สุขภาพความจุสูงสุด' : 'Maximum Capacity'}
                </span>
                <span className="text-xs font-semibold text-[#15803D] dark:text-emerald-400">
                  {isThai ? batteryData.conditionTh : batteryData.conditionEn}
                </span>
              </div>

              <div className="flex items-center gap-6 my-6">
                <div className="w-24 h-24 rounded-full bg-[#EBF5FA] dark:bg-[#152B39] border-4 border-[#136F9D] dark:border-[#38BDF8] flex items-center justify-center shrink-0">
                  <div className="text-center">
                    <span className="text-3xl font-black text-[#1E242B] dark:text-slate-100 font-mono tabular-nums leading-none">
                      {displayHealth}
                    </span>
                    <span className="text-xs text-[#136F9D] dark:text-[#38BDF8] font-bold block mt-0.5">%</span>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-[#475569] dark:text-slate-300">
                  <div>
                    <span>{isThai ? 'ความจุออกแบบ:' : 'Design Capacity:'}</span>{' '}
                    <span className="font-mono font-semibold text-[#1E242B] dark:text-slate-100 tabular-nums">
                      {batteryData.designCapacityMah} mAh
                    </span>
                  </div>
                  <div>
                    <span>{isThai ? 'ความจุปัจจุบัน:' : 'Estimated Now:'}</span>{' '}
                    <span className="font-mono font-semibold text-[#136F9D] dark:text-[#38BDF8] tabular-nums">
                      {batteryData.estimatedCurrentCapacityMah} mAh
                    </span>
                  </div>
                  <div>
                    <span>{isThai ? 'รอบการชาร์จ:' : 'Charge Cycles:'}</span>{' '}
                    <span className="font-mono font-semibold text-[#1E242B] dark:text-slate-100 tabular-nums">
                      {batteryData.cycleCount} {isThai ? 'รอบ' : 'cycles'}
                    </span>
                  </div>
                </div>
              </div>

              <div
                className={`p-4 rounded-2xl border flex items-start gap-3 ${
                  isReady
                    ? 'bg-[#F0FDF4] dark:bg-emerald-950/40 border-[#BBF7D0] dark:border-emerald-800/60 text-[#166534] dark:text-emerald-200'
                    : 'bg-[#FFFBEB] dark:bg-amber-950/40 border-[#FDE68A] dark:border-amber-800/60 text-[#92400E] dark:text-amber-200'
                }`}
              >
                {isReady ? (
                  <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-[#B45309] dark:text-amber-400 shrink-0 mt-0.5" />
                )}
                <div className="text-xs">
                  <div className="font-bold">
                    {isReady
                      ? (isThai ? 'พร้อมสำหรับการอัปเดตระบบ' : 'Optimal for System Update')
                      : (isThai ? 'ควรเสียบสายชาร์จก่อนอัปเดต' : 'Charger Recommended')}
                  </div>
                  <div className="mt-0.5 leading-relaxed">
                    {isThai ? batteryData.updateReadinessVerdictTh : batteryData.updateReadinessVerdictEn}
                  </div>
                </div>
              </div>
            </div>

            <div className="text-[11px] text-[#64748B] dark:text-slate-400 pt-4 mt-4 border-t border-[#E2E8F0] dark:border-slate-700/80">
              {isThai
                ? 'ประเมินจากโมเดล Lithium-ion degradation ร่วมกับข้อมูลรอบการชาร์จของยี่ห้อ'
                : 'Estimated from lithium-ion degradation metrics and OEM charging specifications.'}
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-3xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400 mb-2">
                  <span>{isThai ? 'ระดับพลังงานปัจจุบัน' : 'Current Level'}</span>
                  <Battery className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
                </div>
                <div className="text-3xl font-extrabold text-[#1E242B] dark:text-slate-100 font-mono tabular-nums">
                  {device.batteryLevel}%
                </div>
                <div className="text-xs text-[#475569] dark:text-slate-300 mt-1">
                  {device.isCharging
                    ? (isThai ? 'กำลังชาร์จไฟ (Connected)' : 'Charging Active')
                    : (isThai ? 'ใช้งานจากแบตเตอรี่' : 'Discharging')}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-700/80 text-xs text-[#475569] dark:text-slate-300">
                <span>{isThai ? 'มาตรฐานชาร์จ:' : 'Protocol:'}</span>{' '}
                <span className="font-semibold text-[#1E242B] dark:text-slate-100">{batteryData.chargingTech}</span>
              </div>
            </div>

            <div className="bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-3xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400 mb-2">
                  <span>{isThai ? 'อุณหภูมิแบตเตอรี่' : 'Temperature'}</span>
                  <Thermometer className="w-4 h-4 text-[#B45309] dark:text-amber-400" />
                </div>
                <div className="text-3xl font-extrabold text-[#1E242B] dark:text-slate-100 font-mono tabular-nums">
                  {batteryData.temperatureCelsius}°C
                </div>
                <div className="text-xs text-[#475569] dark:text-slate-300 mt-1">
                  {batteryData.temperatureCelsius < 36
                    ? (isThai ? 'อุณหภูมิปกติ ปลอดภัยต่อการอัปเดต' : 'Normal thermal range')
                    : (isThai ? 'เครื่องเริ่มอุ่น ควรถอดเคสออก' : 'Warm; remove thick case')}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-700/80 text-xs flex justify-between">
                <span className="text-[#64748B] dark:text-slate-400">{isThai ? 'ขีดจำกัดปลอดภัย:' : 'Thermal Limit:'}</span>
                <span className="font-mono font-semibold text-[#15803D] dark:text-emerald-400">&lt; 40.0°C</span>
              </div>
            </div>

            <div className="bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-3xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400 mb-2">
                  <span>{isThai ? 'แรงดันไฟฟ้า (Voltage)' : 'Cell Voltage'}</span>
                  <Zap className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
                </div>
                <div className="text-3xl font-extrabold text-[#1E242B] dark:text-slate-100 font-mono tabular-nums">
                  {batteryData.voltageVolts} V
                </div>
                <div className="text-xs text-[#475569] dark:text-slate-300 mt-1">
                  {isThai ? 'แรงดันไฟเสถียร ไม่มีความเสี่ยงไฟตก' : 'Stable cell voltage'}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-700/80 text-xs flex justify-between">
                <span className="text-[#64748B] dark:text-slate-400">{isThai ? 'ช่วงมาตรฐาน:' : 'Nominal:'}</span>
                <span className="font-mono font-semibold text-[#1E242B] dark:text-slate-100">3.7V - 4.4V</span>
              </div>
            </div>

            <div className="bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-3xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400 mb-2">
                  <span>{isThai ? 'กำลังไฟชาร์จเข้า' : 'Input Power'}</span>
                  <Cpu className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
                </div>
                <div className="text-3xl font-extrabold text-[#1E242B] dark:text-slate-100 font-mono tabular-nums">
                  {batteryData.chargingSpeedWatts} W
                </div>
                <div className="text-xs text-[#475569] dark:text-slate-300 mt-1">
                  {device.isCharging
                    ? (isThai ? 'จ่ายไฟอัจฉริยะตามระดับแบต' : 'Adaptive USB-PD negotiation')
                    : (isThai ? 'ไม่ได้เชื่อมต่อสายชาร์จ' : 'Unplugged')}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-700/80 text-xs flex justify-between">
                <span className="text-[#64748B] dark:text-slate-400">{isThai ? 'พอร์ตชาร์จ:' : 'Charger Port:'}</span>
                <span className={device.isCharging ? 'text-[#15803D] dark:text-emerald-400 font-semibold' : 'text-[#64748B] dark:text-slate-400'}>
                  {device.isCharging ? 'USB-C Connected' : 'Unplugged'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* D3 24h Discharge Chart */}
        <Suspense
          fallback={
            <div className="flex min-h-64 items-center justify-center text-sm text-slate-500" role="status">
              Loading battery chart...
            </div>
          }
        >
          <BatteryDischargeChart device={device} language={language} />
        </Suspense>

        {/* Pre-Update Battery Tips */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
            <h3 className="text-base font-bold text-[#1E242B] dark:text-slate-100">
              {isThai
                ? 'คำแนะนำถนอมแบตเตอรี่ก่อนอัปเดตระบบ'
                : 'Battery Optimization Tips Prior to Updates'}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {PRE_UPDATE_BATTERY_TIPS.map((tip) => (
              <div
                key={tip.id}
                className="bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="mb-2">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider ${
                        tip.importance === 'critical'
                          ? 'text-[#B91C1C] dark:text-red-400'
                          : tip.importance === 'recommended'
                          ? 'text-[#B45309] dark:text-amber-400'
                          : 'text-[#136F9D] dark:text-[#38BDF8]'
                      }`}
                    >
                      {tip.importance === 'critical'
                        ? (isThai ? 'สำคัญยิ่ง' : 'Critical')
                        : tip.importance === 'recommended'
                        ? (isThai ? 'แนะนำ' : 'Recommended')
                        : (isThai ? 'หลังอัปเดต' : 'Post-Update')}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[#1E242B] dark:text-slate-100 leading-snug">
                    {isThai ? tip.titleTh : tip.titleEn}
                  </h4>
                  <p className="text-xs text-[#475569] dark:text-slate-300 mt-2 leading-relaxed">
                    {isThai ? tip.descTh : tip.descEn}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
