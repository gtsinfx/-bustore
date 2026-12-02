export interface WikipediaDeviceEntry {
  brand: string;
  model: string;
  modelCode: string;
  releaseYear: string;
  launchOS: string;
  currentOS: string;
  targetOS: string;
  statusTh: 'พร้อมใช้งานแล้ว' | 'กำลังปล่อยอัปเดต' | 'รอปล่อยต้นปี 2027' | 'สิ้นสุดการสนับสนุน';
  statusEn: 'Available Now' | 'Rolling Out' | 'Early 2027' | 'End of Life';
  eolYear: string;
  securitySupport: string;
}

export const WIKIPEDIA_MASTER_DATASET: WikipediaDeviceEntry[] = [
  { brand: 'Google', model: 'Pixel 10 / 10 Pro / 10 Pro XL', modelCode: 'G9P10', releaseYear: '2025', launchOS: 'Android 16', currentOS: 'Android 16', targetOS: 'Android 17 Preview', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', eolYear: '2032 (7 ปี)', securitySupport: 'รายเดือน (7 ปี)' },
  { brand: 'Google', model: 'Pixel 9 Pro / 9 Pro XL', modelCode: 'GC3VE', releaseYear: '2024', launchOS: 'Android 14', currentOS: 'Android 16', targetOS: 'Android 17 Preview', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', eolYear: '2031 (7 ปี)', securitySupport: 'รายเดือน (7 ปี)' },
  { brand: 'Google', model: 'Pixel 8 / 8 Pro / 8a', modelCode: 'GKWS6', releaseYear: '2023', launchOS: 'Android 14', currentOS: 'Android 16', targetOS: 'Android 17', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', eolYear: '2030 (7 ปี)', securitySupport: 'รายเดือน (7 ปี)' },
  { brand: 'Google', model: 'Pixel 7 / 7 Pro / 7a', modelCode: 'GE2AE', releaseYear: '2022', launchOS: 'Android 13', currentOS: 'Android 16', targetOS: 'Android 16 QPR', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', eolYear: '2027 (5 ปี)', securitySupport: 'รายเดือน (5 ปี)' },
  { brand: 'Samsung', model: 'Galaxy S25 / S25+ / S25 Ultra', modelCode: 'SM-S938B', releaseYear: '2025', launchOS: 'Android 15', currentOS: 'Android 16', targetOS: 'Android 16 (One UI 8.0)', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', eolYear: '2032 (7 ปี)', securitySupport: 'รายเดือน (7 ปี)' },
  { brand: 'Samsung', model: 'Galaxy S24 / S24+ / S24 Ultra', modelCode: 'SM-S928B', releaseYear: '2024', launchOS: 'Android 14', currentOS: 'Android 15', targetOS: 'Android 16 (One UI 8.0)', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', eolYear: '2031 (7 ปี)', securitySupport: 'รายเดือน (7 ปี)' },
  { brand: 'Samsung', model: 'Galaxy Z Fold6 / Z Flip6', modelCode: 'SM-F956B', releaseYear: '2024', launchOS: 'Android 14', currentOS: 'Android 15', targetOS: 'Android 16 (One UI 8.0)', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', eolYear: '2031 (7 ปี)', securitySupport: 'รายเดือน (7 ปี)' },
  { brand: 'Samsung', model: 'Galaxy S23 / S23 Ultra / A55', modelCode: 'SM-S918B', releaseYear: '2023', launchOS: 'Android 13', currentOS: 'Android 15', targetOS: 'Android 16 (One UI 8.0)', statusTh: 'กำลังปล่อยอัปเดต', statusEn: 'Rolling Out', eolYear: '2028 (5 ปี)', securitySupport: 'รายเดือน (5 ปี)' },
  { brand: 'Samsung', model: 'Galaxy S20 Series', modelCode: 'SM-G988B', releaseYear: '2020', launchOS: 'Android 10', currentOS: 'Android 13', targetOS: 'สิ้นสุดการสนับสนุน', statusTh: 'สิ้นสุดการสนับสนุน', statusEn: 'End of Life', eolYear: '2024', securitySupport: 'สิ้นสุดแล้ว' },
  { brand: 'Xiaomi', model: 'Xiaomi 15 / 15 Ultra / 14 Ultra', modelCode: '24129PN74G', releaseYear: '2025', launchOS: 'Android 15', currentOS: 'Android 16', targetOS: 'Android 16 (HyperOS 3.0)', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', eolYear: '2030 (5 ปี)', securitySupport: 'รายเดือน' },
  { brand: 'Xiaomi', model: 'Redmi Note 14 Pro+ / POCO F7', modelCode: '24090RA29G', releaseYear: '2025', launchOS: 'Android 14', currentOS: 'Android 15', targetOS: 'Android 16 (HyperOS 3.0)', statusTh: 'กำลังปล่อยอัปเดต', statusEn: 'Rolling Out', eolYear: '2029 (4 ปี)', securitySupport: 'รายไตรมาส' },
  { brand: 'OPPO', model: 'Find X8 / Find N5 Series', modelCode: 'CPH2659', releaseYear: '2025', launchOS: 'Android 15', currentOS: 'Android 16', targetOS: 'Android 16 (ColorOS 16)', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', eolYear: '2030 (5 ปี)', securitySupport: 'รายเดือน' },
  { brand: 'Realme', model: 'realme GT 7 Pro / 14 Pro+', modelCode: 'RMX5011', releaseYear: '2025', launchOS: 'Android 15', currentOS: 'Android 15', targetOS: 'Android 16 (realme UI 7)', statusTh: 'กำลังปล่อยอัปเดต', statusEn: 'Rolling Out', eolYear: '2029 (4 ปี)', securitySupport: 'รายไตรมาส' },
  { brand: 'Vivo', model: 'Vivo X200 / X200 Pro', modelCode: 'V2405', releaseYear: '2025', launchOS: 'Android 15', currentOS: 'Android 16', targetOS: 'Android 16 (Funtouch 16)', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', eolYear: '2030 (5 ปี)', securitySupport: 'รายเดือน' },
  { brand: 'OnePlus', model: 'OnePlus 13 / 13R / Open', modelCode: 'CPH2653', releaseYear: '2025', launchOS: 'Android 15', currentOS: 'Android 16', targetOS: 'Android 16 (OxygenOS 16)', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', eolYear: '2030 (5 ปี)', securitySupport: 'รายเดือน' },
  { brand: 'Nothing', model: 'Nothing Phone (3) / (3a) Pro', modelCode: 'A015', releaseYear: '2025', launchOS: 'Android 15', currentOS: 'Android 15', targetOS: 'Android 16 (Nothing OS 4)', statusTh: 'กำลังปล่อยอัปเดต', statusEn: 'Rolling Out', eolYear: '2029 (4 ปี)', securitySupport: 'ราย 2 เดือน' },
];
