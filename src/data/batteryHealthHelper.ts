import { DeviceProfile, BatteryHealthData } from '../types';

export function calculateBatteryHealth(device: DeviceProfile): BatteryHealthData {
  // Dummy logic based on device model and age
  let designCapacity = 5000;
  let defaultCycles = 160;
  let chargingTech = 'USB-PD 3.0 PPS (45W Max)';
  let normalTemp = 31.5;

  switch (device.brand) {
    case 'Samsung':
      designCapacity = device.id === 's24-ultra' ? 5000 : 5000;
      defaultCycles = device.id === 's24-ultra' ? 138 : 420;
      chargingTech = device.id === 's24-ultra' ? 'Super Fast Charging 2.0 (45W)' : 'Fast Charging (25W)';
      break;
    case 'Google':
      designCapacity = 4700;
      defaultCycles = 92;
      chargingTech = 'Google USB-PD PPS (37W Fast Charge)';
      break;
    case 'Xiaomi':
      designCapacity = 4610;
      defaultCycles = 185;
      chargingTech = 'Xiaomi HyperCharge (90W)';
      break;
    case 'OPPO':
      designCapacity = 5000;
      defaultCycles = 150;
      chargingTech = 'SuperVOOC Flash Charge (100W)';
      break;
    case 'Nothing':
      designCapacity = 4700;
      defaultCycles = 260;
      chargingTech = 'PPS / PD 3.0 (45W)';
      break;
    default:
      designCapacity = 5000;
      defaultCycles = 200;
      chargingTech = 'Fast Charging (33W)';
  }

  // Calculate health degradation based on dummy cycle count
  // Lithium-ion degrades ~1% every 25-35 full cycles
  const healthPercentage = Math.max(75, Math.min(100, Math.round(100 - (defaultCycles * 0.032))));
  const currentCapacity = Math.round((healthPercentage / 100) * designCapacity);

  let conditionTh: BatteryHealthData['conditionTh'] = 'ยอดเยี่ยม (สภาพใหม่)';
  let conditionEn: BatteryHealthData['conditionEn'] = 'Excellent';

  if (healthPercentage >= 95) {
    conditionTh = 'ยอดเยี่ยม (สภาพใหม่)';
    conditionEn = 'Excellent';
  } else if (healthPercentage >= 85) {
    conditionTh = 'ปกติ (สมบูรณ์)';
    conditionEn = 'Normal';
  } else if (healthPercentage >= 78) {
    conditionTh = 'เริ่มเสื่อมสภาพ';
    conditionEn = 'Degraded';
  } else {
    conditionTh = 'ควรเข้ารับบริการ';
    conditionEn = 'Service Required';
  }

  const isCharging = device.isCharging;
  const currentLevel = device.batteryLevel;
  const temp = Number((isCharging ? normalTemp + 3.8 : normalTemp).toFixed(1));
  const voltage = Number((3.7 + (currentLevel / 100) * 0.65).toFixed(2));
  const speedWatts = isCharging ? (currentLevel > 80 ? 15 : 38) : 0;

  const isReadyForUpdate = currentLevel >= 50 || isCharging;

  const updateReadinessVerdictTh = isReadyForUpdate
    ? 'แบตเตอรี่พร้อมสำหรับการอัปเดตระบบแล้ว (ความจุและแรงดันไฟเสถียร)'
    : 'แบตเตอรี่ต่ำกว่า 50% กรุณาเสียบสายชาร์จก่อนเริ่มติดตั้งอัปเดต';

  const updateReadinessVerdictEn = isReadyForUpdate
    ? 'Battery capacity & voltage are optimal for system flashing.'
    : 'Battery is below 50%. Connect charger before proceeding with update.';

  return {
    healthPercentage,
    conditionTh,
    conditionEn,
    designCapacityMah: designCapacity,
    estimatedCurrentCapacityMah: currentCapacity,
    cycleCount: defaultCycles,
    temperatureCelsius: temp,
    voltageVolts: voltage,
    chargingSpeedWatts: speedWatts,
    chargingTech,
    updateReadinessVerdictTh,
    updateReadinessVerdictEn,
    isReadyForUpdate,
  };
}

export interface BatteryOptimizationTip {
  id: string;
  titleTh: string;
  titleEn: string;
  descTh: string;
  descEn: string;
  importance: 'critical' | 'recommended' | 'post_update';
}

