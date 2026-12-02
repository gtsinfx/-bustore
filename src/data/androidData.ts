import { DeviceProfile, UpdatePackage, BrandRoadmap, AndroidVersionHistory, TroubleshootingTopic } from '../types';

export const POPULAR_DEVICES: DeviceProfile[] = [
  {
    id: 's24-ultra',
    name: 'Samsung Galaxy S24 Ultra',
    brand: 'Samsung',
    modelCode: 'SM-S928B/DS',
    currentAndroidVer: 14,
    currentUiVer: 'One UI 6.1.1',
    securityPatchDate: '2024-09-01',
    buildNumber: 'UP1A.231005.007.S928BXXU3AXH7',
    kernelVersion: '6.1.43-android14-11-28562184',
    googlePlaySystemDate: '2024-09-01',
    storageTotalGb: 512,
    storageFreeGb: 184.5,
    batteryLevel: 82,
    isCharging: false,
    isWifi: true,
    rootStatus: false,
  },
  {
    id: 'pixel-9-pro',
    name: 'Google Pixel 9 Pro',
    brand: 'Google',
    modelCode: 'GC3VE',
    currentAndroidVer: 14,
    currentUiVer: 'Pixel Experience',
    securityPatchDate: '2024-09-05',
    buildNumber: 'AD1A.240905.004',
    kernelVersion: '6.1.75-g9b37a1c4df82',
    googlePlaySystemDate: '2024-09-01',
    storageTotalGb: 256,
    storageFreeGb: 92.4,
    batteryLevel: 67,
    isCharging: true,
    isWifi: true,
    rootStatus: false,
  },
  {
    id: 'xiaomi-14',
    name: 'Xiaomi 14',
    brand: 'Xiaomi',
    modelCode: '23127PN0CG',
    currentAndroidVer: 14,
    currentUiVer: 'Xiaomi HyperOS 1.0.14.0.UNCEUXM',
    securityPatchDate: '2024-08-01',
    buildNumber: 'UKQ1.230804.001',
    kernelVersion: '6.1.25-android14-9-qcom',
    googlePlaySystemDate: '2024-08-01',
    storageTotalGb: 512,
    storageFreeGb: 110.2,
    batteryLevel: 58,
    isCharging: false,
    isWifi: true,
    rootStatus: false,
  },
  {
    id: 'oppo-find-x7',
    name: 'OPPO Find X7 Ultra',
    brand: 'OPPO',
    modelCode: 'PHY110',
    currentAndroidVer: 14,
    currentUiVer: 'ColorOS 14.1',
    securityPatchDate: '2024-09-01',
    buildNumber: 'PHY110_14.0.1.620(CN01)',
    kernelVersion: '6.1.40-android14',
    googlePlaySystemDate: '2024-09-01',
    storageTotalGb: 256,
    storageFreeGb: 74.0,
    batteryLevel: 91,
    isCharging: false,
    isWifi: true,
    rootStatus: false,
  },
  {
    id: 'nothing-phone-2',
    name: 'Nothing Phone (2)',
    brand: 'Nothing',
    modelCode: 'AIN065',
    currentAndroidVer: 14,
    currentUiVer: 'Nothing OS 2.6',
    securityPatchDate: '2024-08-05',
    buildNumber: 'NOS-2.6.0-240801',
    kernelVersion: '5.15.117-android14',
    googlePlaySystemDate: '2024-08-01',
    storageTotalGb: 256,
    storageFreeGb: 48.6,
    batteryLevel: 42,
    isCharging: false,
    isWifi: true,
    rootStatus: false,
  },
  {
    id: 'samsung-a54',
    name: 'Samsung Galaxy A54 5G',
    brand: 'Samsung',
    modelCode: 'SM-A546B/DS',
    currentAndroidVer: 13,
    currentUiVer: 'One UI 5.1',
    securityPatchDate: '2023-11-01',
    buildNumber: 'TP1A.220624.014.A546BXXS5BWK1',
    kernelVersion: '5.10.136-android13',
    googlePlaySystemDate: '2023-11-01',
    storageTotalGb: 128,
    storageFreeGb: 14.2,
    batteryLevel: 75,
    isCharging: false,
    isWifi: false,
    rootStatus: false,
  }
];

