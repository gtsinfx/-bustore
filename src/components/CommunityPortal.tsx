import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Code2,
  LogIn,
  ShieldCheck,
  Sparkles,
  Users,
  BookOpen,
  BadgeCheck,
  Flag,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  BrandId,
  CommunityFlagCategory,
  CommunityFocusTrack,
  CommunityMemberTier,
  Language,
} from '../types';
import { useFirebase } from '../context/FirebaseContext';
import { BLUEPRINT_LIMITS } from '../firebase';
import { DEV_GOOGLE_26_PROFILE_PNG, ProfileSubject } from '../utils/developerProfileAsset';

interface CommunityPortalProps {
  language: Language;
  selectedBrand: BrandId;
  onNotify: (msg: string) => void;
  onOpenProfile: (subject?: Partial<ProfileSubject>) => void;
}

export const CommunityPortal: React.FC<CommunityPortalProps> = ({
  language,
  selectedBrand,
  onNotify,
  onOpenProfile,
}) => {
  const isThai = language === 'th';
  const {
    user,
    isAdmin,
    signInWithGoogle,
    isSigningIn,
    communityProfile,
    communityDirectory,
    communityFlags,
    saveCommunityProfile,
    submitCommunityFlag,
    moderateCommunityFlag,
    deleteCommunityFlag,
  } = useFirebase();

  const [handle, setHandle] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [focusTrack, setFocusTrack] = useState<CommunityFocusTrack>('policy_audit');
  const [primaryBrand, setPrimaryBrand] = useState<BrandId>(selectedBrand);
  const [memberTier, setMemberTier] = useState<CommunityMemberTier>('contributor');
  const [bio, setBio] = useState('');
  const [acceptedGuidelines, setAcceptedGuidelines] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Small-team internal policy flagging state
  const [flagAppName, setFlagAppName] = useState('');
  const [flagPackage, setFlagPackage] = useState('');
  const [flagCategory, setFlagCategory] = useState<CommunityFlagCategory>('cloaked_behavior');
  const [flagNote, setFlagNote] = useState('');
  const [flagError, setFlagError] = useState<string | null>(null);
  const [isFlagging, setIsFlagging] = useState(false);

  useEffect(() => {
    if (communityProfile) {
      setHandle(communityProfile.handle);
      setDisplayName(communityProfile.displayName);
      setFocusTrack(communityProfile.focusTrack);
      setPrimaryBrand(communityProfile.primaryBrand);
      setMemberTier(communityProfile.memberTier);
      setBio(communityProfile.bio);
      setAcceptedGuidelines(communityProfile.acceptedGuidelines);
    } else if (user) {
      const baseHandle = (user.email?.split('@')[0] || user.displayName || 'android_dev')
        .replace(/[^a-zA-Z0-9_.-]/g, '_')
        .slice(0, 24);
      setHandle((prev) => prev || baseHandle);
      setDisplayName((prev) => prev || (user.displayName || 'Android Developer').slice(0, 64));
      setPrimaryBrand(selectedBrand);
    }
  }, [communityProfile, user, selectedBrand]);

  const guidelines = [
    {
      titleTh: '1. ความโปร่งใสและไม่ซ่อนเร้น (Zero Cloaking Policy)',
      titleEn: '1. Transparency & Zero Cloaking',
      descTh:
        'สมาชิกในทีมทดสอบต้องไม่เผยแพร่หรือสนับสนุนแอพที่มี Overlay อำพรางผู้ใช้ หรือหลีกเลี่ยงระบบสิทธิ์ Android ปัจจุบัน',
      descEn:
        'Team members must not distribute or endorse hidden UI overlays, deceptive permission prompts, or SDK evasion.',
    },
    {
      titleTh: '2. มุ่งเน้นงานตรวจสอบภายใน (Verified Evidence)',
      titleEn: '2. Internal Evidence-Based Review',
      descTh:
        'การแจ้งเตือนในทีมต้องระบุชื่อแพ็กเกจและข้อสังเกตเชิงเทคนิค (เช่น Target SDK หรือ Manifest flag) เพื่อการปรับปรุงร่วมกันอย่างสร้างสรรค์',
      descEn:
        'Internal reviews must cite verifiable package IDs and Manifest observations constructively.',
    },
    {
      titleTh: '3. เคารพและช่วยเหลือกันในชุมชน (g.dev/ Etiquette)',
      titleEn: '3. Constructive Developer Conduct',
      descTh:
        'สื่อสารอย่างมืออาชีพ แลกเปลี่ยนแนวทางแก้ไขปัญหา Android Developer 2.6+ ตามมาตรฐานชุมชน g.dev/',
      descEn:
        'Collaborate respectfully following standard Google Developer Community Program etiquette.',
    },
    {
      titleTh: '4. ปกป้องความเป็นส่วนตัวของบัญชี (PII Protection)',
      titleEn: '4. Privacy & Identity Hygiene',
      descTh:
        'รายชื่อสมาชิกใน Directory จะแสดงเฉพาะ Handle สายงาน และยี่ห้อหลัก โดยไม่เปิดเผยอีเมลส่วนตัวต่อผู้อื่น',
      descEn:
        'The team directory only renders your Handle, Track, and Brand while keeping personal emails strictly private.',
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!user) {
      await signInWithGoogle();
      return;
    }

    const cleanHandle = handle.trim();
    if (
      cleanHandle.length < BLUEPRINT_LIMITS.HANDLE_MIN ||
      cleanHandle.length > BLUEPRINT_LIMITS.HANDLE_MAX ||
      !BLUEPRINT_LIMITS.HANDLE_REGEX.test(cleanHandle)
    ) {
      setFormError(
        isThai
          ? 'Handle ต้องยาว 3–32 ตัวอักษร และใช้ได้เฉพาะภาษาอังกฤษ ตัวเลข _ . -'
          : 'Handle must be 3–32 characters using letters, numbers, _, ., or -.'
      );
      return;
    }

    if (displayName.trim().length < 2) {
      setFormError(
        isThai ? 'กรุณากรอกชื่อที่แสดงอย่างน้อย 2 ตัวอักษร' : 'Display name is too short.'
      );
      return;
    }

    if (!acceptedGuidelines) {
      setFormError(
        isThai
          ? 'กรุณายอมรับระเบียบการเข้าร่วมชุมชน Bu Store ก่อนลงทะเบียน'
          : 'Please accept the Bu Store Community Guidelines before joining.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await saveCommunityProfile({
        handle: cleanHandle,
        displayName: displayName.trim(),
        focusTrack,
        primaryBrand,
        memberTier,
        acceptedGuidelines,
        bio: bio.trim(),
      });
      onNotify(
        isThai
          ? `ลงทะเบียนโปรไฟล์สมาชิก @${cleanHandle} บน Bu Store สำเร็จแล้ว`
          : `Saved g.dev-style community profile @${cleanHandle}`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitFlag = async (e: React.FormEvent) => {
    e.preventDefault();
    setFlagError(null);

    if (!user) {
      await signInWithGoogle();
      return;
    }

    setIsFlagging(true);
    try {
      await submitCommunityFlag({
        appName: flagAppName,
        packageName: flagPackage,
        category: flagCategory,
        note: flagNote,
      });
      setFlagAppName('');
      setFlagPackage('');
      setFlagNote('');
      onNotify(
        isThai
          ? 'ส่งเคสเข้าคิวตรวจสอบของทีมเรียบร้อยแล้ว (รอผู้ดูแลอนุมัติ)'
          : 'Submitted policy note to team moderation queue (pending review).'
      );
    } catch (err) {
      setFlagError(err instanceof Error ? err.message : 'Unable to submit case');
    } finally {
      setIsFlagging(false);
    }
  };

  const trackLabel = (t: CommunityFocusTrack) => {
    switch (t) {
      case 'policy_audit':
        return isThai ? 'ตรวจนโยบาย & ป้องกันอำพราง' : 'Policy Audit';
      case 'app_security':
        return isThai ? 'ความปลอดภัยแอพ 2.6+' : 'App Security';
      case 'os_updates':
        return isThai ? 'อัปเดต OS ตามยี่ห้อ' : 'OS Updates';
      case 'ui_ux':
        return isThai ? 'ออกแบบ UI/UX' : 'UI/UX Design';
      case 'qa_tester':
        return isThai ? 'ทดสอบทีมย่อย QA' : 'Team QA';
    }
  };

  return (
    <section
      id="community"
      className="py-10 bg-white dark:bg-[#121519] border-t border-[#E2E8F0] dark:border-[#2C3542] transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Centered g.dev/ Header with Facebook Blue Perimeter */}
        <div className="bg-white dark:bg-[#161B22] border-2 border-[#1877F2] rounded-3xl overflow-hidden shadow-xs">
          <div className="h-1.5 bg-[#1877F2]" />
          <div className="p-6 sm:p-8 flex flex-col items-center text-center max-w-3xl mx-auto">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#136F9D] dark:text-[#38BDF8] mb-2">
              <Code2 className="w-4 h-4" />
              <span>Bu Store Pilot Team</span>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span className="font-mono">g.dev/ Community Standard</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E242B] dark:text-slate-100 tracking-tight text-balance">
              {isThai
                ? 'ระเบียบการรับสมัคร & ชุมชนทีมทดสอบ Bu Store'
                : 'Bu Store Team Directory, Charter & Policy Moderation'}
            </h2>
            <p className="text-sm text-[#475569] dark:text-slate-300 mt-2 leading-relaxed">
              {isThai
                ? 'พื้นที่ทำงานร่วมกันสำหรับทีมย่อย เพื่อลงทะเบียนโปรไฟล์สมาชิก g.dev/ ดูรายชื่อทีมทดสอบ และส่งเคสตรวจสอบเข้าคิวอนุมัติของผู้ดูแล'
                : 'Small-team workspace for g.dev-style member directory, charter compliance, and admin-moderated policy review notes.'}
            </p>
          </div>
          <div className="h-1.5 bg-[#1877F2]" />
        </div>

        {/* Registration & Guidelines Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white dark:bg-[#161B22] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-6 space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-[#E2E8F0] dark:border-[#2C3542]">
                <BookOpen className="w-5 h-5 text-[#136F9D] dark:text-[#38BDF8]" />
                <h3 className="text-base font-bold text-[#1E242B] dark:text-slate-100">
                  {isThai ? 'ระเบียบการรับสมัครและจรรยาบรรณสมาชิก' : 'Community Charter & Guidelines'}
                </h3>
              </div>

              <div className="space-y-4">
                {guidelines.map((rule) => (
                  <div
                    key={rule.titleEn}
                    className="p-4 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl"
                  >
                    <h4 className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                      {isThai ? rule.titleTh : rule.titleEn}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-1 leading-relaxed">
                      {isThai ? rule.descTh : rule.descEn}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Participation Tiers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl">
                <div className="flex items-center gap-2 text-xs font-bold text-[#136F9D] dark:text-[#38BDF8] mb-1">
                  <Users className="w-4 h-4" />
                  <span>Tier 1 · Explorer</span>
                </div>
                <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                  {isThai
                    ? 'สำหรับผู้ทดสอบทั่วไป ติดตามสถานะอัปเดตตามยี่ห้อและบันทึกผลสแกนส่วนตัว'
                    : 'Follow brand roadmaps and persist personal security checks.'}
                </p>
              </div>

              <div className="p-5 bg-[#EBF5FA] dark:bg-[#152B39] border border-[#136F9D]/25 rounded-2xl">
                <div className="flex items-center gap-2 text-xs font-bold text-[#136F9D] dark:text-[#38BDF8] mb-1">
                  <Award className="w-4 h-4" />
                  <span>Tier 2 · Contributor</span>
                </div>
                <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                  {isThai
                    ? 'สำหรับนักพัฒนาและทีม QA ส่งเคสตรวจสอบเข้าคิวทีมและวิเคราะห์ Manifest'
                    : 'Submit policy findings to the moderation queue and test API 35 manifests.'}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            {communityProfile ? (
              <div className="bg-[#136F9D] text-white rounded-3xl p-6 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenProfile({
                          displayName: communityProfile.displayName,
                          handle: communityProfile.handle,
                          subtitle: `Bu Store · g.dev/ ${communityProfile.memberTier}`,
                        })
                      }
                      title={
                        isThai
                          ? 'แตะเพื่อเปิดดูรูปโปรไฟล์ Developer Google 2.6 และโหลดลงอุปกรณ์'
                          : 'Tap to view & download Developer Google 2.6 profile picture'
                      }
                      className="w-14 h-14 rounded-2xl bg-white p-1 flex items-center justify-center shrink-0 border-2 border-[#3DDC84] hover:scale-105 transition-transform shadow-sm"
                    >
                      <img
                        src={DEV_GOOGLE_26_PROFILE_PNG}
                        alt="Developer Google 2.6 Profile"
                        className="w-full h-full object-cover rounded-xl"
                      />
                    </button>
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-white/90 font-medium">
                        <BadgeCheck className="w-4 h-4" />
                        <span>Developer Google 2.6 · g.dev/ Member Pass</span>
                      </div>
                      <h3 className="text-xl font-extrabold mt-0.5">
                        {communityProfile.displayName}
                      </h3>
                      <div className="text-xs font-mono text-white/90">
                        @{communityProfile.handle} · {communityProfile.memberTier}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold bg-white/20 px-3 py-1 rounded-lg">
                    {communityProfile.primaryBrand}
                  </span>
                </div>
                {communityProfile.bio && (
                  <p className="mt-4 pt-3 border-t border-white/20 text-xs sm:text-sm text-white/95 leading-relaxed">
                    {communityProfile.bio}
                  </p>
                )}
                <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between gap-3 text-xs">
                  <span className="text-white/90">
                    {isThai
                      ? 'แตะรูปโปรไฟล์เพื่อดูขนาดเต็มและบันทึกลงอุปกรณ์'
                      : 'Tap avatar to view & save profile image to device'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenProfile({
                        displayName: communityProfile.displayName,
                        handle: communityProfile.handle,
                        subtitle: `Bu Store · g.dev/ ${communityProfile.memberTier}`,
                      })
                    }
                    className="px-3 py-1.5 bg-white text-[#136F9D] font-bold rounded-xl hover:bg-[#EBF5FA] transition-colors shrink-0"
                  >
                    {isThai ? 'เปิดดู & โหลดรูป 2.6' : 'View & Save 2.6'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenProfile({
                        displayName: user?.displayName || 'Developer Google 2.6',
                        handle: user?.email?.split('@')[0] || 'android_dev_26',
                        subtitle: 'Android Developer News 2.6 · g.dev/ Profile',
                      })
                    }
                    className="w-14 h-14 rounded-2xl bg-white p-1 border-2 border-[#3DDC84] flex items-center justify-center shrink-0 hover:scale-105 transition-transform shadow-xs"
                  >
                    <img
                      src={DEV_GOOGLE_26_PROFILE_PNG}
                      alt="Developer Google 2.6 Profile"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </button>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#136F9D] dark:text-[#38BDF8]">
                      Developer Google 2.6
                    </div>
                    <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100 truncate">
                      {isThai ? 'รูปโปรไฟล์มาตรฐาน Developer 2.6 ของแท้' : 'Authentic Developer Google 2.6 Avatar'}
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-slate-400">
                      {isThai ? 'เปิดดูเพื่อบันทึกลงอุปกรณ์ได้ทันที' : 'Open to preview & save directly to your device'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenProfile({
                      displayName: user?.displayName || 'Developer Google 2.6',
                      handle: user?.email?.split('@')[0] || 'android_dev_26',
                      subtitle: 'Android Developer News 2.6 · g.dev/ Profile',
                    })
                  }
                  className="min-h-[38px] px-3.5 py-2 bg-[#136F9D] hover:bg-[#0E567A] text-white text-xs font-semibold rounded-xl transition-colors shrink-0"
                >
                  {isThai ? 'ดู & โหลดรูป' : 'View & Save'}
                </button>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="bg-white dark:bg-[#161B22] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#2C3542]">
                <div>
                  <h3 className="text-base font-bold text-[#1E242B] dark:text-slate-100">
                    {communityProfile
                      ? isThai
                        ? 'อัปเดตโปรไฟล์ชุมชน Bu Store'
                        : 'Update Developer Profile'
                      : isThai
                        ? 'ลงทะเบียนเข้าร่วมชุมชน (g.dev/ Profile)'
                        : 'Register Developer Profile'}
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                    {isThai
                      ? 'ข้อมูลสมาชิกจัดเก็บอย่างปลอดภัยบน Cloud Firestore'
                      : 'Stored securely in Cloud Firestore under your Google account.'}
                  </p>
                </div>
                <Sparkles className="w-5 h-5 text-[#136F9D] dark:text-[#38BDF8]" />
              </div>

              {!user && (
                <div className="p-4 bg-[#EBF5FA] dark:bg-[#152B39] border border-[#136F9D]/25 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-[#1E242B] dark:text-slate-100">
                    {isThai
                      ? 'กรุณาเข้าสู่ระบบด้วย Google ก่อนบันทึกโปรไฟล์สมาชิก'
                      : 'Sign in with Google to activate and persist your membership.'}
                  </div>
                  <button
                    type="button"
                    onClick={() => signInWithGoogle()}
                    disabled={isSigningIn}
                    className="min-h-[40px] px-4 py-2 bg-[#136F9D] hover:bg-[#0E567A] text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>{isThai ? 'ล็อกอิน Google' : 'Google Sign-In'}</span>
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1E242B] dark:text-slate-200 mb-1.5">
                    {isThai ? 'ชื่อที่แสดง (Display Name)' : 'Display Name'}
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.DISPLAY_NAME_MAX}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Somchai Dev"
                    className="w-full min-h-[42px] px-3.5 py-2 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-sm text-[#1E242B] dark:text-slate-100 focus:outline-none focus:border-[#136F9D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E242B] dark:text-slate-200 mb-1.5">
                    {isThai ? 'Handle (g.dev/ Style)' : 'Developer Handle'}
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.HANDLE_MAX}
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="somchai_android"
                    className="w-full min-h-[42px] px-3.5 py-2 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-sm font-mono text-[#1E242B] dark:text-slate-100 focus:outline-none focus:border-[#136F9D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1E242B] dark:text-slate-200 mb-1.5">
                    {isThai ? 'สายงานที่สนใจ' : 'Focus Track'}
                  </label>
                  <select
                    value={focusTrack}
                    onChange={(e) => setFocusTrack(e.target.value as CommunityFocusTrack)}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-sm text-[#1E242B] dark:text-slate-100 focus:outline-none focus:border-[#136F9D]"
                  >
                    <option value="policy_audit">{isThai ? 'ตรวจนโยบาย & ป้องกันการอำพราง' : 'Policy & Cloaking Audit'}</option>
                    <option value="app_security">{isThai ? 'ความปลอดภัยแอพ Android 2.6+' : 'Android App Security'}</option>
                    <option value="os_updates">{isThai ? 'ติดตามอัปเดต OS ตามยี่ห้อ' : 'OEM OS Updates'}</option>
                    <option value="ui_ux">{isThai ? 'ออกแบบ UI/UX มือถือ' : 'Mobile UI/UX Design'}</option>
                    <option value="qa_tester">{isThai ? 'ทดสอบทีมย่อย QA' : 'Small-Team QA Testing'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E242B] dark:text-slate-200 mb-1.5">
                    {isThai ? 'ยี่ห้อมือถือหลัก' : 'Primary Brand'}
                  </label>
                  <select
                    value={primaryBrand}
                    onChange={(e) => setPrimaryBrand(e.target.value as BrandId)}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-sm text-[#1E242B] dark:text-slate-100 focus:outline-none focus:border-[#136F9D]"
                  >
                    {BLUEPRINT_LIMITS.VALID_BRANDS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E242B] dark:text-slate-200 mb-1.5">
                  {isThai ? 'ระดับการมีส่วนร่วม (Tier)' : 'Membership Tier'}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['explorer', 'contributor'] as CommunityMemberTier[]).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setMemberTier(tier)}
                      className={`min-h-[42px] px-3 py-2 text-xs font-semibold rounded-xl border transition-colors ${
                        memberTier === tier
                          ? 'bg-[#EBF5FA] dark:bg-[#152B39] border-[#136F9D] text-[#136F9D] dark:text-[#38BDF8]'
                          : 'bg-[#F4F6F9] dark:bg-[#1A1F26] border-[#E2E8F0] dark:border-[#2C3542] text-[#475569] dark:text-slate-300'
                      }`}
                    >
                      {tier === 'explorer'
                        ? isThai
                          ? 'Explorer (ผู้ติดตาม)'
                          : 'Explorer'
                        : isThai
                          ? 'Contributor (ผู้ตรวจสอบ)'
                          : 'Contributor'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E242B] dark:text-slate-200 mb-1.5">
                  {isThai ? 'แนะนำตัวสั้นๆ (ไม่เกิน 280 ตัวอักษร)' : 'Short Bio (max 280 chars)'}
                </label>
                <textarea
                  rows={2}
                  maxLength={BLUEPRINT_LIMITS.BIO_MAX}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={
                    isThai
                      ? 'เช่น นักพัฒนา Android สนใจการตรวจสอบสิทธิ์แอพและนโยบาย SDK ล่าสุด'
                      : 'Android developer focused on SDK policy hygiene.'
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-sm text-[#1E242B] dark:text-slate-100 focus:outline-none focus:border-[#136F9D]"
                />
              </div>

              <label className="flex items-start gap-2.5 p-3 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedGuidelines}
                  onChange={(e) => setAcceptedGuidelines(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#136F9D]"
                />
                <span className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                  {isThai
                    ? 'ข้าพเจ้ายอมรับระเบียบการรับสมัครและจรรยาบรรณชุมชน Bu Store (Zero Cloaking & Verified Technical Standards)'
                    : 'I agree to the Bu Store Community Guidelines and Zero Cloaking Code of Conduct.'}
                </span>
              </label>

              {formError && (
                <div className="p-3 bg-[#FEF2F2] dark:bg-red-950/30 border border-[#FECACA] dark:border-red-900 rounded-xl text-xs font-medium text-[#B91C1C] dark:text-red-300">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[46px] px-5 py-3 bg-[#136F9D] hover:bg-[#0E567A] text-white font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {communityProfile ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>
                  {isSubmitting
                    ? isThai
                      ? 'กำลังบันทึกข้อมูล...'
                      : 'Saving Profile...'
                    : !user
                      ? isThai
                        ? 'เข้าสู่ระบบ Google เพื่อสมัครสมาชิก'
                        : 'Sign In with Google to Join'
                      : communityProfile
                        ? isThai
                          ? 'บันทึกการอัปเดตโปรไฟล์'
                          : 'Update Member Profile'
                        : isThai
                          ? 'ยืนยันสมัครสมาชิกชุมชน Bu Store'
                          : 'Complete Membership Registration'}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* Item #4: Small-Team g.dev/ Member Directory (Zero PII) */}
        <div className="bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-[#1E242B] dark:text-slate-100">
                {isThai ? 'รายชื่อสมาชิกทีมทดสอบ (g.dev/ Team Directory)' : 'Small-Team g.dev/ Member Directory'}
              </h3>
              <p className="text-xs text-[#475569] dark:text-slate-300">
                {isThai
                  ? 'แสดงเฉพาะ Handle, สายงาน และยี่ห้อหลักของทีมที่ลงทะเบียนแล้ว (ซ่อนข้อมูลอีเมลส่วนตัว)'
                  : 'Displays team Handles, Focus Tracks, and Primary Brands with strict PII isolation.'}
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-[#136F9D] dark:text-[#38BDF8] tabular-nums">
              {user
                ? `${communityDirectory.length} ${isThai ? 'สมาชิก' : 'members'}`
                : isThai
                  ? 'ล็อกอินเพื่อดูรายชื่อทีม'
                  : 'Sign in to view'}
            </span>
          </div>

          {!user ? (
            <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-5 text-center text-xs text-[#475569] dark:text-slate-300">
              {isThai
                ? 'กรุณาเข้าสู่ระบบด้วย Google เพื่อดูรายชื่อสมาชิกทีมทดสอบและคิวตรวจสอบนโยบาย'
                : 'Sign in with Google to view the small-team directory and moderation queue.'}
            </div>
          ) : communityDirectory.length === 0 ? (
            <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-5 text-center text-xs text-[#475569] dark:text-slate-300">
              {isThai
                ? 'ยังไม่มีสมาชิกในทีมลงทะเบียนโปรไฟล์ g.dev/ — ลงทะเบียนด้านบนเป็นคนแรกได้เลย'
                : 'No team members registered yet — create the first g.dev/ profile above.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {communityDirectory.map((m) => (
                <div
                  key={m.uid}
                  className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenProfile({
                            displayName: m.displayName,
                            handle: m.handle,
                            subtitle: `${trackLabel(m.focusTrack)} · ${m.primaryBrand}`,
                          })
                        }
                        title={
                          isThai
                            ? 'เปิดดูรูปโปรไฟล์และโหลดลงอุปกรณ์'
                            : 'View & download profile picture'
                        }
                        className="w-10 h-10 rounded-xl bg-white p-0.5 border border-[#3DDC84] shrink-0 hover:scale-105 transition-transform"
                      >
                        <img
                          src={DEV_GOOGLE_26_PROFILE_PNG}
                          alt={`${m.displayName} Developer Google 2.6 Avatar`}
                          className="w-full h-full object-cover rounded-lg"
                        />
                      </button>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100 truncate">
                          {m.displayName}
                        </div>
                        <div className="text-xs font-mono text-[#136F9D] dark:text-[#38BDF8] truncate">
                          @{m.handle}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-[#475569] dark:text-slate-400 shrink-0">
                      {m.primaryBrand}
                    </span>
                  </div>
                  <div className="text-xs text-[#475569] dark:text-slate-300">
                    {trackLabel(m.focusTrack)} · {m.memberTier}
                  </div>
                  {m.bio && (
                    <p className="text-xs text-[#64748B] dark:text-slate-400 line-clamp-2 pt-1 border-t border-[#E2E8F0] dark:border-[#2C3542]">
                      {m.bio}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Items #7 & #8: Small-Team Policy Flagging & Admin Moderation */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSubmitFlag}
            className="lg:col-span-5 bg-white dark:bg-[#161B22] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#2C3542]">
              <Flag className="w-4 h-4 text-[#136F9D] dark:text-[#38BDF8]" />
              <h3 className="text-base font-bold text-[#1E242B] dark:text-slate-100">
                {isThai ? 'ส่งเคสตรวจสอบภายในทีม (Flagging)' : 'Submit Internal Policy Case'}
              </h3>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E242B] dark:text-slate-200 mb-1">
                {isThai ? 'ชื่อแอพ / โมดูลที่ทดสอบ' : 'App / Module Name'}
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.APP_NAME_MAX}
                value={flagAppName}
                onChange={(e) => setFlagAppName(e.target.value)}
                placeholder="e.g. Bu Payment Helper"
                className="w-full min-h-[40px] px-3 py-2 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-sm text-[#1E242B] dark:text-slate-100 focus:outline-none focus:border-[#136F9D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E242B] dark:text-slate-200 mb-1">
                Package ID
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.PACKAGE_NAME_MAX}
                value={flagPackage}
                onChange={(e) => setFlagPackage(e.target.value)}
                placeholder="com.team.module.helper"
                className="w-full min-h-[40px] px-3 py-2 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-sm font-mono text-[#1E242B] dark:text-slate-100 focus:outline-none focus:border-[#136F9D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E242B] dark:text-slate-200 mb-1">
                {isThai ? 'หมวดหมู่นโยบายที่พบ' : 'Policy Category'}
              </label>
              <select
                value={flagCategory}
                onChange={(e) => setFlagCategory(e.target.value as CommunityFlagCategory)}
                className="w-full min-h-[40px] px-3 py-2 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-sm text-[#1E242B] dark:text-slate-100 focus:outline-none focus:border-[#136F9D]"
              >
                <option value="cloaked_behavior">{isThai ? 'Overlay / พฤติกรรมอำพราง' : 'Cloaked Behavior'}</option>
                <option value="outdated_sdk">{isThai ? 'Target SDK ล้าสมัย (< 34)' : 'Outdated SDK (< 34)'}</option>
                <option value="cleartext_network">{isThai ? 'Cleartext HTTP ไม่เข้ารหัส' : 'Cleartext Network'}</option>
                <option value="permission_overreach">{isThai ? 'ขอสิทธิ์เกินขอบเขต' : 'Permission Overreach'}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E242B] dark:text-slate-200 mb-1">
                {isThai ? 'บันทึกเชิงเทคนิค (5–280 ตัวอักษร)' : 'Technical Note'}
              </label>
              <textarea
                rows={3}
                maxLength={BLUEPRINT_LIMITS.NOTE_MAX}
                value={flagNote}
                onChange={(e) => setFlagNote(e.target.value)}
                placeholder={
                  isThai
                    ? 'ระบุรายละเอียดจุดที่พบ เช่น targetSdkVersion="31" หรือพบ SYSTEM_ALERT_WINDOW'
                    : 'Note technical findings such as targetSdkVersion="31" or overlay flag.'
                }
                className="w-full px-3 py-2 bg-[#F4F6F9] dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-xl text-sm text-[#1E242B] dark:text-slate-100 focus:outline-none focus:border-[#136F9D]"
              />
            </div>

            {flagError && (
              <div className="p-3 bg-[#FEF2F2] dark:bg-red-950/30 border border-[#FECACA] dark:border-red-900 rounded-xl text-xs text-[#B91C1C] dark:text-red-300">
                {flagError}
              </div>
            )}

            <button
              type="submit"
              disabled={isFlagging}
              className="w-full min-h-[42px] px-4 py-2 bg-[#136F9D] hover:bg-[#0E567A] text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors disabled:opacity-60"
            >
              {isFlagging
                ? isThai
                  ? 'กำลังส่งรายการ...'
                  : 'Submitting...'
                : user
                  ? isThai
                    ? 'ส่งเข้าคิวตรวจสอบ (Pending)'
                    : 'Submit to Moderation Queue'
                  : isThai
                    ? 'ล็อกอิน Google เพื่อส่งเคส'
                    : 'Sign In to Submit'}
            </button>
          </form>

          {/* Moderation Queue */}
          <div className="lg:col-span-7 bg-[#F4F6F9] dark:bg-[#1A1F26] border border-[#E2E8F0] dark:border-[#2C3542] rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#2C3542]">
              <div>
                <h3 className="text-base font-bold text-[#1E242B] dark:text-slate-100">
                  {isThai ? 'คิวตรวจสอบและอนุมัติโดยผู้ดูแล (Moderation Queue)' : 'Moderation & Verified Policy Feed'}
                </h3>
                <p className="text-xs text-[#475569] dark:text-slate-300">
                  {isAdmin
                    ? isThai
                      ? 'คุณอยู่ในโหมดผู้ดูแลระบบ (Admin) สามารถกดอนุมัติ ปฏิเสธ หรือลบรายการได้'
                      : 'Admin Moderation Mode active — you can verify, dismiss, or remove pending reports.'
                    : isThai
                      ? 'แสดงรายการที่ผ่านการอนุมัติแล้ว และรายการที่คุณส่งไว้ระหว่างรอตรวจ'
                      : 'Shows verified team findings and your own pending submissions.'}
                </p>
              </div>
              {isAdmin && (
                <span className="text-xs font-mono font-bold text-[#136F9D] dark:text-[#38BDF8]">
                  ADMIN
                </span>
              )}
            </div>

            {!user ? (
              <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-6 text-center text-xs text-[#475569] dark:text-slate-300">
                {isThai ? 'ล็อกอิน Google เพื่อดูคิวตรวจสอบของทีม' : 'Sign in with Google to access the queue.'}
              </div>
            ) : communityFlags.length === 0 ? (
              <div className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-6 text-center text-xs text-[#475569] dark:text-slate-300">
                {isThai ? 'ยังไม่มีรายการส่งตรวจสอบในคิวขณะนี้' : 'No policy flags submitted yet.'}
              </div>
            ) : (
              <div className="space-y-3">
                {communityFlags.map((flag) => {
                  const statusColor =
                    flag.status === 'verified'
                      ? 'text-[#15803D] dark:text-emerald-400'
                      : flag.status === 'dismissed'
                        ? 'text-[#64748B] dark:text-slate-400'
                        : 'text-[#B45309] dark:text-amber-400';
                  const canDelete = isAdmin || (flag.reporterUid === user.uid && flag.status === 'pending');

                  return (
                    <div
                      key={flag.flagId}
                      className="bg-white dark:bg-[#121519] border border-[#E2E8F0] dark:border-[#2C3542] rounded-2xl p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-[#1E242B] dark:text-slate-100">
                            {flag.appName}{' '}
                            <span className="font-mono text-xs font-normal text-[#64748B] dark:text-slate-400">
                              ({flag.packageName})
                            </span>
                          </div>
                          <div className="text-xs text-[#475569] dark:text-slate-300 mt-0.5">
                            @{flag.reporterHandle} · {flag.category}
                          </div>
                        </div>

                        <span className={`text-xs font-bold uppercase font-mono ${statusColor}`}>
                          {flag.status}
                        </span>
                      </div>

                      <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                        {flag.note}
                      </p>

                      {(isAdmin || canDelete) && (
                        <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#2C3542] flex flex-wrap items-center gap-2">
                          {isAdmin && flag.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => moderateCommunityFlag(flag.flagId, 'verified')}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{isThai ? 'อนุมัติ (Verify)' : 'Verify'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => moderateCommunityFlag(flag.flagId, 'dismissed')}
                                className="px-3 py-1.5 text-xs font-semibold text-[#475569] dark:text-slate-200 bg-[#F4F6F9] dark:bg-[#1A1F26] hover:bg-[#EBEEF3] border border-[#E2E8F0] dark:border-[#2C3542] rounded-lg flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>{isThai ? 'ปิดเคส (Dismiss)' : 'Dismiss'}</span>
                              </button>
                            </>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => deleteCommunityFlag(flag.flagId)}
                              className="ml-auto px-2.5 py-1.5 text-xs font-semibold text-[#B91C1C] dark:text-red-400 hover:bg-[#FEF2F2] dark:hover:bg-red-950/30 rounded-lg flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{isThai ? 'ลบ' : 'Delete'}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