export const PRE_UPDATE_BATTERY_TIPS: BatteryOptimizationTip[] = [
  {
    id: 'cool-temp',
    titleTh: 'ควบคุมอุณหภูมิเครื่องให้อยู่ต่ำกว่า 35°C',
    titleEn: 'Keep Device Cool (< 35°C)',
    descTh: 'ควรถอดเคสหนาออกชั่วคราวขณะอัปเดต การเขียนพาร์ทิชันระบบและคอมไพล์โค้ด ART จะทำให้ซีพียูทำงานหนัก 100% อุณหภูมิที่สูงเกินไปอาจทำให้ระบบตัดการทำงานฉุกเฉิน',
    descEn: 'Temporarily remove thick protective cases. System flashing and ART bytecode optimization push SoC to 100% load; excessive heat risks thermal shutdown.',
    importance: 'critical'
  },
  {
    id: 'charger-headroom',
    titleTh: 'เสียบสายชาร์จหากแบตเตอรี่ต่ำกว่า 70%',
    titleEn: 'Plug into Charger if Battery < 70%',
    descTh: 'แม้ระบบจะอนุญาตที่ 50% แต่การเสียบสายชาร์จแท้จะช่วยป้องกันอาการแรงดันไฟตก (Voltage Brownout Drop) ระหว่างที่เครื่องรีสตาร์ตเข้าพาร์ทิชันใหม่',
    descEn: 'Although the minimum threshold is 50%, keeping connected to a verified charger avoids sudden voltage drop during initial bootloader handoff.',
    importance: 'critical'
  },
  {
    id: 'avoid-extreme-fast-charge',
    titleTh: 'หลีกเลี่ยงการใช้หัวชาร์จเร็วพิเศษ (Super Fast Charge) ขณะกำลังแฟลช',
    titleEn: 'Avoid Ultra-High Wattage Charging During Flash',
    descTh: 'หากเครื่องร้อนอยู่แล้ว การชาร์จระดับ 65W - 120W จะยิ่งเพิ่มความร้อนสะสม แนะนำให้ชาร์จด้วยกำลังไฟปกติ 15W - 25W เพื่อถนอมเซลล์แบตเตอรี่',
    descEn: 'Avoid ultra-high wattage (65W-120W) charging while flashing to prevent dual heat generation from both the fast-charging IC and processor.',
    importance: 'recommended'
  },
  {
    id: 'overnight-calibration',
    titleTh: 'เสียบชาร์จทิ้งไว้ข้ามคืนหลังอัปเดตเสร็จ (Post-Update Dexopt)',
    titleEn: 'Leave Plugged In Overnight Post-Update',
    descTh: 'หลังอัปเดตระบบมักจะกินแบตเตอรี่มากกว่าปกติใน 24 ชั่วโมงแรก การเสียบชาร์จทิ้งไว้ข้ามคืนขณะต่อ Wi-Fi จะเปิดโอกาสให้ Android รัน dex2oat ปรับแต่งแอพจนเสร็จสมบูรณ์',
    descEn: 'Android Runtime performs background ahead-of-time app compilation during idle charging. Overnight charging stabilizes post-update battery longevity.',
    importance: 'post_update'
  }
];

export interface BatteryHistoryPoint {
  hourIndex: number;
  timestamp: string;
  timeLabel: string;
  batteryLevel: number;
  temperature: number;
  state: 'charging' | 'screen_on' | 'deep_sleep' | 'idle';
  stateLabelTh: string;
  stateLabelEn: string;
}

export function generateBatteryTelemetry24h(device: DeviceProfile): BatteryHistoryPoint[] {
  const points: BatteryHistoryPoint[] = [];
  const currentLevel = device.batteryLevel;
  const isCurrentlyCharging = device.isCharging;
  const nowMs = Date.now();

  for (let i = 24; i >= 0; i--) {
    const date = new Date(nowMs - i * 3600 * 1000);
    const timeLabel = `${date.getHours().toString().padStart(2, '0')}:00`;

    let level = 100;
    let state: BatteryHistoryPoint['state'] = 'screen_on';
    let stateLabelTh = 'เปิดหน้าจอใช้งาน';
    let stateLabelEn = 'Screen Active';
    let temp = 31.0;

    if (i === 0) {
      level = currentLevel;
      state = isCurrentlyCharging ? 'charging' : 'screen_on';
      stateLabelTh = isCurrentlyCharging ? 'กำลังชาร์จไฟ' : 'ใช้งานปัจจุบัน';
      stateLabelEn = isCurrentlyCharging ? 'Charging' : 'Current Usage';
      temp = isCurrentlyCharging ? 34.5 : 31.2;
    } else if (i <= 3) {
      level = Math.min(100, Math.max(15, currentLevel + (isCurrentlyCharging ? -i * 5 : i * 2.5)));
      state = isCurrentlyCharging ? 'charging' : 'screen_on';
      stateLabelTh = isCurrentlyCharging ? 'ชาร์จไฟต่อเนื่อง' : 'ใช้งานต่อเนื่อง';
      stateLabelEn = isCurrentlyCharging ? 'Charging' : 'Screen Active';
      temp = 32.4;
    } else if (i <= 8) {
      level = Math.min(100, Math.max(25, 65 + (8 - i) * 2));
      state = 'screen_on';
      stateLabelTh = 'เปิดหน้าจอใช้งานทั่วไป';
      stateLabelEn = 'Screen Usage';
      temp = 33.1;
    } else if (i <= 14) {
      level = Math.min(100, Math.max(70, 98 - (i - 8) * 3));
      state = 'deep_sleep';
      stateLabelTh = 'โหมดพักหน้าจอ (Deep Sleep)';
      stateLabelEn = 'Deep Sleep Standby';
      temp = 28.5;
    } else if (i <= 18) {
      level = Math.min(100, Math.max(30, 40 + (18 - i) * 15));
      state = 'charging';
      stateLabelTh = 'ชาร์จไฟข้ามคืน (Overnight)';
      stateLabelEn = 'Overnight Charging';
      temp = 33.8;
    } else {
      level = Math.min(100, Math.max(35, 78 - (24 - i) * 6));
      state = 'screen_on';
      stateLabelTh = 'ใช้งานช่วงค่ำ';
      stateLabelEn = 'Evening Screen On';
      temp = 32.0;
    }

    points.push({
      hourIndex: 24 - i,
      timestamp: date.toISOString(),
      timeLabel,
      batteryLevel: Math.round(Math.min(100, Math.max(5, level))),
      temperature: Number(temp.toFixed(1)),
      state,
      stateLabelTh,
      stateLabelEn,
    });
  }

  return points;
}