export const AVAILABLE_UPDATES: Record<string, UpdatePackage> = {
  's24-ultra': {
    id: 'ota-s24u-android15',
    targetAndroidVer: 15,
    targetUiVer: 'One UI 7.0 (Android 15 Official)',
    buildNumber: 'VP1A.241015.002.S928BXXU4BYJ1',
    releaseDate: 'ตุลาคม 2024 / Q4 Rollout',
    sizeBytes: 3418357760,
    sizeFormatted: '3.18 GB',
    securityPatchDate: '2024-10-01',
    type: 'major',
    importance: 'recommended',
    summaryTh: 'การอัปเกรดระบบปฏิบัติการ Android 15 ครั้งใหญ่ พร้อม One UI 7.0 สถาปัตยกรรมแอนิเมชันลื่นไหลแบบใหม่, Private Space โฟลเดอร์นิรภัยระดับระบบ และฟังก์ชัน Galaxy AI อัปเกรดใหม่',
    summaryEn: 'Major Android 15 Operating System Upgrade featuring One UI 7.0 with all-new fluid animations, System-level Private Space, and enhanced Galaxy AI capabilities.',
    changelogCategories: [
      {
        categoryTh: 'ระบบปฏิบัติการ Android 15 & ระบบนิรภัย',
        categoryEn: 'Android 15 OS & System Security',
        itemsTh: [
          'Private Space: ซ่อนและล็อกแอพที่ละเอียดอ่อนในพื้นที่เข้ารหัสเฉพาะ แยกโปรไฟล์เด็ดขาด',
          'Partial Screen Sharing: บันทึกหรือแชร์เฉพาะหน้าต่างแอพที่เลือกแทนที่จะเปิดเผยทั้งหน้าจอ',
          'การป้องกันการขโมยแบบเรียลไทม์ (Theft Detection Lock) พร้อม AI เซ็นเซอร์ตรวจจับการกระชากโทรศัพท์',
          'แพทช์ความปลอดภัยรอบเดือนตุลาคม 2024 ปิดช่องโหว่ความปลอดภัยระดับสูง'
        ],
        itemsEn: [
          'Private Space: Safely isolate and lock sensitive applications in an encrypted OS container',
          'Partial Screen Sharing: Record or share a specific single app window instead of full screen',
          'Theft Detection Lock with AI motion sensors that automatically lock screen upon sudden snatch',
          'October 2024 security patch resolving critical kernel & vendor CVEs'
        ]
      },
      {
        categoryTh: 'การออกแบบ & One UI 7.0 Experience',
        categoryEn: 'Design & One UI 7.0 Experience',
        itemsTh: [
          'ระบบแอนิเมชันและกราฟิกเบลอแบบ Real-time นุ่มนวลขึ้น 40%',
          'การแยกแถบการแจ้งเตือน (Notifications) และแผงควบคุมด่วน (Quick Settings) แบบใหม่',
          'Now Bar / Live Alerts บริเวณหน้าจอล็อกและแถบสถานะ แจ้งเตือนสถานะสดของแอพ',
          'วิดเจ็ตปรับแต่งขนาดและมุมโค้งให้เข้ากับธีม Material 3 อย่างลงตัว'
        ],
        itemsEn: [
          'Re-engineered animation physics and real-time Gaussian blur transitions (40% smoother)',
          'Independent Notification tray and Quick Settings panel control options',
          'Now Bar / Live Alerts on Lock Screen and Status bar for dynamic active events',
          'Re-imagined Material 3 home screen widgets with continuous curvature'
        ]
      },
      {
        categoryTh: 'กล้อง & ประสิทธิภาพ',
        categoryEn: 'Camera & System Performance',
        itemsTh: [
          'Low Light Boost: เพิ่มความสว่างและลดนอยส์ของช่องมองภาพกล้องในที่แสงน้อยพิเศษ',
          'ปรับแต่งการประมวลผล NPU ประหยัดพลังงานขึ้นขณะรันงาน AI เบื้องหลัง',
          'ปรับปรุงการระบายความร้อนและความเสถียรของเฟรมเรตขณะเล่นเกมกราฟิกสูง'
        ],
        itemsEn: [
          'In-camera Low Light Boost preview mode for extremely dark scenes',
          'Optimized NPU neural engine reducing idle battery draw during AI background tasks',
          'Enhanced sustained thermal throttling algorithm for gaming'
        ]
      }
    ],
    sha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    minBatteryPercent: 50,
    minFreeSpaceGb: 8.0,
  },
  'pixel-9-pro': {
    id: 'ota-p9p-android15-qpr',
    targetAndroidVer: 15,
    targetUiVer: 'Android 15 Pixel Feature Drop',
    buildNumber: 'AP3A.241005.015',
    releaseDate: 'ตุลาคม 2024 / Official Release',
    sizeBytes: 1541406720,
    sizeFormatted: '1.44 GB',
    securityPatchDate: '2024-10-05',
    type: 'major',
    importance: 'critical',
    summaryTh: 'การอัปเกรด Android 15 อย่างเป็นทางการสำหรับ Pixel 9 Series พร้อมระบบดาวเทียมส่งข้อความฉุกเฉิน, คลังนิรภัยส่วนตัว และการปรับปรุงประสิทธิภาพเคอร์เนล Linux 6.1',
    summaryEn: 'Official Android 15 release for Pixel 9 series with Satellite SOS messaging, Private Space, and optimized Linux 6.1 kernel scheduler.',
    changelogCategories: [
      {
        categoryTh: 'ฟีเจอร์เด่น Android 15',
        categoryEn: 'Android 15 Key Highlights',
        itemsTh: [
          'Satellite Messaging Support: รองรับการส่งข้อความผ่านดาวเทียมเมื่ออยู่นอกพื้นที่สัญญาณมือถือ',
          'Private Space: แยกโซนนั่งร้านข้อมูลลับด้วยรหัสผ่านหรือลายนิ้วมือเฉพาะ',
          'App Archiving บิลท์อิน: ถอดไฟล์แอพชั่วคราวเพื่อประหยัดพื้นที่โดยไม่ลบข้อมูลส่วนตัว'
        ],
        itemsEn: [
          'Carrier Satellite Messaging Support: native integration with satellite communication',
          'Private Space: sandboxed zone hidden behind independent biometric lock',
          'System-level App Archiving to reclaim storage while keeping user data intact'
        ]
      },
      {
        categoryTh: 'ความปลอดภัย & แบตเตอรี่',
        categoryEn: 'Security & Battery Endurance',
        itemsTh: [
          'แพทช์ความปลอดภัยเดือนตุลาคม 2024 (2024-10-05)',
          'ปรับปรุง Doze Mode ให้เข้าสู่โหมดประหยัดพลังงานเร็วขึ้น 50% เมื่อวางเครื่องนิ่ง'
        ],
        itemsEn: [
          'October 2024 Security Patch Level (2024-10-05)',
          'Enhanced Doze Mode: activates deep sleep 50% faster when stationary'
        ]
      }
    ],
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    minBatteryPercent: 40,
    minFreeSpaceGb: 5.0,
  },
  'xiaomi-14': {
    id: 'ota-xiaomi14-hyperos2',
    targetAndroidVer: 15,
    targetUiVer: 'Xiaomi HyperOS 2.0.2.0.UNCEUXM',
    buildNumber: 'VKQ1.241010.001',
    releaseDate: 'พฤศจิกายน 2024',
    sizeBytes: 4831838208,
    sizeFormatted: '4.50 GB',
    securityPatchDate: '2024-10-01',
    type: 'major',
    importance: 'recommended',
    summaryTh: 'HyperOS 2.0 บนพื้นฐาน Android 15 ขับเคลื่อนด้วยสถาปัตยกรรม HyperCore ปรับปรุงการตอบสนองระบบและการเชื่อมต่อระหว่างอุปกรณ์ Xiaomi Ecosystem',
    summaryEn: 'HyperOS 2.0 based on Android 15 powered by HyperCore architecture with lightning fast UI response and cross-device Xiaomi interconnectivity.',
    changelogCategories: [
      {
        categoryTh: 'HyperCore Architecture',
        categoryEn: 'HyperCore Architecture',
        itemsTh: [
          'ปรับปรุงการจัดการไมโครเคอร์เนลและแคชซีพียู ลดอาการกระตุกของเฟรมลง 33%',
          'กราฟิกเรนเดอร์เอนจินใหม่ รองรับเอฟเฟกต์แสงเงาและวอลเปเปอร์มิติสด'
        ],
        itemsEn: [
          'Microkernel cache optimization reducing UI frame drops by 33%',
          'New rendering pipeline supporting dynamic depth blur and interactive live lockscreens'
        ]
      }
    ],
    sha256: 'ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb',
    minBatteryPercent: 50,
    minFreeSpaceGb: 10.0,
  },
  'samsung-a54': {
    id: 'ota-a54-oneui6',
    targetAndroidVer: 14,
    targetUiVer: 'One UI 6.1 (Android 14 Upgrade)',
    buildNumber: 'UP1A.231005.007.A546BXXU6CXH3',
    releaseDate: 'พร้อมติดตั้งทันที',
    sizeBytes: 2469606400,
    sizeFormatted: '2.30 GB',
    securityPatchDate: '2024-09-01',
    type: 'major',
    importance: 'critical',
    summaryTh: 'การอัปเกรดจาก Android 13 สู่ Android 14 พร้อม One UI 6.1 แผงควบคุมด่วนใหม่ ฟอนต์ One UI Sans และเครื่องมือแต่งภาพ AI',
    summaryEn: 'Direct upgrade from Android 13 to Android 14 with One UI 6.1, reimagined quick panel, and AI gallery tools.',
    changelogCategories: [
      {
        categoryTh: 'อัปเกรดระบบ Android 14',
        categoryEn: 'Android 14 OS Upgrade',
        itemsTh: [
          'ปรับปรุงความปลอดภัยสิทธิ์การเข้าถึงรูปภาพแบบเลือกได้',
          'Ultra HDR รองรับการแสดงผลภาพถ่ายสีสันสดใสเต็มช่วงแสง',
          'ปรับปรุงประสิทธิภาพแบตเตอรี่ขณะเปิดหน้าจอ'
        ],
        itemsEn: [
          'Selective photo picker access permission for enhanced privacy',
          'Ultra HDR photo capture and display support',
          'Improved screen-on battery efficiency'
        ]
      }
    ],
    sha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    minBatteryPercent: 50,
    minFreeSpaceGb: 6.0,
  }
};

