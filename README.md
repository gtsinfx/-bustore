# Bu Store — ศูนย์ตรวจสอบความปลอดภัยแอนดรอยด์, USB Root Sync & อัปเดตระบบ

**Bu Store** เป็นเว็บแอปพลิเคชันแบบ Full-Stack (React + Express + Firebase + Gemini AI) สำหรับช่วยตรวจสอบความปลอดภัยของอุปกรณ์ Android วิเคราะห์นโยบายที่ล้าหลังหรืออำพรางผู้ใช้ ตรวจสอบไฟล์และสิทธิ์ Root เมื่อเสียบสาย USB กับเครื่องคอมพิวเตอร์ (เน้น **Linux Mint** เป็นหลัก และรองรับ **Windows 11**) รวมถึงติดตามสถานะการอัปเดต OS ตามยี่ห้อและทำงานร่วมกับทีมทดสอบผ่านชุมชน `g.dev/`

---

## ความสามารถหลัก (Key Features)

### 1. USB Live Device Sync & Read-Only Root Inspector (v1.1)
เชื่อมต่อมือถือ Android ผ่านสาย USB เพื่อตรวจสอบข้อมูลเครื่องและระบบไฟล์แบบอ่านอย่างเดียว (Read-Only):
- **Linux Mint Terminal (Primary):** ตั้งค่า ADB + udev rules และซิงก์ข้อมูลเข้า Dashboard แบบเรียลไทม์ผ่าน SSE (`EventSource`)
- **Windows 11 PowerShell Bridge:** รองรับการใช้งานร่วมกับ Android Platform Tools บน Windows 11
- **WebUSB (Fallback Only):** ใช้ตรวจการเชื่อมต่อสาย USB, สถานะ USB Debugging และ ADB Handshake เบื้องต้นบนเบราว์เซอร์ (ไม่ใช้สำหรับ Root Inspection)
- **ลำดับการตรวจ Root (Root Chain):** `adb root` → `adb shell su -c id` → ตรวจจับ **Magisk / KernelSU / APatch**
- **Device Trust Evaluation:** ประเมินความน่าเชื่อถือเป็น `Trusted` / `Known` / `Unknown` / `Suspicious` จาก `serialHash`, `buildFingerprint`, ประวัติใน Firestore และสถานะ SELinux/Root

### 2. Bu Store Shield × Gemini AI Scanner
ป้ายโล่สแกนเชิงลึกด้วย **Gemini AI** (เรียกผ่าน Backend Proxy `/api/gemini/security-scan`):
- ตรวจจับ **ใบอนุญาตปลอม / หมดอายุ / ลายเซ็น Debug หรือ Self-Signed**
- ตรวจจับ **บอทรันรายชั่วโมง** หรือลูปงานอัตโนมัติจาก Log / WorkManager / JobScheduler
- ระบุ **ไฟล์และแคชที่หมดอายุ** พร้อมคะแนนความมั่นใจ (**AI Confidence Score 0–100%**)
- วิเคราะห์ **นโยบายบังคับองค์กร (MDM / Device Admin) และ Family Link** พร้อมอธิบายผลกระทบและขั้นตอนปลดสิทธิ์ด้วยตนเองอย่างถูกต้อง
- สร้าง **Cleanup Proposal** แบบ **Confirmation-Only** (ไม่ลบไฟล์และไม่ถอดถอนนโยบายอัตโนมัติ)

### 3. ตัวตรวจนโยบายแพ็กเกจ & `AndroidManifest.xml`
- ตรวจสอบ Target SDK (`< 34`), Cleartext HTTP Traffic, และพฤติกรรมอำพราง (Cloaked Overlay / Tapjacking)
- วางไฟล์ `AndroidManifest.xml` เพื่อตรวจสิทธิ์และคอมโพเนนต์ที่เปิดเผยทันทีภายในเบราว์เซอร์

