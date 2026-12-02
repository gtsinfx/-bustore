export type Language = 'th' | 'en';

export type BrandId =
  | 'Samsung'
  | 'Google'
  | 'Xiaomi'
  | 'OPPO'
  | 'Realme'
  | 'Vivo'
  | 'OnePlus'
  | 'Nothing';

export interface DeviceProfile {
  id: string;
  name: string;
  brand: BrandId | 'Custom';
  modelCode: string;
  currentAndroidVer: number;
  currentUiVer: string;
  securityPatchDate: string;
  buildNumber: string;
  kernelVersion: string;
  googlePlaySystemDate: string;
  storageTotalGb: number;
  storageFreeGb: number;
  batteryLevel: number;
  isCharging: boolean;
  isWifi: boolean;
  rootStatus: boolean;
  batteryHealth?: BatteryHealthData;
}

export interface BrandSummaryProfile {
  brand: BrandId;
  taglineTh: string;
  taglineEn: string;
  uiLayer: string;
  latestOs: string;
  updateGuaranteeTh: string;
  updateGuaranteeEn: string;
  patchCadenceTh: string;
  patchCadenceEn: string;
  policyComplianceScore: number;
  policyHighlightTh: string;
  policyHighlightEn: string;
  representativeDevice: DeviceProfile;
}

export interface BatteryHealthData {
  healthPercentage: number;
  conditionTh: 'ยอดเยี่ยม (สภาพใหม่)' | 'ปกติ (สมบูรณ์)' | 'เริ่มเสื่อมสภาพ' | 'ควรเข้ารับบริการ';
  conditionEn: 'Excellent' | 'Normal' | 'Degraded' | 'Service Required';
  designCapacityMah: number;
  estimatedCurrentCapacityMah: number;
  cycleCount: number;
  temperatureCelsius: number;
  voltageVolts: number;
  chargingSpeedWatts: number;
  chargingTech: string;
  updateReadinessVerdictTh: string;
  updateReadinessVerdictEn: string;
  isReadyForUpdate: boolean;
}

export interface UpdatePackage {
  id: string;
  targetAndroidVer: number;
  targetUiVer: string;
  buildNumber: string;
  releaseDate: string;
  sizeBytes: number;
  sizeFormatted: string;
  securityPatchDate: string;
  type: 'major' | 'security' | 'feature_drop';
  importance: 'critical' | 'recommended' | 'optional';
  summaryTh: string;
  summaryEn: string;
  changelogCategories: {
    categoryTh: string;
    categoryEn: string;
    itemsTh: string[];
    itemsEn: string[];
  }[];
  sha256: string;
  minBatteryPercent: number;
  minFreeSpaceGb: number;
}

export interface BrandRoadmap {
  brand: string;
  uiName: string;
  latestVersion: string;
  policySummaryTh: string;
  policySummaryEn: string;
  guaranteedYears: string;
  eligibleDevices: {
    name: string;
    statusTh: 'พร้อมใช้งานแล้ว' | 'กำลังปล่อยอัปเดต (Q4)' | 'รอปล่อยต้นปี 2026' | 'สิ้นสุดการสนับสนุน';
    statusEn: 'Available Now' | 'Rolling Out (Q4)' | 'Early 2026' | 'End of Life';
    targetOS: string;
  }[];
}

export interface AndroidVersionHistory {
  version: number;
  codeName: string;
  releaseYear: string;
  apiLevel: number;
  taglineTh: string;
  taglineEn: string;
  featuresTh: string[];
  featuresEn: string[];
  securityHighlightsTh: string;
  securityHighlightsEn: string;
}

export interface TroubleshootingTopic {
  id: string;
  titleTh: string;
  titleEn: string;
  causeTh: string;
  causeEn: string;
  solutionStepsTh: string[];
  solutionStepsEn: string[];
  category: 'storage' | 'install_error' | 'battery' | 'bootloop' | 'connectivity';
  brandSpecificNoteTh?: string;
  brandSpecificNoteEn?: string;
}

export interface AutoUpdateConfig {
  enabled: boolean;
  wifiOnly: boolean;
  minBatteryPercent: number;
  idleOnly: boolean;
  checkIntervalHours: number;
  autoReboot: boolean;
  lastCheckedTime: string;
  backgroundStatus: 'idle' | 'checking' | 'downloading' | 'staged' | 'ready_to_reboot';
}

export interface ApkPackageInfo {
  packageName: string;
  fileName: string;
  versionName: string;
  versionCode: number;
  sizeMb: number;
  sizeFormatted: string;
  sha256: string;
  md5: string;
  targetSdk: string;
  minSdk: string;
  releaseDate: string;
  signingKey: string;
}

export type VulnerabilitySeverity = 'critical' | 'high' | 'medium' | 'low' | 'safe';

export type SignatureStatus =
  | 'play_protect_verified'
  | 'oem_system_signed'
  | 'self_signed'
  | 'debug_certificate';

export type PolicyIssueCategory =
  | 'cloaked_behavior'
  | 'outdated_sdk'
  | 'cleartext_network'
  | 'permission_overreach'
  | 'safe';

export interface ScannedAppItem {
  id: string;
  appName: string;
  packageName: string;
  versionName: string;
  targetSdk: number;
  minSdk: number;
  signatureStatus: SignatureStatus;
  severity: VulnerabilitySeverity;
  policyCategory: PolicyIssueCategory;
  cloakedIndicatorTh: string;
  cloakedIndicatorEn: string;
  cveIds: string[];
  flaggedPermissions: string[];
  category: 'system' | 'network' | 'finance' | 'utility' | 'media';
  findingTitleTh: string;
  findingTitleEn: string;
  findingDetailTh: string;
  findingDetailEn: string;
  devNewsNoteTh: string;
  devNewsNoteEn: string;
  remediationTh: string;
  remediationEn: string;
  actionLabelTh: string;
  actionLabelEn: string;
  patched: boolean;
}