export const ANDROID_VERSIONS: AndroidVersionHistory[] = [
  {
    version: 17,
    codeName: 'Cinnamon Bun (Dev)',
    releaseYear: '2026 - 2027',
    apiLevel: 37,
    taglineTh: 'สถาปัตยกรรมยุคใหม่บนเครื่องจริง: Privacy Sandbox 2.0, Adaptive Desktop Apps และ Hardware MTE เต็มรูปแบบ',
    taglineEn: 'Next-gen Adaptive Desktop Apps, Privacy Sandbox 2.0, and Enforced Hardware MTE',
    featuresTh: [
      'Adaptive App Resizing: บังคับให้แอพปรับขนาดหน้าต่างอัตโนมัติบนแท็บเล็ตและจอมอนิเตอร์ขนาดใหญ่',
      'Safer Intent & Cross-Origin Guard: ตรวจสอบลายเซ็น Deep Link ระดับระบบก่อนส่งต่อ',
      'Battery Diagnostics Telemetry API สำหรับนักพัฒนาตรวจสอบรอบการชาร์จที่ปลอดภัย'
    ],
    featuresEn: [
      'Adaptive App Resizing for tablets, foldables, and external desktop displays',
      'Safer Intent & Cross-Origin deep link validation enforced by system server',
      'Unified Battery Diagnostics Telemetry APIs for hardware longevity monitoring'
    ],
    securityHighlightsTh: 'บังคับใช้งาน TLS 1.3 และ Memory Tagging Extension บนหน่วยความจำประมวลผลหลัก',
    securityHighlightsEn: 'Mandatory TLS 1.3 network policy and Memory Tagging Extension on core system daemons'
  },
  {
    version: 16,
    codeName: 'Baklava',
    releaseYear: '2025 - 2026',
    apiLevel: 36,
    taglineTh: 'รอบการปล่อยอัปเดตสถาปัตยกรรมแบบใหม่ เน้น Desktop Windowing และการแจ้งเตือนสด (Official)',
    taglineEn: 'Official release with Advanced Desktop Windowing and Live Updates Notifications',
    featuresTh: [
      'Live Updates Notification API แสดงสถานะเดลิเวอรี่และการเดินทางแบบเรียลไทม์บนแถบสถานะ',
      'Desktop Windowing: ลากปรับขนาดหน้าต่างอิสระเหมือนคอมพิวเตอร์เมื่อเชื่อมต่อจอเสริม',
      'Notification Cooldown: ชะลอเสียงแจ้งเตือนอัตโนมัติหากมีแชททักมารัวๆ ภายในไม่กี่วินาที',
      'Advanced Photo Picker พร้อมค้นหาด้วยภาษาธรรมชาติจากในเครื่อง'
    ],
    featuresEn: [
      'Live Updates Notification API showing real-time delivery and ride status in status bar',
      'Desktop Windowing: Free-form resizable multi-window workspace on tablet & external displays',
      'Notification Cooldown: Softens notification sounds when multiple rapid messages arrive',
      'Embedded natural-language search inside Android Photo Picker'
    ],
    securityHighlightsTh: 'การเข้ารหัสเคอร์เนลมาตรฐาน FIPS 140-3 และการป้องกันไซด์แชนเนลเชิงลึก',
    securityHighlightsEn: 'FIPS 140-3 kernel crypto module compliance and micro-architectural side-channel hardening'
  },
  {
    version: 15,
    codeName: 'Vanilla Ice Cream',
    releaseYear: '2024',
    apiLevel: 35,
    taglineTh: 'ความปลอดภัยระดับฮาร์ดแวร์ พื้นที่ลับ Private Space และการส่งข้อความผ่านดาวเทียม',
    taglineEn: 'Hardware-anchored privacy, Private Space containers, and Carrier Satellite SOS',
    featuresTh: [
      'Private Space: โฟลเดอร์ซ่อนแอพที่แยกข้อมูล แซนด์บ็อกซ์ และสถิติการใช้งานออกจากระบบหลัก',
      'Partial Screen Sharing: ปลอดภัยยิ่งขึ้น เลือกสตรีมหรือแคสต์เฉพาะหน้าต่างแอพ ไม่ติดแจ้งเตือนส่วนตัว',
      'Low Light Boost & In-app Camera Controls: สว่างขึ้นในสภาพแสงน้อยสำหรับแอพบุคคลที่สาม',
      'App Archiving ในตัวระบบ: คืนพื้นที่ความจุสูงสุด 60% โดยยังเก็บเซฟเกมและข้อมูลผู้ใช้ไว้'
    ],
    featuresEn: [
      'Private Space: Sandbox container keeping confidential apps and data completely hidden',
      'Partial Screen Sharing: Stream or record a specific app window rather than entire screen',
      'Low Light Boost: Third-party apps gain direct access to camera ISP low-light enhancements',
      'OS-level App Archiving: Reclaim up to 60% storage space while preserving documents and credentials'
    ],
    securityHighlightsTh: 'Theft Detection Lock ใช้ AI ตรวจจับการกระชากโทรศัพท์และล็อกหน้าจอทันที',
    securityHighlightsEn: 'Theft Detection Lock uses AI motion models to lock device upon sudden grab & snatch'
  },
  {
    version: 14,
    codeName: 'Upside Down Cake',
    releaseYear: '2023',
    apiLevel: 34,
    taglineTh: 'การแสดงผล Ultra HDR, Health Connect ในตัว และการควบคุมสิทธิ์ที่ละเอียดอ่อน',
    taglineEn: 'Ultra HDR imagery, on-device Health Connect, and granular data permissions',
    featuresTh: [
      'Ultra HDR Photos: รองรับภาพความสว่างสูงเต็มความสามารถหน้าจอ OLED 10-bit',
      'Predictive Back Gesture: มองเห็นหน้าที่จะย้อนกลับไปก่อนปล่อยนิ้ว ช่วยลดการกดย้อนกลับผิด',
      'Per-app Language Preferences: เลือกภาษาไทยในแอพหนึ่ง และภาษาอังกฤษในอีกแอพหนึ่งได้อย่างอิสระ',
      'Health Connect ผนวกเข้าเป็นส่วนหนึ่งของระบบ ไม่ต้องโหลดแอพแยก'
    ],
    featuresEn: [
      'Ultra HDR photography with 10-bit gainmap support on modern OLED screens',
      'Predictive Back Gesture previewing the destination screen before finger lift',
      'Per-app language customization independent of system language',
      'Health Connect natively integrated into system settings'
    ],
    securityHighlightsTh: 'ห้ามติดตั้งแอพเก่าที่สร้างสำหรับ Android เวอร์ชันต่ำกว่า 6.0 ป้องกันมัลแวร์ฝังตัว',
    securityHighlightsEn: 'Blocks installation of legacy apps targeting below Android 6.0 to prevent permission bypass'
  }
];