### 4. ศูนย์อัปเดตยี่ห้อ, สุขภาพแบตเตอรี่, PWA มือถือ & ชุมชนทีม `g.dev/`
- แดชบอร์ดภาพรวม 8 ยี่ห้อหลัก (Samsung, Google, Xiaomi, OPPO, Realme, Vivo, OnePlus, Nothing)
- กราฟประเมินสุขภาพแบตเตอรี่ 24 ชม., ตัวจำลอง OTA และตารางข้อมูล Android Wikipedia (รองรับแคชออฟไลน์)
- **Mobile PWA Edition (`/mobile`)** และตัวช่วยติดตั้งเดสก์ท็อปสำหรับ Linux Mint (`.sh` / `.desktop`) และ Windows 11 (`.ps1` / `.bat`)
- ระบบสมาชิกทีม `g.dev/` และบันทึกสรุปผลการตรวจบน **Cloud Firestore** (ผูกสิทธิ์ตามบัญชี Google)

---

## มาตรฐานความปลอดภัย (Security & Privacy v1.1)

- **SHA-256 Verified Script Execution:** ไม่มีคำสั่ง `curl | bash` — สคริปต์ Linux Mint และ Windows 11 ดาวน์โหลดมาตรวจสอบ SHA-256 ก่อนรันด้วยตนเอง
- **Ephemeral Pairing Token:** โทเคนจับคู่ USB มีอายุใช้งานจำกัด 15 นาที (TTL) และจำกัดขนาด Payload ที่ `256 KB`
- **Strict Allowlist & Blocked Paths:**
  - **Allowlist (ตรวจสอบและเสนอเข้าคิว Cleanup ได้):** `/data/local/tmp`, `/sdcard/Download`, `/sdcard/Android/data`, `/sdcard/DCIM`
  - **Blocked Paths (ป้องกันพาร์ติชันระบบ ห้ามแก้ไข/ลบ):** `/system`, `/vendor`, `/product`, `/odm`, `/apex`
