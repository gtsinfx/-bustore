import React, { useState, useMemo } from 'react';
import * as d3 from 'd3';
import { TrendingDown, Clock, Zap, Moon, Activity, Sparkles } from 'lucide-react';
import { DeviceProfile, Language } from '../types';
import { BatteryHistoryPoint, generateBatteryTelemetry24h } from '../data/batteryHealthHelper';

interface BatteryDischargeChartProps {
  device: DeviceProfile;
  language: Language;
}

export const BatteryDischargeChart: React.FC<BatteryDischargeChartProps> = ({
  device,
  language,
}) => {
  const isThai = language === 'th';
  const [hoveredPoint, setHoveredPoint] = useState<BatteryHistoryPoint | null>(null);

  const historyData = useMemo<BatteryHistoryPoint[]>(
    () => generateBatteryTelemetry24h(device),
    [device]
  );

  const width = 800;
  const height = 240;
  const margin = { top: 25, right: 30, bottom: 40, left: 45 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const xScale = d3.scaleLinear().domain([0, 24]).range([0, innerWidth]);
  const yScale = d3.scaleLinear().domain([0, 100]).range([innerHeight, 0]);

  const lineGenerator = d3
    .line<BatteryHistoryPoint>()
    .x((d) => xScale(d.hourIndex))
    .y((d) => yScale(d.batteryLevel))
    .curve(d3.curveMonotoneX);

  const areaGenerator = d3
    .area<BatteryHistoryPoint>()
    .x((d) => xScale(d.hourIndex))
    .y0(innerHeight)
    .y1((d) => yScale(d.batteryLevel))
    .curve(d3.curveMonotoneX);

  const pathData = lineGenerator(historyData) || '';
  const areaData = areaGenerator(historyData) || '';
  const thresholdY = yScale(50);

  return (
    <div className="bg-white dark:bg-[#1E242B] border border-[#E2E8F0] dark:border-slate-700/80 rounded-3xl p-6 mb-8 transition-colors">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-slate-700/80">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#136F9D] dark:text-[#38BDF8] font-semibold mb-1">
            <Activity className="w-3.5 h-3.5" />
            <span>D3.js 24-Hour Telemetry</span>
            <span aria-hidden="true" className="text-[#94A3B8]">·</span>
            <span>Discharge Analytics</span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-[#1E242B] dark:text-slate-100 tracking-tight">
            {isThai
              ? 'กราฟรูปแบบการใช้พลังงานย้อนหลัง 24 ชั่วโมง'
              : '24-Hour Battery Discharge & Charge Pattern'}
          </h3>
          <p className="text-xs text-[#475569] dark:text-slate-300 mt-0.5">
            {isThai
              ? 'ติดตามอัตราการคายประจุและตรวจสอบระดับพลังงานเหนือเกณฑ์ปลอดภัย 50% ก่อนแฟลชระบบ'
              : 'Tracks 24h drain patterns and 50% safety headroom prior to OTA flashing.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#475569] dark:text-slate-300">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#136F9D] dark:bg-[#38BDF8]" />
            <span>{isThai ? 'ระดับพลังงาน' : 'Battery Level'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-b-2 border-dashed border-[#B45309] dark:border-amber-400" />
            <span className="text-[#B45309] dark:text-amber-400 font-medium">
              {isThai ? 'เกณฑ์ปลอดภัย (50%)' : 'Safety Line (50%)'}
            </span>
          </div>
        </div>
      </div>

      <div className="relative mt-4 w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible select-none">
          <defs>
            <linearGradient id="buStoreBatteryGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#136F9D" stopOpacity="0.24" />
              <stop offset="70%" stopColor="#136F9D" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#136F9D" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          <g transform={`translate(${margin.left},${margin.top})`}>
            {[0, 25, 50, 75, 100].map((val) => (
              <g key={val} transform={`translate(0, ${yScale(val)})`}>
                <line
                  x1={0}
                  x2={innerWidth}
                  stroke={val === 50 ? '#D97706' : 'rgba(148,163,184,0.35)'}
                  strokeDasharray={val === 50 ? '4 3' : '2 2'}
                  strokeOpacity={val === 50 ? 0.85 : 0.75}
                />
                <text
                  x={-10}
                  y={4}
                  fill={val === 50 ? '#D97706' : '#94A3B8'}
                  fontSize="10"
                  fontFamily="JetBrains Mono"
                  textAnchor="end"
                >
                  {val}%
                </text>
              </g>
            ))}

            <text
              x={innerWidth - 6}
              y={thresholdY - 6}
              fill="#D97706"
              fontSize="9.5"
              fontFamily="Prompt, sans-serif"
              textAnchor="end"
              fontWeight="600"
            >
              {isThai ? 'เกณฑ์ขั้นต่ำอัปเดต OTA (50%)' : 'OTA Min Safety Line (50%)'}
            </text>

            <path d={areaData} fill="url(#buStoreBatteryGrad)" />
            <path
              d={pathData}
              fill="none"
              stroke="#1E82B3"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {historyData.map((d, idx) => {
              const cx = xScale(d.hourIndex);
              const cy = yScale(d.batteryLevel);
              const isHovered = hoveredPoint?.hourIndex === d.hourIndex;
              const isLast = idx === historyData.length - 1;

              return (
                <g
                  key={idx}
                  onMouseEnter={() => setHoveredPoint(d)}
                  onMouseLeave={() => setHoveredPoint(null)}
                  className="cursor-pointer"
                >
                  <circle cx={cx} cy={cy} r="12" fill="transparent" />
                  {(isHovered || isLast || (d.state === 'charging' && idx % 3 === 0)) && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? 6 : isLast ? 5 : 3.5}
                      fill={d.batteryLevel < 50 ? '#D97706' : '#1E82B3'}
                      stroke="currentColor"
                      className="text-white dark:text-[#1E242B]"
                      strokeWidth="2"
                    />
                  )}
                </g>
              );
            })}

            {hoveredPoint && (
              <g transform={`translate(${xScale(hoveredPoint.hourIndex)}, 0)`} className="pointer-events-none">
                <line y1={0} y2={innerHeight} stroke="#1E82B3" strokeWidth="1.5" strokeDasharray="3 3" />
                <circle
                  cy={yScale(hoveredPoint.batteryLevel)}
                  r="6"
                  fill="#1E82B3"
                  stroke="currentColor"
                  className="text-white dark:text-[#1E242B]"
                  strokeWidth="2"
                />
              </g>
            )}

            {historyData
              .filter((_, idx) => idx % 4 === 0 || idx === historyData.length - 1)
              .map((d, i) => (
                <g key={i} transform={`translate(${xScale(d.hourIndex)}, ${innerHeight + 18})`}>
                  <text fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono" textAnchor="middle">
                    {d.timeLabel}
                  </text>
                </g>
              ))}
          </g>
        </svg>

        {hoveredPoint && (
          <div
            className="absolute z-20 pointer-events-none transform -translate-x-1/2 -translate-y-full bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-slate-700 rounded-xl px-3 py-2 shadow-lg text-xs"
            style={{
              left: `${((margin.left + xScale(hoveredPoint.hourIndex)) / width) * 100}%`,
              top: `${Math.max(8, ((margin.top + yScale(hoveredPoint.batteryLevel) - 10) / height) * 100)}%`,
            }}
          >
            <div className="flex items-center justify-between gap-3 text-[#64748B] dark:text-slate-400 font-mono text-[10px] pb-1 border-b border-[#E2E8F0] dark:border-slate-700">
              <span>{hoveredPoint.timeLabel}</span>
              <span className={hoveredPoint.batteryLevel < 50 ? 'text-[#B45309] dark:text-amber-400 font-bold' : 'text-[#136F9D] dark:text-[#38BDF8] font-bold'}>
                {hoveredPoint.batteryLevel}%
              </span>
            </div>
            <div className="mt-1 text-[#1E242B] dark:text-slate-100 font-semibold flex items-center gap-1.5">
              {hoveredPoint.state === 'charging' ? (
                <Zap className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400" />
              ) : hoveredPoint.state === 'deep_sleep' ? (
                <Moon className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
              ) : (
                <Activity className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
              )}
              <span>{isThai ? hoveredPoint.stateLabelTh : hoveredPoint.stateLabelEn}</span>
            </div>
            <div className="text-[10px] text-[#64748B] dark:text-slate-400 mt-0.5">
              {isThai ? 'อุณหภูมิ:' : 'Temp:'} {hoveredPoint.temperature}°C
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-[#E2E8F0] dark:border-slate-700/80 text-xs">
        <div className="p-3 bg-[#F4F6F9] dark:bg-[#181C22] rounded-2xl border border-[#E2E8F0] dark:border-slate-700/80">
          <div className="flex items-center gap-1.5 text-[#475569] dark:text-slate-300 text-[11px] mb-1">
            <TrendingDown className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
            <span>{isThai ? 'อัตราคายประจุเฉลี่ย' : 'Avg Drain Rate'}</span>
          </div>
          <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100 font-mono tabular-nums">
            3.4% / {isThai ? 'ชม.' : 'hr'}
          </div>
          <div className="text-[10px] text-[#15803D] dark:text-emerald-400 mt-0.5 font-medium">
            {isThai ? 'อยู่ในเกณฑ์เสถียร' : 'Healthy drain curve'}
          </div>
        </div>

        <div className="p-3 bg-[#F4F6F9] dark:bg-[#181C22] rounded-2xl border border-[#E2E8F0] dark:border-slate-700/80">
          <div className="flex items-center gap-1.5 text-[#475569] dark:text-slate-300 text-[11px] mb-1">
            <Clock className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
            <span>{isThai ? 'เปิดหน้าจอ (SOT 24h)' : 'Screen-On Time'}</span>
          </div>
          <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100 font-mono tabular-nums">
            6 {isThai ? 'ชม.' : 'h'} 24 {isThai ? 'นาที' : 'm'}
          </div>
          <div className="text-[10px] text-[#64748B] dark:text-slate-400 mt-0.5">
            {isThai ? 'ระยะเวลาใช้งานสะสม' : 'Active workload'}
          </div>
        </div>

        <div className="p-3 bg-[#F4F6F9] dark:bg-[#181C22] rounded-2xl border border-[#E2E8F0] dark:border-slate-700/80">
          <div className="flex items-center gap-1.5 text-[#475569] dark:text-slate-300 text-[11px] mb-1">
            <Moon className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
            <span>{isThai ? 'ขณะพักหน้าจอ' : 'Deep Sleep'}</span>
          </div>
          <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100 font-mono tabular-nums">
            0.6% / {isThai ? 'ชม.' : 'hr'}
          </div>
          <div className="text-[10px] text-[#136F9D] dark:text-[#38BDF8] mt-0.5 font-medium">
            {isThai ? 'ไม่มี Wakelock แฝง' : 'Zero hidden drain'}
          </div>
        </div>

        <div className="p-3 bg-[#F4F6F9] dark:bg-[#181C22] rounded-2xl border border-[#E2E8F0] dark:border-slate-700/80">
          <div className="flex items-center gap-1.5 text-[#475569] dark:text-slate-300 text-[11px] mb-1">
            <Sparkles className="w-3.5 h-3.5 text-[#136F9D] dark:text-[#38BDF8]" />
            <span>{isThai ? 'ความพร้อมระดับไฟ' : 'OTA Power Check'}</span>
          </div>
          <div
            className={`text-sm font-bold font-mono ${
              device.batteryLevel >= 50 || device.isCharging ? 'text-[#15803D] dark:text-emerald-400' : 'text-[#B45309] dark:text-amber-400'
            }`}
          >
            {device.batteryLevel >= 50 || device.isCharging ? 'PASS (READY)' : 'CHARGE'}
          </div>
          <div className="text-[10px] text-[#64748B] dark:text-slate-400 mt-0.5">
            {device.batteryLevel >= 50
              ? (isThai ? 'สูงกว่าเกณฑ์ 50%' : 'Above 50% line')
              : (isThai ? 'แนะนำเสียบสายชาร์จ' : 'Plug in charger')}
          </div>
        </div>
      </div>
    </div>
  );
};