export const BRAND_ROADMAPS: BrandRoadmap[] = [
  {
    brand: 'Samsung',
    uiName: 'One UI',
    latestVersion: 'One UI 8.0 (Android 16)',
    guaranteedYears: '7 ปี (สำหรับ Galaxy S24/S25, Z Fold6/7) / 6 ปีสำหรับซีรีส์ A รุ่นใหม่',
    policySummaryTh: 'Samsung ยืนหนึ่งเรื่องความต่อเนื่อง ให้การอัปเกรดระบบปฏิบัติการยาวนานสูงสุด 7 ปีเต็มพร้อมแพทช์ความปลอดภัยรายเดือน',
    policySummaryEn: 'Industry leading longevity with up to 7 full OS upgrades and 7 years of monthly security patches.',
    eligibleDevices: [
      { name: 'Galaxy S25 / S25+ / S25 Ultra', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', targetOS: 'Android 16 / One UI 8' },
      { name: 'Galaxy S24 / S24+ / S24 Ultra', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', targetOS: 'Android 16 / One UI 8' },
      { name: 'Galaxy Z Fold6 / Z Flip6', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', targetOS: 'Android 16 / One UI 8' },
      { name: 'Galaxy S23 / S23+ / S23 Ultra / S23 FE', statusTh: 'กำลังปล่อยอัปเดต (Q4)', statusEn: 'Rolling Out (Q4)', targetOS: 'Android 16 / One UI 8' },
      { name: 'Galaxy A55 / A54 / A35 5G', statusTh: 'กำลังปล่อยอัปเดต (Q4)', statusEn: 'Rolling Out (Q4)', targetOS: 'Android 16 / One UI 8' },
      { name: 'Galaxy S20 Series', statusTh: 'สิ้นสุดการสนับสนุน', statusEn: 'End of Life', targetOS: 'Android 13 (Max)' }
    ]
  },
  {
    brand: 'Google',
    uiName: 'Pixel Experience',
    latestVersion: 'Android 16 (Dec 2026 Drop)',
    guaranteedYears: '7 ปีเต็ม (ตั้งแต่ Pixel 8 Series ขึ้นไป)',
    policySummaryTh: 'ได้รับอัปเดตเร็วที่สุดในโลกโดยตรงจาก Google วันแรกที่เปิดตัว พร้อมฟีเจอร์ Pixel Feature Drop ทุกไตรมาส',
    policySummaryEn: 'First-day instant rollout directly from Google with quarterly Pixel Feature Drops and 7-year commitment.',
    eligibleDevices: [
      { name: 'Pixel 10 / 10 Pro / 10 Pro XL', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', targetOS: 'Android 16 / Android 17 Dev' },
      { name: 'Pixel 9 / 9 Pro / 9 Pro XL / 9 Pro Fold', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', targetOS: 'Android 16 / Android 17 Dev' },
      { name: 'Pixel 8 / 8 Pro / 8a', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', targetOS: 'Android 16' },
      { name: 'Pixel 7 / 7 Pro / 7a', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', targetOS: 'Android 16 QPR' },
      { name: 'Pixel 5 / 4a 5G', statusTh: 'สิ้นสุดการสนับสนุน', statusEn: 'End of Life', targetOS: 'Android 14 (Max)' }
    ]
  },
  {
    brand: 'Xiaomi',
    uiName: 'Xiaomi HyperOS',
    latestVersion: 'HyperOS 3.0 (Android 16)',
    guaranteedYears: '4–5 ปี OS + 6 ปีแพทช์ความปลอดภัยสำหรับเรือธง',
    policySummaryTh: 'สถาปัตยกรรมระบบ HyperOS เชื่อมต่อระบบนิเวศน์บ้านอัจฉริยะ รถยนต์ และมือถืออย่างลื่นไหล',
    policySummaryEn: 'Unified IoT architecture interconnecting smart home devices, automobiles, and smartphones.',
    eligibleDevices: [
      { name: 'Xiaomi 15 / 15 Ultra / 14 Ultra', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', targetOS: 'HyperOS 3.0 / Android 16' },
      { name: 'Xiaomi 14 / 14 Pro', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', targetOS: 'HyperOS 3.0 / Android 16' },
      { name: 'Redmi Note 14 Pro+ / POCO F7', statusTh: 'กำลังปล่อยอัปเดต (Q4)', statusEn: 'Rolling Out (Q4)', targetOS: 'HyperOS 3.0 / Android 16' },
      { name: 'Xiaomi 10 Series / Mi 9', statusTh: 'สิ้นสุดการสนับสนุน', statusEn: 'End of Life', targetOS: 'MIUI 13 / Android 12' }
    ]
  },
  {
    brand: 'OPPO',
    uiName: 'ColorOS',
    latestVersion: 'ColorOS 16 (Android 16)',
    guaranteedYears: '4–5 ปี OS + 5–6 ปีแพทช์ความปลอดภัย',
    policySummaryTh: 'เน้นความลื่นไหลด้วย Trinity Engine ปรับแต่งการใช้ RAM และอายุแบตเตอรี่',
    policySummaryEn: 'Trinity Engine computing architecture balancing memory efficiency and prolonged battery health.',
    eligibleDevices: [
      { name: 'Find X8 / Find N5 Series', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', targetOS: 'ColorOS 16' },
      { name: 'Find X7 / Find X7 Ultra', statusTh: 'พร้อมใช้งานแล้ว', statusEn: 'Available Now', targetOS: 'ColorOS 16' },
      { name: 'Reno 13 / Reno 12 Pro 5G', statusTh: 'กำลังปล่อยอัปเดต (Q4)', statusEn: 'Rolling Out (Q4)', targetOS: 'ColorOS 16' }
    ]
  }
];

export const TROUBLESHOOTING_TOPICS: TroubleshootingTopic[] = [
  {
    id: 'parse-error',
    titleTh: 'พบปัญหาในการแยกวิเคราะห์แพ็กเกจ (There was a problem parsing the package)',
    titleEn: 'Parse Error: There Was a Problem Parsing the Package',
    category: 'install_error',
    causeTh: 'เกิดจากไฟล์ APK ดาวน์โหลดมาไม่สมบูรณ์ (ไฟล์ขาดตอน), เวอร์ชัน Android ของเครื่องต่ำกว่าขั้นต่ำที่แอพกำหนด (Min SDK), ตัวติดตั้งแพ็กเกจของระบบไม่มีสิทธิ์เข้าถึง หรือมีเวอร์ชันเดิมที่ติดลายเซ็นคนละคีย์',
    causeEn: 'Occurs when the APK download was interrupted, the device Android OS is below minimum target SDK, Package Installer cache is corrupted, or "Install Unknown Apps" permission is missing.',
    solutionStepsTh: [
      'วิธีที่ 1 (แนะนำที่สุด): ติดตั้งผ่าน "WebAPK / เพิ่มลงในหน้าจอหลัก" ผ่านเบราว์เซอร์ Chrome ในปุ่มด้านบน จะข้ามการตรวจสอบไฟล์ APK และเปิดใช้งานเป็นแอพเต็มจอได้ทันที 100%',
      'วิธีที่ 2 (ดาวน์โหลดใหม่): ลบไฟล์ APK เก่าในโฟลเดอร์ "ดาวน์โหลด" (Downloads) ออกให้หมด แล้วเชื่อมต่อ Wi-Fi เพื่อกดดาวน์โหลดใหม่อีกครั้งให้สมบูรณ์ครบ 100%',
      'วิธีที่ 3 (เปิดสิทธิ์ติดตั้ง): ไปที่ การตั้งค่า (Settings) > แอพ (Apps) > สิทธิ์การเข้าถึงพิเศษ (Special app access) > แตะ "ติดตั้งแอพที่ไม่รู้จัก" (Install unknown apps) > เลือก Chrome หรือ จัดการไฟล์ แล้วเปิด "อนุญาตจากแหล่งนี้"',
      'วิธีที่ 4 (ล้างแคชตัวติดตั้ง): ไปที่ การตั้งค่า > แอพ > แตะจุดสามจุดเลือก "แสดงแอประบบ" > ค้นหา "ตัวติดตั้งแพ็กเกจ" (Package Installer) > ที่เก็บข้อมูล > กด "ล้างแคช" (Clear Cache)',
      'วิธีที่ 5 (ตรวจสอบระบบ Android): ตรวจสอบว่ามือถือของคุณเป็น Android 8.0 ขึ้นไปหรือไม่ (การตั้งค่า > เกี่ยวกับโทรศัพท์ > ข้อมูลซอฟต์แวร์)'
    ],
    solutionStepsEn: [
      'Solution 1 (Recommended): Install via "WebAPK / Add to Home screen" in Chrome; this completely bypasses APK binary parsing and runs as a full-screen native Android app.',
      'Solution 2 (Re-download cleanly): Delete corrupted files in Files > Downloads, connect to stable Wi-Fi, and re-download the package completely.',
      'Solution 3 (Allow Unknown Apps): Settings > Apps > Special app access > Install unknown apps > Toggle ON "Allow from this source" for your browser/file manager.',
      'Solution 4 (Clear Package Installer Cache): Settings > Apps > Show system apps > Package Installer > Storage > Clear Cache.',
      'Solution 5 (Check Android Version): Verify device is running Android 8.0 or above in Settings > About phone > Software information.'
    ],
    brandSpecificNoteTh: 'Xiaomi/Redmi: ให้ปิด "MIUI Optimization / การเพิ่มประสิทธิภาพระบบ" ในตัวเลือกสำหรับนักพัฒนาก่อนติดตั้ง หรือติดตั้งผ่าน WebAPK | Samsung: อนุญาตผ่านแอพ My Files',
    brandSpecificNoteEn: 'Xiaomi: disable "MIUI/HyperOS Optimization" in Developer Options, or use WebAPK directly | Samsung: install via Samsung My Files app'
  },
  {
    id: 'storage-full',
    titleTh: 'พื้นที่จัดเก็บไม่เพียงพอสำหรับการติดตั้ง (Storage Full)',
    titleEn: 'Insufficient Storage for Installation',
    category: 'storage',
    causeTh: 'ไฟล์แพ็กเกจ OTA มักมีขนาด 1.5 - 5 GB แต่ระบบต้องการพื้นที่ว่างสำรองเพิ่มอีก 3-5 GB เพื่อแตกไฟล์และสำรองข้อมูลพาร์ทิชันเดิม',
    causeEn: 'OTA packages range from 1.5GB to 5GB, but Android requires an extra 3-5GB of temporary headroom to unpack images and maintain fallback partitions.',
    solutionStepsTh: [
      'ไปที่ การตั้งค่า (Settings) > การดูแลอุปกรณ์ (Device Care / Storage)',
      'ลบแคชของแอพพลิเคชันที่มีขนาดใหญ่ เช่น TikTok, YouTube, Chrome, Facebook',
      'ลบวิดีโอและไฟล์ในโฟลเดอร์ดาวน์โหลด (Downloads) หรือย้ายรูปภาพขึ้น Google Photos / OneDrive',
      'ตรวจสอบถังขยะ (Trash / Recycle Bin) ในแอพแกลเลอรีและไฟล์ เนื่องจากไฟล์ที่ลบมักจะยังค้างอยู่ 30 วัน',
      'เว้นพื้นที่ว่างขั้นต่ำอย่างน้อย 8-10 GB ก่อนกดติดตั้งใหม่อีกครั้ง'
    ],
    solutionStepsEn: [
      'Open Settings > Device Care / Storage Management',
      'Clear cached data in high-volume apps like TikTok, YouTube, Chrome, and Telegram',
      'Move large video files to cloud backup (Google Photos, Google Drive, or PC)',
      'Empty the Trash / Recycle Bin in the Gallery and Files app (reclaims 30-day pending items)',
      'Ensure at least 8-10GB of contiguous free storage before retrying installation'
    ]
  },
  {
    id: 'install-failed-error',
    titleTh: 'การติดตั้งล้มเหลว / ข้อผิดพลาดขณะดาวน์โหลด (Installation Error)',
    titleEn: 'Installation Failed / OTA Download Interrupted',
    category: 'install_error',
    causeTh: 'สัญญาณเน็ตหลุดระหว่างทาง แคชตัวอัปเดตระบบของ Google Services ขัดข้อง หรือไฟล์ดาวน์โหลดเสียหายระหว่างทาง (Checksum Mismatch)',
    causeEn: 'Network packet drop during transmission, corrupted temporary cache, or Google Play Services OTA downloader token synchronization failure.',
    solutionStepsTh: [
      'ปิดและเปิดเครื่องใหม่ (Restart) 1 รอบ เพื่อล้างหน่วยความจำชั่วคราว',
      'ไปที่ การตั้งค่า (Settings) > แอพ (Apps) > แสดงแอประบบ (Show System Apps)',
      'ค้นหา "อัปเดตซอฟต์แวร์" (Software Update) และ "Google Play Services" > แตะที่ "ที่เก็บข้อมูล" (Storage) > เลือก "ล้างแคช" (Clear Cache)',
      'เชื่อมต่อ Wi-Fi ที่เสถียร (หลีกเลี่ยง Wi-Fi สาธารณะที่มีหน้า Login)',
      'เข้าไปที่ การตั้งค่า > อัปเดตซอฟต์แวร์ แล้วกด "ดาวน์โหลดและติดตั้ง" ใหม่อีกครั้ง'
    ],
    solutionStepsEn: [
      'Perform a clean reboot to flush transient process memory',
      'Navigate to Settings > Apps > toggle "Show system apps"',
      'Locate "Software Update" and "Google Play Services" > Storage > tap "Clear Cache"',
      'Connect to a reliable private 5GHz Wi-Fi network (avoid captive portal public hotspots)',
      'Return to Settings > Software Update and initiate fresh download'
    ]
  },
  {
    id: 'battery-drain-post-update',
    titleTh: 'แบตเตอรี่หมดไวและเครื่องร้อนผิดปกติหลังอัปเดตใหม่',
    titleEn: 'Excessive Battery Drain & Heating After Update',
    category: 'battery',
    causeTh: 'เป็นเรื่องปกติใน 24 - 48 ชั่วโมงแรก! เนื่องจากระบบ Android Runtime (ART) กำลังคอมไพล์โค้ดแอพเบื้องหลัง (dex2oat) และจัดทำดัชนีไฟล์ใหม่ทั้งหมด',
    causeEn: 'Completely normal for the initial 24-48 hours! Android Runtime (ART dex2oat) recompiles ahead-of-time bytecode and re-indexes all user files in the background.',
    solutionStepsTh: [
      'เสียบสายชาร์จทิ้งไว้ข้ามคืน (Overnight Charging) เพื่อให้ระบบรันกระบวนการ background optimization ในขณะที่เครื่องไม่ได้ใช้งาน',
      'อัปเดตแอพพลิเคชันทั้งหมดใน Google Play Store ให้เป็นเวอร์ชันล่าสุด เพื่อรองรับ API ของ Android เวอร์ชันใหม่',
      'หากผ่านไป 3 วันยังไม่ดีขึ้น ให้ไปที่ การดูแลอุปกรณ์ > แบตเตอรี่ ตรวจดูว่ามีแอพใดทำงานเบื้องหลังผิดปกติ แล้วสั่งให้แอพนั้น "เข้าสู่โหมดหลับลึก" (Deep Sleep)'
    ],
    solutionStepsEn: [
      'Leave phone charging overnight while connected to Wi-Fi to allow system dexopt tasks to complete during idle maintenance window',
      'Update all apps in Google Play Store to their latest versions to prevent legacy API compatibility loops',
      'If drain persists after 3 days, inspect Settings > Battery to identify misbehaving background apps and put them into Deep Sleep'
    ]
  },
  {
    id: 'bootloop-guide',
    titleTh: 'เครื่องค้างที่โลโก้ หรือติดลูปเปิดปิดเอง (Bootloop / Soft Brick)',
    titleEn: 'Device Stuck at Logo or Bootlooping',
    category: 'bootloop',
    causeTh: 'เกิดจากการขัดจังหวะขณะแฟลชระบบ ไฟดับ หรือระบบพาร์ทิชันเข้ากันไม่ได้กับข้อมูลผู้ใช้เดิม',
    causeEn: 'System partition write was interrupted, power cut off during bootloader handoff, or incompatible system framework overlays.',
    solutionStepsTh: [
      'อย่าตกใจ! มือถือ Android ยุคใหม่มี A/B Seamless Partition ที่มีระบบสำรอง หากบูตไม่สำเร็จ 3 ครั้งระบบจะพยายามสลับกลับไปพาร์ทิชันเดิมอัตโนมัติ',
      'กดปุ่มลดเสียง (Volume Down) + ปุ่มเปิดเครื่อง (Power) ค้างไว้พร้อมกัน 10-15 วินาที เพื่อบังคับรีสตาร์ต (Force Restart)',
      'การเข้า Recovery Mode เพื่อล้างแคช: ต่อสาย USB เข้ากับคอมพิวเตอร์ จากนั้นกดปุ่มเพิ่มเสียง (Volume Up) + ปุ่มเปิดเครื่องค้างไว้จนกว่าจะเห็นโลโก้ Recovery แล้วเลือก "Wipe cache partition"',
      'หากจำเป็นต้องล้างเครื่อง ให้เลือก "Factory data reset" (ข้อมูลจะถูกล้าง แต่เครื่องจะกลับมาเปิดติด)'
    ],
    solutionStepsEn: [
      'Stay calm! Modern Android employs A/B seamless partitions; after 3 failed boot attempts, the bootloader automatically rolls back to the previous intact slot',
      'Perform hardware force restart: Hold Volume Down + Power buttons simultaneously for 12-15 seconds',
      'Enter Recovery Mode: Plug into PC via USB cable, hold Volume Up + Power until recovery menu shows, then select "Wipe cache partition"',
      'As a last resort for catastrophic corruption, choose "Factory data reset" to restore bootable state'
    ],
    brandSpecificNoteTh: 'Samsung: ต้องเสียบสาย Type-C เข้าคอม/หูฟัง Type-C ก่อนกดปุ่มเข้า Recovery | Pixel: กด Vol Down + Power เข้า Fastboot ก่อนเลือก Recovery',
    brandSpecificNoteEn: 'Samsung: requires USB connection to a PC/audio DAC before pressing Vol Up + Power | Pixel: Vol Down + Power enters Fastboot first'
  }
];

export const BRAND_SETTINGS_GUIDES = [
  {
    brand: 'Samsung (Galaxy)',
    stepsTh: [
      'เปิด "การตั้งค่า" (Settings)',
      'เลื่อนลงมาล่างสุด เลือก "อัปเดตซอฟต์แวร์" (Software Update)',
      'แตะ "ดาวน์โหลดและติดตั้ง" (Download and Install)',
      'เคล็ดลับ: ตรวจสอบ "การอัปเดตระบบ Google Play" ใน การตั้งค่า > ความปลอดภัยและความเป็นส่วนตัว > การอัปเดต'
    ],
    stepsEn: [
      'Open "Settings"',
      'Scroll down and tap "Software Update"',
      'Tap "Download and install"',
      'Tip: Also check "Google Play system update" in Settings > Security and privacy > Updates'
    ]
  },
  {
    brand: 'Google Pixel',
    stepsTh: [
      'เปิด "การตั้งค่า" (Settings)',
      'เลือก "ระบบ" (System) > "การอัปเดตซอฟต์แวร์" (Software updates)',
      'แตะ "การอัปเดตระบบ" (System update)',
      'แตะปุ่ม "ตรวจหาการอัปเดต" (Check for update) ที่มุมขวาล่าง'
    ],
    stepsEn: [
      'Open "Settings"',
      'Tap "System" > "Software updates"',
      'Select "System update"',
      'Tap "Check for update" at the bottom right'
    ]
  },
  {
    brand: 'Xiaomi / Redmi / POCO',
    stepsTh: [
      'เปิด "การตั้งค่า" (Settings)',
      'แตะที่หัวข้อแรก "เกี่ยวกับโทรศัพท์" (About phone)',
      'แตะที่โลโก้ "HyperOS" หรือ "MIUI" วงกลมขนาดใหญ่',
      'แตะปุ่ม "ตรวจหาการอัปเดต" ด้านล่าง'
    ],
    stepsEn: [
      'Open "Settings"',
      'Tap top item "About phone"',
      'Tap the large circular "HyperOS" or "MIUI" logo banner',
      'Tap "Check for updates" at the bottom'
    ]
  },
  {
    brand: 'OPPO / Realme / OnePlus',
    stepsTh: [
      'เปิด "การตั้งค่า" (Settings)',
      'เลื่อนไปที่ "เกี่ยวกับอุปกรณ์" (About device)',
      'แตะที่แถบเวอร์ชัน ColorOS / OxygenOS ด้านบนสุด',
      'ระบบจะตรวจสอบไฟล์ OTA ล่าสุดให้ทันที'
    ],
    stepsEn: [
      'Open "Settings"',
      'Scroll down to "About device"',
      'Tap the top official OS banner (ColorOS / OxygenOS)',
      'The device will immediately poll for new firmware OTA builds'
    ]
  }
];

export const PRE_UPDATE_CHECKLIST_TEMPLATE = [
  {
    id: 'battery-check',
    titleTh: 'ระดับแบตเตอรี่เพียงพอ (แนะนำ >= 50% หรือเสียบชาร์จ)',
    titleEn: 'Adequate Battery Level (>= 50% or plugged into charger)',
    descTh: 'การอัปเดตระบบใช้พลังงาน CPU สูง หากแบตเตอรี่หมดระหว่างเขียนเฟิร์มแวร์อาจทำให้เครื่องเปิดไม่ติด',
    descEn: 'Writing system partitions stresses the SoC. Unexpected shutdown mid-flash risks boot corruption.',
    required: true,
  },
  {
    id: 'wifi-check',
    titleTh: 'เชื่อมต่อเครือข่าย Wi-Fi ที่เสถียร',
    titleEn: 'Connected to Reliable High-Speed Wi-Fi',
    descTh: 'ไฟล์อัปเดตมีขนาดหลายกิกะไบต์ การใช้ Wi-Fi ช่วยป้องกันดาต้ามือถือหมดและไฟล์โหลดไม่สมบูรณ์',
    descEn: 'OTA files span 2GB-5GB; stable broadband prevents packet corruption and cellular data fees.',
    required: true,
  },
  {
    id: 'storage-check',
    titleTh: 'มีพื้นที่จัดเก็บว่างอย่างน้อย 8-10 GB',
    titleEn: 'At Least 8-10 GB of Free Storage Headroom',
    descTh: 'ระบบต้องการพื้นที่แตกไฟล์ OTA และสำรองระบบ A/B พาร์ทิชันก่อนการสลับบูต',
    descEn: 'Required for unpacking sparse system images and staging seamless A/B fallback slots.',
    required: true,
  },
  {
    id: 'cloud-backup',
    titleTh: 'สำรองข้อมูลสำคัญ (รูปภาพ แชท LINE และไฟล์งาน)',
    titleEn: 'Data Backup (Photos, LINE Chats, WhatsApp & Documents)',
    descTh: 'การอัปเดตปกติจะไม่ลบข้อมูล แต่ควรสำรองข้อมูลป้องกันเหตุการณ์ไม่คาดคิดเสมอ',
    descEn: 'Standard updates preserve user files, but cloud/local backup guarantees safety in worst-case events.',
    required: false,
  },
  {
    id: 'pin-memorized',
    titleTh: 'จดจำรหัสผ่าน / PIN ปลดล็อกหน้าจอได้แม่นยำ',
    titleEn: 'Confirm Screen Lock PIN / Password is Known',
    descTh: 'หลังจากรีสตาร์ตเครื่องใหม่ ระบบจะบังคับให้ใส่ PIN ก่อนเสมอ โดยไม่สามารถใช้สแกนนิ้ว/ใบหน้าได้ในครั้งแรก',
    descEn: 'Android disables biometric unlock (fingerprint/face) on the first boot after reboot; PIN is strictly required.',
    required: true,
  },
  {
    id: 'app-updates',
    titleTh: 'อัปเดตแอพใน Google Play Store ให้เป็นเวอร์ชันล่าสุด',
    titleEn: 'Update Installed Apps in Google Play Store',
    descTh: 'ช่วยลดโอกาสแอพเด้งหรือค้างหลังจากระบบปฏิบัติการเปลี่ยนเวอร์ชัน',
    descEn: 'Ensures target SDK compatibility and prevents crash loops with newer Android APIs.',
    required: false,
  }
];