- **Confirmation Queue เท่านั้น:** แสดง Command Preview ทุกคำสั่งก่อนส่งเข้าคิว และต้องกด `[y/N]` ยืนยันใน Terminal ทุกครั้ง
- **Privacy & Audit Log:**
  - บันทึก Audit Log ไว้ในเครื่องผู้ใช้ (`~/.bustore/audit/` บน Linux Mint หรือ `%USERPROFILE%\.bustore\audit\` บน Windows 11)
  - Cloud Firestore จัดเก็บเฉพาะข้อมูลสรุปและ `serialHash` แบบย่อ **ไม่เก็บ IMEI, Android ID หรือ Serial เต็ม**

---

## เทคโนโลยีที่ใช้ (Tech Stack)

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons, D3, Motion
- **Backend:** Node.js + Express (`server.ts`, `serverUsbSync.ts`), SSE (Server-Sent Events)
- **AI Engine:** `@google/genai` (รันฝั่งเซิร์ฟเวอร์เท่านั้นผ่าน `/api/gemini/security-scan`)
- **Database & Auth:** Firebase Authentication (Google Sign-In) & Cloud Firestore (`firestore.rules` + `firebase-blueprint.json`)
- **Build & Tooling:** Vite, `tsx`, ESLint (`@firebase/eslint-plugin-security-rules`)

---

## โครงสร้างโปรเจกต์ (Project Structure)

```text
.
├── server.ts                  # Express server, Vite middleware, Gemini API & OS installer routes
├── serverUsbSync.ts           # USB pairing sessions, SSE stream, SHA-256 scripts & confirmation queue
├── firestore.rules            # กฎความปลอดภัย Cloud Firestore (Strict ownership & schema validation)
├── firebase-blueprint.json    # โครงสร้างข้อมูลและข้อจำกัดฟิลด์ของ Firestore
├── public/                    # ไฟล์ PWA manifest, ไอคอน และ Service Worker
└── src/
    ├── App.tsx                # โครงหลักแอป, ธีม Light/Dark, สลับภาษา ไทย/EN และโหมด /mobile
    ├── firebase.ts            # ตั้งค่า Firebase SDK และฟังก์ชันทำความสะอาดข้อมูล
    ├── context/
    │   └── FirebaseContext.tsx # จัดการสถานะผู้ใช้และการซิงก์ข้อมูล Firestore
    ├── utils/
    │   └── webUsbAdb.ts       # WebUSB fallback สำหรับตรวจอุปกรณ์และ ADB Handshake เบื้องต้น
    └── components/
        ├── UsbRootSyncPanel.tsx     # แผงซิงก์ USB จริง, Root Chain, Trust Tier & Confirmation Queue
        ├── BuStoreShieldScanner.tsx # ป้ายโล่สแกน Gemini AI, Confidence Score & Cleanup Proposal
        ├── SecurityScanner.tsx      # ศูนย์สแกนแพ็กเกจ, นโยบาย และเชื่อมต่อ USB Root -> Gemini
        ├── ManifestAnalyzer.tsx     # ตัวตรวจวิเคราะห์ AndroidManifest.xml
        ├── HeroStatusCard.tsx       # หน้าแรกและภาพรวมสถานะตามยี่ห้อ
        ├── MobilePwaEdition.tsx     # หน้าจอ PWA เฉพาะมือถือ (/mobile)
        ├── CommunityPortal.tsx      # พอร์ทัลชุมชนทีม g.dev/ และคิว Flag
        └── ...                      # คอมโพเนนต์แบตเตอรี่, OTA Simulator, ตาราง Wikipedia และคู่มือ
```

---

## การติดตั้งและรันใช้งาน (Setup & Development)

คู่มือติดตั้งและแก้ไขปัญหาบน Linux Mint: [docs/linux-installation.md](docs/linux-installation.md)

คู่มือตั้งค่าโฮสต์ Firebase Hosting + Cloud Run: [docs/firebase-cloud-run.md](docs/firebase-cloud-run.md)

### 1. ติดตั้ง Dependencies
```bash
npm install
```

### 2. ตั้งค่าตัวแปรสภาพแวดล้อม (Environment Variables)
ดูตัวอย่างจากไฟล์ `.env.example` แล้วกำหนดค่าในระบบหรือไฟล์ `.env`:
- `GEMINI_API_KEY`: คีย์สำหรับเรียก Gemini AI ฝั่งเซิร์ฟเวอร์
- `APP_URL`: URL ที่ใช้โฮสต์แอปพลิเคชัน (ใช้สร้างลิงก์สคริปต์ USB Sync และตัวติดตั้ง)

### 3. รันโหมดพัฒนา (Development Server พอร์ต 3000)
```bash
npm run dev
```

### 4. ตรวจสอบ TypeScript, Build และรัน Production
```bash
npm run lint    # ตรวจสอบ TypeScript (tsc --noEmit)
npm run build   # สร้าง frontend ใน dist/ และ backend bundle ที่ server.js
npm start       # รัน production server
```

---

## API Endpoints หลัก

- `GET /api/health` — ตรวจสอบสถานะเซิร์ฟเวอร์และการตั้งค่า Gemini
- `POST /api/gemini/security-scan` — ส่งหลักฐานไฟล์/Log/USB Root ให้ Gemini AI วิเคราะห์ความเสี่ยงและสร้าง Cleanup Proposal
- `POST /api/usb-sync/session` — สร้าง Ephemeral Pairing Token พร้อมคำสั่ง SHA-256 Verified สำหรับ Linux Mint / Windows 11
- `GET /api/usb-sync/session/:token/events` — ช่องทาง SSE สำหรับอัปเดตสถานะการเชื่อมต่อ USB แบบเรียลไทม์
- `POST /api/usb-sync/session/:token/telemetry` — รับข้อมูลอุปกรณ์และ Root Posture จากเครื่อง Host (จำกัดขนาดและกรอง Allowlist)
- `POST /api/usb-sync/session/:token/confirm-purge` — สร้าง Command Preview และส่งรายการ Allowlist เข้าคิวรอยืนยัน
- `GET /api/usb-sync/mint.sh`, `/mint.sha256`, `/win11.ps1`, `/win11.sha256` — ดาวน์โหลดสคริปต์และค่า Hash SHA-256 สำหรับตรวจสอบความถูกต้อง
- `GET /api/installers/linux-mint.sh`, `/bustore.desktop`, `/windows11.ps1`, `/windows11.bat` — ตัวติดตั้งแอปเดสก์ท็อปสำหรับ Linux Mint และ Windows 11
