/**
 * Phase 0 Dirty Dozen Security Test Specification for Bu Store Firestore Rules
 * Verifies client-side payload invariants match firebase-blueprint.json & firestore.rules.
 */

export interface DirtyDozenCase {
  id: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedOutcome: 'PERMISSION_DENIED';
  rationale: string;
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_SECURITY_CASES: DirtyDozenCase[] = [
  {
    id: 'DD-01-unauthenticated-write',
    targetPath: '/communityFlags/flag_001',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'Master auth gate requires request.auth != null and verified email.',
    payload: { reporterUid: 'anon', appName: 'Demo' }
  },
  {
    id: 'DD-02-unverified-email',
    targetPath: '/communityFlags/flag_001',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'Admin check requires request.auth.token.email_verified == true.',
    payload: { status: 'verified' }
  },
  {
    id: 'DD-03-cross-user-pii-read',
    targetPath: '/users/userA',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'PII isolation restricts /users/{uid} strictly to uid == request.auth.uid.'
  },
  {
    id: 'DD-04-identity-spoofing',
    targetPath: '/communityFlags/flag_002',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'reporterUid must strictly match request.auth.uid.',
    payload: { flagId: 'flag_002', reporterUid: 'victimUid', status: 'pending' }
  },
  {
    id: 'DD-05-shadow-field-injection',
    targetPath: '/communityMembers/userA',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'keys().hasOnly(...) rejects unapproved ghost fields like isAdmin.',
    payload: { uid: 'userA', handle: 'dev_user', isAdmin: true }
  },
  {
    id: 'DD-06-privilege-escalation',
    targetPath: '/communityMembers/userA',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'memberTier enum only permits explorer or contributor.',
    payload: { memberTier: 'admin' }
  },
  {
    id: 'DD-07-self-moderation-bypass',
    targetPath: '/communityFlags/flag_003',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'Non-admin cannot create communityFlags with pre-approved status=verified.',
    payload: { flagId: 'flag_003', status: 'verified' }
  },
  {
    id: 'DD-08-immutable-field-mutation',
    targetPath: '/auditReports/rep_001',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'createdAt and ownerUid are immutable after creation.',
    payload: { ownerUid: 'userB', createdAt: '2020-01-01T00:00:00Z' }
  },
  {
    id: 'DD-09-forged-timestamp',
    targetPath: '/users/userA',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'createdAt and updatedAt must equal request.time.',
    payload: { uid: 'userA', createdAt: '1999-01-01T00:00:00Z' }
  },
  {
    id: 'DD-10-id-poisoning',
    targetPath: '/communityFlags/invalid$id!with*chars',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'isValidId enforces ^[a-zA-Z0-9_\\-]+$ and <= 128 chars.'
  },
  {
    id: 'DD-11-array-exhaustion',
    targetPath: '/users/userA',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'remediatedIds is bounded to <= 30 string items of length <= 64.',
    payload: { remediatedIds: Array.from({ length: 35 }, (_, i) => `pkg_${i}`) }
  },
  {
    id: 'DD-12-pending-flag-scrape',
    targetPath: '/communityFlags',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'Non-admin cannot list pending flags submitted by other users.'
  },
  {
    id: 'DD-13-usb-scan-owner-spoof',
    targetPath: '/usbDeviceScans/usb_001',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'UsbDeviceScan ownerUid must strictly equal request.auth.uid.',
    payload: { scanId: 'usb_001', ownerUid: 'victimUid', hostOs: 'linux_mint', rootTier: 'su_magisk' }
  },
  {
    id: 'DD-14-usb-scan-oversize-count',
    targetPath: '/usbDeviceScans/usb_002',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    rationale: 'flaggedArtifactCount is strictly bounded to 0..500.',
    payload: { scanId: 'usb_002', flaggedArtifactCount: 99999 }
  }
];
