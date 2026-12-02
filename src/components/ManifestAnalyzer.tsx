import React, { useState } from 'react';
import {
  FileCode2,
  Upload,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import { Language } from '../types';

interface ManifestAnalyzerProps {
  language: Language;
  onNotify?: (msg: string) => void;
}

interface ManifestFinding {
  id: string;
  severity: 'critical' | 'high' | 'medium' | 'safe';
  titleTh: string;
  titleEn: string;
  detailTh: string;
  detailEn: string;
}

interface ParsedManifestReport {
  packageName: string;
  versionName: string;
  minSdk: number | null;
  targetSdk: number | null;
  cleartextTraffic: boolean;
  permissions: string[];
  exportedWithoutPermission: number;
  findings: ManifestFinding[];
  score: number;
}

const SAMPLE_RISKY_MANIFEST = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.team.legacy.helper"
    android:versionName="1.4.2">
    <uses-sdk android:minSdkVersion="24" android:targetSdkVersion="31" />
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.BIND_ACCESSIBILITY_SERVICE" />
    <uses-permission android:name="android.permission.QUERY_ALL_PACKAGES" />
    <application
        android:label="Helper Overlay"
        android:usesCleartextTraffic="true">
        <activity android:name=".MainActivity" android:exported="true" />
        <receiver android:name=".SilentBootReceiver" android:exported="true" />
    </application>
</manifest>`;

const SAMPLE_CLEAN_MANIFEST = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="app.bustore.sample.compliant"
    android:versionName="2.6.1">
    <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="35" />
    <uses-permission android:name="android.permission.INTERNET" />
    <application
        android:label="Bu Store Module"
        android:usesCleartextTraffic="false">
        <activity android:name=".MainActivity" android:exported="true" />
    </application>
</manifest>`;

function getAttr(el: Element | null, attrName: string): string | null {
  if (!el) return null;
  return (
    el.getAttribute(`android:${attrName}`) ??
    el.getAttribute(attrName) ??
    el.getAttributeNS('http://schemas.android.com/apk/res/android', attrName)
  );
}

function analyzeManifestXml(xmlText: string): ParsedManifestReport | { error: string } {
  const trimmed = xmlText.trim();
  if (!trimmed) {
    return { error: 'Empty XML input' };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(trimmed, 'application/xml');
  const parseError = doc.querySelector('parsererror');
  const manifestEl = doc.querySelector('manifest');

  if (parseError || !manifestEl) {
    return { error: 'Invalid AndroidManifest.xml syntax' };
  }

  const packageName = manifestEl.getAttribute('package') || 'unknown.package';
  const versionName = getAttr(manifestEl, 'versionName') || '1.0';
  const usesSdk = doc.querySelector('uses-sdk');
  const minSdkRaw = getAttr(usesSdk, 'minSdkVersion');
  const targetSdkRaw = getAttr(usesSdk, 'targetSdkVersion');
  const minSdk = minSdkRaw ? parseInt(minSdkRaw, 10) : null;
  const targetSdk = targetSdkRaw ? parseInt(targetSdkRaw, 10) : null;

  const appEl = doc.querySelector('application');
  const cleartextAttr = getAttr(appEl, 'usesCleartextTraffic');
  const cleartextTraffic = cleartextAttr === 'true';

  const permEls = Array.from(doc.querySelectorAll('uses-permission, uses-permission-sdk-23'));
  const permissions = permEls
    .map((el) => getAttr(el, 'name') || '')
    .filter(Boolean);

  const componentEls = Array.from(doc.querySelectorAll('service, receiver, provider'));
  const exportedWithoutPermission = componentEls.filter((el) => {
    const exported = getAttr(el, 'exported');
    const perm = getAttr(el, 'permission');
    return exported === 'true' && !perm;
  }).length;

  const findings: ManifestFinding[] = [];
  let penalty = 0;

  if (targetSdk !== null && targetSdk < 34) {
    penalty += 30;
    findings.push({
      id: 'outdated-sdk',
      severity: 'critical',
      titleTh: `Target SDK ล้าสมัย (API ${targetSdk}) — ต่ำกว่าเกณฑ์ Android 14/15 (API 34+)`,
      titleEn: `Outdated Target SDK (API ${targetSdk}) — Below Android 14/15 Policy (API 34+)`,
      detailTh: 'แอพที่ตั้ง targetSdkVersion ต่ำกว่า 34 อาจหลีกเลี่ยงระบบจำกัดสิทธิ์เบื้องหลังและการแจ้งเตือนมาตรฐาน Android Developer 2.6+',
      detailEn: 'Targeting below API 34 bypasses modern runtime permission and foreground service restrictions.',
    });
  } else if (targetSdk === null) {
    penalty += 15;
    findings.push({
      id: 'missing-sdk',
      severity: 'medium',
      titleTh: 'ไม่พบแท็ก <uses-sdk android:targetSdkVersion>',
      titleEn: 'Missing <uses-sdk android:targetSdkVersion> declaration',
      detailTh: 'ควรระบุ targetSdkVersion="35" ให้ชัดเจนใน Manifest เพื่อตรวจสอบมาตรฐานความเข้ากันได้',
      detailEn: 'Explicitly declare targetSdkVersion="35" in AndroidManifest.xml or Gradle build config.',
    });
  }

  if (cleartextTraffic) {
    penalty += 20;
    findings.push({
      id: 'cleartext',
      severity: 'high',
      titleTh: 'เปิดใช้งาน usesCleartextTraffic="true" (รับส่ง HTTP ไม่เข้ารหัส)',
      titleEn: 'Cleartext HTTP Enabled (usesCleartextTraffic="true")',
      detailTh: 'เสี่ยงต่อการดักจับข้อมูลระหว่างทาง (MITM) ควรเปลี่ยนเป็น false และบังคับ HTTPS',
      detailEn: 'Permits unencrypted HTTP network requests. Enforce HTTPS via usesCleartextTraffic="false".',
    });
  }

  const hasOverlay = permissions.some((p) => p.includes('SYSTEM_ALERT_WINDOW'));
  const hasAccessibility = permissions.some((p) => p.includes('BIND_ACCESSIBILITY_SERVICE'));
  const hasQueryAll = permissions.some((p) => p.includes('QUERY_ALL_PACKAGES'));

  if (hasOverlay || hasAccessibility) {
    penalty += 25;
    findings.push({
      id: 'cloaked-overlay',
      severity: 'high',
      titleTh: 'ตรวจพบสิทธิ์เสี่ยงอำพรางหน้าจอ (Overlay / Accessibility)',
      titleEn: 'Cloaking-Prone Permissions Detected (Overlay / Accessibility)',
      detailTh: 'สิทธิ์ SYSTEM_ALERT_WINDOW หรือ BIND_ACCESSIBILITY_SERVICE ต้องมีคำชี้แจงชัดเจน มิฉะนั้นเข้าข่ายอำพรางผู้ใช้ (Tapjacking)',
      detailEn: 'Overlay and Accessibility bindings require strict user-facing disclosure to prevent UI cloaking.',
    });
  }

  if (hasQueryAll) {
    penalty += 10;
    findings.push({
      id: 'query-all',
      severity: 'medium',
      titleTh: 'ขอสิทธิ์ QUERY_ALL_PACKAGES สแกนรายชื่อแอพทั้งหมด',
      titleEn: 'Broad Package Visibility (QUERY_ALL_PACKAGES)',
      detailTh: 'ควรเปลี่ยนมาใช้แท็ก <queries> เฉพาะแพ็กเกจที่จำเป็นตามนโยบาย Play Visibility',
      detailEn: 'Replace broad QUERY_ALL_PACKAGES with scoped <queries> declarations.',
    });
  }

  if (exportedWithoutPermission > 0) {
    penalty += 15;
    findings.push({
      id: 'exported-comp',
      severity: 'medium',
      titleTh: `พบ Service/Receiver เปิด exported="true" โดยไม่มี Permission (${exportedWithoutPermission} จุด)`,
      titleEn: `${exportedWithoutPermission} Exported Service/Receiver Without Permission Guard`,
      detailTh: 'คอมโพเนนต์ที่เปิด exported="true" โดยไม่กำหนด android:permission อาจถูกแอพอื่นเรียกทำงานแฝงได้',
      detailEn: 'Add android:permission or set android:exported="false" on internal components.',
    });
  }

  if (findings.length === 0) {
    findings.push({
      id: 'all-clear',
      severity: 'safe',
      titleTh: 'ผ่านเกณฑ์ความโปร่งใส Android Developer 2.6+ ครบถ้วน',
      titleEn: 'Manifest Passes Android Developer 2.6+ Policy Audit',
      detailTh: 'Target SDK ทันสมัย ปิด Cleartext HTTP และไม่พบสิทธิ์อำพรางผู้ใช้หรือคอมโพเนนต์เปิดโล่ง',
      detailEn: 'Modern Target SDK, HTTPS enforced, and zero cloaking or unprotected exported components.',
    });
  }

  return {
    packageName,
    versionName,
    minSdk,
    targetSdk,
    cleartextTraffic,
    permissions,
    exportedWithoutPermission,
    findings,
    score: Math.max(15, 100 - penalty),
  };
}

export const ManifestAnalyzer: React.FC<ManifestAnalyzerProps> = ({ language, onNotify }) => {
  const isThai = language === 'th';
  const [xmlInput, setXmlInput] = useState<string>(SAMPLE_RISKY_MANIFEST);
  const [report, setReport] = useState<ParsedManifestReport | null>(() => {
    const initial = analyzeManifestXml(SAMPLE_RISKY_MANIFEST);
    return 'error' in initial ? null : initial;
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runAnalysis = (sourceXml: string) => {
    const res = analyzeManifestXml(sourceXml);
    if ('error' in res) {
      setErrorMsg(
        isThai
          ? 'รูปแบบ XML ไม่ถูกต้อง กรุณาตรวจสอบไฟล์ AndroidManifest.xml อีกครั้ง'
          : res.error
      );
      setReport(null);
    } else {
      setErrorMsg(null);
      setReport(res);
      if (onNotify) {
        onNotify(
          isThai
            ? `วิเคราะห์ Manifest ${res.packageName} เสร็จสิ้น (${res.score}/100)`
            : `Analyzed ${res.packageName} (${res.score}/100)`
        );
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setErrorMsg(isThai ? 'ไฟล์ใหญ่เกิน 512 KB' : 'Manifest XML exceeds 512 KB limit.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setXmlInput(text);
      runAnalysis(text);
    };
    reader.readAsText(file);
  };

  return (
    <div className="bg-white dark:bg-[#161B22] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-[#2C3542]">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] mb-1">
            <FileCode2 className="w-4 h-4" />
            <span>Client-Side XML Parser · Zero External Data Sent</span>
          </div>
          <h3 className="text-lg font-extrabold text-[#1E242B] dark:text-slate-100">
            {isThai
              ? 'ตรวจวิเคราะห์ไฟล์ AndroidManifest.xml จริง'
              : 'Live AndroidManifest.xml Policy Analyzer'}
          </h3>
          <p className="text-xs text-[#475569] dark:text-slate-300 mt-0.5">
            {isThai
              ? 'วางโค้ดหรืออัปโหลดไฟล์ AndroidManifest.xml เพื่อตรวจสอบ Target SDK, HTTP และสิทธิ์อำพรางบนเครื่องของคุณทันที'
              : 'Paste or upload AndroidManifest.xml locally to audit Target SDK, cleartext HTTP, and overlay permissions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setXmlInput(SAMPLE_RISKY_MANIFEST);
              runAnalysis(SAMPLE_RISKY_MANIFEST);
            }}
            className="px-3 py-1.5 text-xs font-semibold bg-[#F4F6F9] dark:bg-[#1A1F26] hover:bg-[#EBEEF3] dark:hover:bg-[#232A34] text-[#1E242B] dark:text-slate-200 border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl transition-colors"
          >
            {isThai ? 'ตัวอย่าง: มีจุดเสี่ยง' : 'Sample: Risky'}
          </button>
          <button
            type="button"
            onClick={() => {
              setXmlInput(SAMPLE_CLEAN_MANIFEST);
              runAnalysis(SAMPLE_CLEAN_MANIFEST);
            }}
            className="px-3 py-1.5 text-xs font-semibold bg-[#F4F6F9] dark:bg-[#1A1F26] hover:bg-[#EBEEF3] dark:hover:bg-[#232A34] text-[#1E242B] dark:text-slate-200 border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl transition-colors"
          >
            {isThai ? 'ตัวอย่าง: ผ่านเกณฑ์' : 'Sample: Compliant'}
          </button>
          <label className="cursor-pointer px-3.5 py-1.5 text-xs font-semibold bg-[#EBF5FA] dark:bg-[#152B39] hover:bg-[#DCEEF7] text-[#136F9D] dark:text-[#38BDF8] border border-[#136F9D]/30 rounded-xl flex items-center gap-1.5 transition-colors">
            <Upload className="w-3.5 h-3.5" />
            <span>{isThai ? 'อัปโหลด .XML' : 'Upload .XML'}</span>
            <input type="file" accept=".xml,text/xml,application/xml" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 space-y-3">
          <textarea
            rows={11}
            value={xmlInput}
            onChange={(e) => setXmlInput(e.target.value)}
            spellCheck={false}
            placeholder="<manifest ...>"
            className="w-full p-3.5 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl text-xs font-mono text-[#1E242B] dark:text-slate-100 focus:outline-none focus:border-[#136F9D]"
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setXmlInput('');
                setReport(null);
                setErrorMsg(null);
              }}
              className="px-3.5 py-2 text-xs font-semibold text-[#475569] dark:text-slate-300 hover:text-[#1E242B] dark:hover:text-white bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isThai ? 'ล้างข้อความ' : 'Clear'}</span>
            </button>

            <button
              type="button"
              onClick={() => runAnalysis(xmlInput)}
              className="min-h-[42px] px-5 py-2 bg-[#136F9D] hover:bg-[#0E567A] text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isThai ? 'วิเคราะห์ Manifest ทันที' : 'Analyze Manifest'}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          {errorMsg && (
            <div className="p-4 bg-[#FEF2F2] dark:bg-red-950/30 border border-[#FECACA] dark:border-red-900 rounded-2xl text-xs font-medium text-[#B91C1C] dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {report && (
            <div className="bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#2C3542]">
                <div className="min-w-0">
                  <div className="text-xs text-[#64748B] dark:text-slate-400">Package ID</div>
                  <div className="text-sm font-bold font-mono text-[#1E242B] dark:text-slate-100 truncate">
                    {report.packageName}
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-slate-300 font-mono mt-0.5">
                    Target SDK: {report.targetSdk ?? 'N/A'} · Min SDK: {report.minSdk ?? 'N/A'} · Cleartext:{' '}
                    {report.cleartextTraffic ? 'true' : 'false'}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                    {isThai ? 'คะแนน Manifest' : 'Score'}
                  </div>
                  <div
                    className={`text-2xl font-black font-mono tabular-nums ${
                      report.score >= 85
                        ? 'text-[#15803D] dark:text-emerald-400'
                        : report.score >= 60
                          ? 'text-[#B45309] dark:text-amber-400'
                          : 'text-[#B91C1C] dark:text-red-400'
                    }`}
                  >
                    {report.score}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {report.findings.map((f) => {
                  const Icon =
                    f.severity === 'safe'
                      ? CheckCircle2
                      : f.severity === 'critical'
                        ? ShieldAlert
                        : f.severity === 'high'
                          ? EyeOff
                          : AlertTriangle;
                  const color =
                    f.severity === 'safe'
                      ? 'text-[#15803D] dark:text-emerald-400'
                      : f.severity === 'critical'
                        ? 'text-[#B91C1C] dark:text-red-400'
                        : f.severity === 'high'
                          ? 'text-[#C2410C] dark:text-orange-400'
                          : 'text-[#B45309] dark:text-amber-400';

                  return (
                    <div
                      key={f.id}
                      className="p-3 bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl"
                    >
                      <div className={`flex items-start gap-2 text-xs font-bold ${color}`}>
                        <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{isThai ? f.titleTh : f.titleEn}</span>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-slate-300 mt-1 leading-relaxed">
                        {isThai ? f.detailTh : f.detailEn}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