export type CommunityFocusTrack =
  | 'app_security'
  | 'os_updates'
  | 'policy_audit'
  | 'ui_ux'
  | 'qa_tester';

export type CommunityMemberTier = 'explorer' | 'contributor';

export interface UserAccountDoc {
  uid: string;
  displayName: string;
  email: string;
  preferredLanguage: Language;
  selectedBrand: BrandId;
  autoUpdateEnabled: boolean;
  remediatedIds: string[];
  createdAt: unknown;
  updatedAt: unknown;
}

export interface CommunityMemberDoc {
  uid: string;
  handle: string;
  displayName: string;
  focusTrack: CommunityFocusTrack;
  primaryBrand: BrandId;
  memberTier: CommunityMemberTier;
  acceptedGuidelines: boolean;
  bio: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface AuditReportDoc {
  reportId: string;
  ownerUid: string;
  brand: BrandId;
  totalPackages: number;
  outdatedPolicyCount: number;
  cloakedRiskCount: number;
  remediatedIds: string[];
  trustScore: number;
  createdAt: unknown;
  updatedAt: unknown;
}

export type CommunityFlagCategory =
  | 'cloaked_behavior'
  | 'outdated_sdk'
  | 'cleartext_network'
  | 'permission_overreach';

export type CommunityFlagStatus = 'pending' | 'verified' | 'dismissed';

export interface CommunityFlagDoc {
  flagId: string;
  reporterUid: string;
  reporterHandle: string;
  appName: string;
  packageName: string;
  category: CommunityFlagCategory;
  note: string;
  status: CommunityFlagStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export type UsbHostOs = 'linux_mint' | 'windows_11' | 'webusb';
export type UsbSessionPhase =
  | 'waiting_terminal'
  | 'waiting_usb'
  | 'device_connected'
  | 'root_checked'
  | 'scan_complete'
  | 'error';

export type UsbRootTier =
  | 'adb_root'
  | 'su_magisk'
  | 'su_kernelsu'
  | 'su_apatch'
  | 'su_generic'
  | 'unrooted';

export type DeviceTrustTier = 'Trusted' | 'Known' | 'Unknown' | 'Suspicious';

export type UsbArtifactCategory =
  | 'expired_file'
  | 'mdm_policy'
  | 'bot_schedule'
  | 'fake_license'
  | 'root_path'
  | 'system_package';

export interface UsbDeviceInfo {
  serialHash: string;
  manufacturer: string;
  brand: string;
  model: string;
  androidVersion: string;
  securityPatch: string;
  buildId: string;
  buildFingerprint: string;
  sdkInt: number;
  kernel: string;
  bootloader: string;
  selinuxMode: string;
}

export interface UsbRootStatus {
  rooted: boolean;
  rootTier: UsbRootTier;
  uidOutput: string;
  suBinaryPath: string;
  magiskVersion: string;
  note: string;
}

export interface UsbInspectedArtifact {
  id: string;
  path: string;
  category: UsbArtifactCategory;
  sizeBytes: number;
  ageDays: number;
  permissions: string;
  owner: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  summary: string;
  removableSafe: boolean;
  recommendedAction: string;
  status?: 'active' | 'queued' | 'deleted' | 'failed';
}

export interface UsbPendingAction {
  actionId: string;
  artifactId: string;
  actionType: 'delete_file' | 'uninstall_user_pkg';
  target: string;
  reason: string;
  commandPreview: string;
  status: 'pending_confirm' | 'executed' | 'failed';
}

export interface UsbSyncSessionState {
  sessionId: string;
  pairingCode: string;
  hostOs: UsbHostOs;
  phase: UsbSessionPhase;
  statusMessage: string;
  errorDetail: string;
  createdAtIso: string;
  updatedAtIso: string;
  expiresAtMs: number;
  device: UsbDeviceInfo | null;
  rootStatus: UsbRootStatus | null;
  deviceTrustTier: DeviceTrustTier;
  artifacts: UsbInspectedArtifact[];
  policyFlags: string[];
  logExcerpt: string;
  pendingActions: UsbPendingAction[];
}

export interface UsbExternalScanSeed {
  triggerId: number;
  brandLabel: string;
  modelLabel: string;
  androidVersion: string;
  securityPatch: string;
  buildFingerprint: string;
  serialHash: string;
  rootTier: UsbRootTier;
  deviceTrustTier: DeviceTrustTier;
  logExcerpt: string;
  files: Array<{
    name: string;
    sizeBytes: number;
    lastModifiedIso: string;
    mimeType: string;
    previewText: string;
  }>;
}

export interface UsbDeviceScanDoc {
  scanId: string;
  ownerUid: string;
  brand: BrandId | 'Custom';
  hostOs: UsbHostOs;
  deviceModel: string;
  androidVersion: string;
  rootTier: UsbRootTier;
  deviceTrustTier: DeviceTrustTier;
  serialHash: string;
  flaggedArtifactCount: number;
  policyRiskCount: number;
  queuedPurgeCount: number;
  trustScore: number;
  verdictSummary: string;
  createdAt: unknown;
  updatedAt: unknown;
}

