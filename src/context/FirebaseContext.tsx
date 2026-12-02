import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  deleteDoc,
} from 'firebase/firestore';
import {
  APP_ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  BLUEPRINT_LIMITS,
  sanitizeBrand,
  sanitizeUsbBrand,
} from '../firebase';
import {
  AuditReportDoc,
  BrandId,
  CommunityFlagCategory,
  CommunityFlagDoc,
  CommunityFlagStatus,
  CommunityFocusTrack,
  CommunityMemberDoc,
  CommunityMemberTier,
  DeviceTrustTier,
  Language,
  UsbDeviceScanDoc,
  UsbHostOs,
  UsbRootTier,
  UserAccountDoc,
} from '../types';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  isAdmin: boolean;
  userAccount: UserAccountDoc | null;
  communityProfile: CommunityMemberDoc | null;
  communityDirectory: CommunityMemberDoc[];
  communityFlags: CommunityFlagDoc[];
  auditReports: AuditReportDoc[];
  usbDeviceScans: UsbDeviceScanDoc[];
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  saveUserPreferences: (prefs: {
    preferredLanguage?: Language;
    selectedBrand?: BrandId;
    autoUpdateEnabled?: boolean;
    remediatedIds?: string[];
  }) => Promise<void>;
  saveCommunityProfile: (input: {
    handle: string;
    displayName: string;
    focusTrack: CommunityFocusTrack;
    primaryBrand: BrandId;
    memberTier: CommunityMemberTier;
    acceptedGuidelines: boolean;
    bio: string;
  }) => Promise<void>;
  saveAuditReport: (input: {
    brand: BrandId;
    totalPackages: number;
    outdatedPolicyCount: number;
    cloakedRiskCount: number;
    remediatedIds: string[];
    trustScore: number;
  }) => Promise<string>;
  deleteAuditReport: (reportId: string) => Promise<void>;
  saveUsbDeviceScan: (input: {
    brand: string;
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
  }) => Promise<string>;
  deleteUsbDeviceScan: (scanId: string) => Promise<void>;
  submitCommunityFlag: (input: {
    appName: string;
    packageName: string;
    category: CommunityFlagCategory;
    note: string;
  }) => Promise<string>;
  moderateCommunityFlag: (flagId: string, status: CommunityFlagStatus) => Promise<void>;
  deleteCommunityFlag: (flagId: string) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

function toMillis(ts: unknown): number {
  if (
    ts &&
    typeof ts === 'object' &&
    'toMillis' in ts &&
    typeof (ts as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [userAccount, setUserAccount] = useState<UserAccountDoc | null>(null);
  const [communityProfile, setCommunityProfile] = useState<CommunityMemberDoc | null>(null);
  const [communityDirectory, setCommunityDirectory] = useState<CommunityMemberDoc[]>([]);
  const [communityFlags, setCommunityFlags] = useState<CommunityFlagDoc[]>([]);
  const [auditReports, setAuditReports] = useState<AuditReportDoc[]>([]);
  const [usbDeviceScans, setUsbDeviceScans] = useState<UsbDeviceScanDoc[]>([]);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  const isAdmin = Boolean(user && user.emailVerified && user.email === APP_ADMIN_EMAIL);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        setUserAccount(null);
        setCommunityProfile(null);
        setCommunityDirectory([]);
        setCommunityFlags([]);
        setAuditReports([]);
        setUsbDeviceScans([]);
        setAsyncError(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Ensure /users/{uid} exists & attach authenticated listeners
  useEffect(() => {
    if (!authReady || !user) return;

    const uid = user.uid;
    const userRef = doc(db, 'users', uid);

    const captureFirestoreError = (err: unknown, op: OperationType, path: string) => {
      try {
        handleFirestoreError(err, op, path);
      } catch (wrapped) {
        setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    };

    const ensureUserDoc = async () => {
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const safeDisplayName =
            (user.displayName || 'Bu Store Member')
              .trim()
              .slice(0, BLUEPRINT_LIMITS.USER_NAME_MAX) || 'Bu Store Member';
          const safeEmail = (user.email || 'member@bu-store.app')
            .trim()
            .slice(0, BLUEPRINT_LIMITS.EMAIL_MAX);
          await setDoc(userRef, {
            uid,
            displayName: safeDisplayName,
            email: safeEmail,
            preferredLanguage: 'th',
            selectedBrand: 'Samsung',
            autoUpdateEnabled: false,
            remediatedIds: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const existingData = snap.data() as Partial<UserAccountDoc>;
          if (!Array.isArray(existingData.remediatedIds)) {
            await updateDoc(userRef, {
              remediatedIds: [],
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch (err) {
        captureFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    };

    ensureUserDoc();

    const unsubUser = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          setUserAccount(snap.data() as UserAccountDoc);
        }
      },
      (err) => captureFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const communityRef = doc(db, 'communityMembers', uid);
    const unsubCommunity = onSnapshot(
      communityRef,
      (snap) => {
        setCommunityProfile(snap.exists() ? (snap.data() as CommunityMemberDoc) : null);
      },
      (err) => captureFirestoreError(err, OperationType.GET, `communityMembers/${uid}`)
    );

    // Small-team directory (zero PII, opted-in members only)
    const directoryQuery = query(
      collection(db, 'communityMembers'),
      where('acceptedGuidelines', '==', true)
    );
    const unsubDirectory = onSnapshot(
      directoryQuery,
      (snap) => {
        const members = snap.docs
          .map((d) => d.data() as CommunityMemberDoc)
          .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt))
          .slice(0, 25);
        setCommunityDirectory(members);
      },
      (err) => captureFirestoreError(err, OperationType.LIST, 'communityMembers')
    );

    // User-scoped audit reports sorted client-side
    const reportsQuery = query(
      collection(db, 'auditReports'),
      where('ownerUid', '==', uid)
    );
    const unsubReports = onSnapshot(
      reportsQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => d.data() as AuditReportDoc)
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
          .slice(0, 10);
        setAuditReports(items);
      },
      (err) => captureFirestoreError(err, OperationType.LIST, 'auditReports')
    );

    const usbScansQuery = query(
      collection(db, 'usbDeviceScans'),
      where('ownerUid', '==', uid)
    );
    const unsubUsbScans = onSnapshot(
      usbScansQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => d.data() as UsbDeviceScanDoc)
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
          .slice(0, 12);
        setUsbDeviceScans(items);
      },
      (err) => captureFirestoreError(err, OperationType.LIST, 'usbDeviceScans')
    );

    // Community Flags: Admins inspect full moderation queue; members inspect verified flags + their own reports
    let unsubFlagsPrimary: (() => void) | undefined;
    let unsubFlagsSecondary: (() => void) | undefined;

    if (isAdmin) {
      unsubFlagsPrimary = onSnapshot(
        collection(db, 'communityFlags'),
        (snap) => {
          const items = snap.docs
            .map((d) => d.data() as CommunityFlagDoc)
            .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
            .slice(0, 25);
          setCommunityFlags(items);
        },
        (err) => captureFirestoreError(err, OperationType.LIST, 'communityFlags')
      );
    } else {
      let verifiedFlags: CommunityFlagDoc[] = [];
      let ownFlags: CommunityFlagDoc[] = [];

      const mergeFlags = () => {
        const map = new Map<string, CommunityFlagDoc>();
        [...verifiedFlags, ...ownFlags].forEach((f) => map.set(f.flagId, f));
        setCommunityFlags(
          Array.from(map.values())
            .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
            .slice(0, 25)
        );
      };

      unsubFlagsPrimary = onSnapshot(
        query(collection(db, 'communityFlags'), where('status', '==', 'verified')),
        (snap) => {
          verifiedFlags = snap.docs.map((d) => d.data() as CommunityFlagDoc);
          mergeFlags();
        },
        (err) => captureFirestoreError(err, OperationType.LIST, 'communityFlags')
      );

      unsubFlagsSecondary = onSnapshot(
        query(collection(db, 'communityFlags'), where('reporterUid', '==', uid)),
        (snap) => {
          ownFlags = snap.docs.map((d) => d.data() as CommunityFlagDoc);
          mergeFlags();
        },
        (err) => captureFirestoreError(err, OperationType.LIST, 'communityFlags')
      );
    }

    return () => {
      unsubUser();
      unsubCommunity();
      unsubDirectory();
      unsubReports();
      unsubUsbScans();
      if (unsubFlagsPrimary) unsubFlagsPrimary();
      if (unsubFlagsSecondary) unsubFlagsSecondary();
    };
  }, [authReady, user, isAdmin]);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setIsSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return null;
      }
      console.error('Google Sign-In error:', err);
      return null;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const saveUserPreferences = useCallback(
    async (prefs: {
      preferredLanguage?: Language;
      selectedBrand?: BrandId;
      autoUpdateEnabled?: boolean;
      remediatedIds?: string[];
    }) => {
      if (!user) return;
      const uid = user.uid;
      const userRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(userRef);
        const safeBrand = prefs.selectedBrand ? sanitizeBrand(prefs.selectedBrand) : undefined;
        const safeRemediated = Array.isArray(prefs.remediatedIds)
          ? Array.from(
              new Set(
                prefs.remediatedIds
                  .map((id) => id.trim().slice(0, 64))
                  .filter(Boolean)
              )
            ).slice(0, BLUEPRINT_LIMITS.REMEDIATED_IDS_MAX)
          : undefined;

        if (!snap.exists()) {
          await setDoc(userRef, {
            uid,
            displayName:
              (user.displayName || 'Bu Store Member')
                .trim()
                .slice(0, BLUEPRINT_LIMITS.USER_NAME_MAX) || 'Bu Store Member',
            email: (user.email || 'member@bu-store.app')
              .trim()
              .slice(0, BLUEPRINT_LIMITS.EMAIL_MAX),
            preferredLanguage: prefs.preferredLanguage || 'th',
            selectedBrand: safeBrand || 'Samsung',
            autoUpdateEnabled: prefs.autoUpdateEnabled ?? false,
            remediatedIds: safeRemediated ?? [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const existingData = snap.data() as Partial<UserAccountDoc>;
          const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
          if (prefs.preferredLanguage) patch.preferredLanguage = prefs.preferredLanguage;
          if (safeBrand) patch.selectedBrand = safeBrand;
          if (typeof prefs.autoUpdateEnabled === 'boolean') {
            patch.autoUpdateEnabled = prefs.autoUpdateEnabled;
          }
          if (safeRemediated !== undefined) {
            patch.remediatedIds = safeRemediated;
          } else if (!Array.isArray(existingData.remediatedIds)) {
            patch.remediatedIds = [];
          }
          await updateDoc(userRef, patch);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [user]
  );

  const saveCommunityProfile = useCallback(
    async (input: {
      handle: string;
      displayName: string;
      focusTrack: CommunityFocusTrack;
      primaryBrand: BrandId;
      memberTier: CommunityMemberTier;
      acceptedGuidelines: boolean;
      bio: string;
    }) => {
      if (!user) {
        throw new Error('Authentication required before joining the community.');
      }
      if (!input.acceptedGuidelines) {
        throw new Error('You must accept the community guidelines.');
      }

      const uid = user.uid;
      const cleanHandle = input.handle
        .trim()
        .replace(/[^a-zA-Z0-9_.-]/g, '')
        .slice(0, BLUEPRINT_LIMITS.HANDLE_MAX);
      if (cleanHandle.length < BLUEPRINT_LIMITS.HANDLE_MIN) {
        throw new Error('Handle must contain at least 3 valid alphanumeric characters.');
      }
      const cleanDisplayName = input.displayName.trim().slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
      if (cleanDisplayName.length < 2) {
        throw new Error('Display name must be at least 2 characters.');
      }
      const cleanBio = input.bio.trim().slice(0, BLUEPRINT_LIMITS.BIO_MAX);
      const safeBrand = sanitizeBrand(input.primaryBrand);
      const safeTier: CommunityMemberTier =
        input.memberTier === 'contributor' ? 'contributor' : 'explorer';

      const ref = doc(db, 'communityMembers', uid);
      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            uid,
            handle: cleanHandle,
            displayName: cleanDisplayName,
            focusTrack: input.focusTrack,
            primaryBrand: safeBrand,
            memberTier: safeTier,
            acceptedGuidelines: true,
            bio: cleanBio,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            handle: cleanHandle,
            displayName: cleanDisplayName,
            focusTrack: input.focusTrack,
            primaryBrand: safeBrand,
            memberTier: safeTier,
            bio: cleanBio,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `communityMembers/${uid}`);
      }
    },
    [user]
  );

  const saveAuditReport = useCallback(
    async (input: {
      brand: BrandId;
      totalPackages: number;
      outdatedPolicyCount: number;
      cloakedRiskCount: number;
      remediatedIds: string[];
      trustScore: number;
    }): Promise<string> => {
      if (!user) {
        throw new Error('Authentication required to save audit reports.');
      }
      const reportId = `audit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const boundedRemediated = input.remediatedIds
        .map((id) => id.trim().slice(0, 64))
        .filter(Boolean)
        .slice(0, BLUEPRINT_LIMITS.REMEDIATED_IDS_MAX);

      const clampInt = (n: number, min = 0, max = 100) =>
        Math.max(min, Math.min(max, Math.round(n)));
      const reportRef = doc(db, 'auditReports', reportId);

      try {
        await setDoc(reportRef, {
          reportId,
          ownerUid: user.uid,
          brand: sanitizeBrand(input.brand),
          totalPackages: clampInt(input.totalPackages),
          outdatedPolicyCount: clampInt(input.outdatedPolicyCount),
          cloakedRiskCount: clampInt(input.cloakedRiskCount),
          remediatedIds: boundedRemediated,
          trustScore: clampInt(input.trustScore),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return reportId;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `auditReports/${reportId}`);
      }
    },
    [user]
  );

  const deleteAuditReport = useCallback(
    async (reportId: string) => {
      if (!user) return;
      if (!BLUEPRINT_LIMITS.ID_REGEX.test(reportId)) return;
      const reportRef = doc(db, 'auditReports', reportId);
      try {
        await deleteDoc(reportRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `auditReports/${reportId}`);
      }
    },
    [user]
  );

  const saveUsbDeviceScan = useCallback(
    async (input: {
      brand: string;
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
    }): Promise<string> => {
      if (!user) {
        throw new Error('Authentication required to save USB audit summaries.');
      }
      const scanId = `usb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const clamp = (n: number, max: number) =>
        Math.max(0, Math.min(max, Math.round(Number.isFinite(n) ? n : 0)));
      const safeModel =
        input.deviceModel.trim().slice(0, BLUEPRINT_LIMITS.USB_DEVICE_MODEL_MAX) || 'USB Device';
      const safeAndroidVer =
        input.androidVersion.trim().slice(0, BLUEPRINT_LIMITS.USB_ANDROID_VER_MAX) || '15';
      const safeVerdict =
        input.verdictSummary.trim().slice(0, BLUEPRINT_LIMITS.USB_VERDICT_MAX) ||
        'USB inspection completed';
      const cleanSerialHash = input.serialHash
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, BLUEPRINT_LIMITS.USB_SERIAL_HASH_MAX);
      const safeSerialHash = cleanSerialHash.length >= 4 ? cleanSerialHash : 'usbhash0000';
      const validTrustTiers: DeviceTrustTier[] = ['Trusted', 'Known', 'Unknown', 'Suspicious'];
      const safeTrustTier: DeviceTrustTier = validTrustTiers.includes(input.deviceTrustTier)
        ? input.deviceTrustTier
        : 'Unknown';
      const ref = doc(db, 'usbDeviceScans', scanId);

      try {
        await setDoc(ref, {
          scanId,
          ownerUid: user.uid,
          brand: sanitizeUsbBrand(input.brand),
          hostOs: input.hostOs,
          deviceModel: safeModel,
          androidVersion: safeAndroidVer,
          rootTier: input.rootTier,
          deviceTrustTier: safeTrustTier,
          serialHash: safeSerialHash,
          flaggedArtifactCount: clamp(input.flaggedArtifactCount, 500),
          policyRiskCount: clamp(input.policyRiskCount, 100),
          queuedPurgeCount: clamp(input.queuedPurgeCount, 100),
          trustScore: clamp(input.trustScore, 100),
          verdictSummary: safeVerdict,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return scanId;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `usbDeviceScans/${scanId}`);
      }
    },
    [user]
  );

  const deleteUsbDeviceScan = useCallback(
    async (scanId: string) => {
      if (!user) return;
      if (!BLUEPRINT_LIMITS.ID_REGEX.test(scanId)) return;
      const ref = doc(db, 'usbDeviceScans', scanId);
      try {
        await deleteDoc(ref);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `usbDeviceScans/${scanId}`);
      }
    },
    [user]
  );

  const submitCommunityFlag = useCallback(
    async (input: {
      appName: string;
      packageName: string;
      category: CommunityFlagCategory;
      note: string;
    }): Promise<string> => {
      if (!user) {
        throw new Error('Authentication required to submit a policy flag.');
      }
      const flagId = `flag_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const rawHandle =
        communityProfile?.handle ||
        user.email?.split('@')[0] ||
        user.displayName ||
        'team_member';
      const safeHandle =
        rawHandle.replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, BLUEPRINT_LIMITS.HANDLE_MAX) ||
        'team_member';
      const safeAppName = input.appName.trim().slice(0, BLUEPRINT_LIMITS.APP_NAME_MAX);
      const safePackage = input.packageName
        .trim()
        .replace(/[^a-zA-Z0-9_.]/g, '')
        .slice(0, BLUEPRINT_LIMITS.PACKAGE_NAME_MAX);
      const safeNote = input.note.trim().slice(0, BLUEPRINT_LIMITS.NOTE_MAX);

      if (safeAppName.length < 2) throw new Error('App name must be at least 2 characters.');
      if (safePackage.length < 3 || !BLUEPRINT_LIMITS.PACKAGE_NAME_REGEX.test(safePackage)) {
        throw new Error('Package name must be a valid Android package ID (e.g., com.example.app).');
      }
      if (safeNote.length < 5) throw new Error('Technical note must be at least 5 characters.');

      const flagRef = doc(db, 'communityFlags', flagId);
      try {
        await setDoc(flagRef, {
          flagId,
          reporterUid: user.uid,
          reporterHandle: safeHandle.length >= 2 ? safeHandle : 'member',
          appName: safeAppName,
          packageName: safePackage,
          category: input.category,
          note: safeNote,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return flagId;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `communityFlags/${flagId}`);
      }
    },
    [user, communityProfile]
  );

  const moderateCommunityFlag = useCallback(
    async (flagId: string, status: CommunityFlagStatus) => {
      if (!user || !isAdmin) return;
      if (!BLUEPRINT_LIMITS.ID_REGEX.test(flagId)) return;
      const flagRef = doc(db, 'communityFlags', flagId);
      try {
        await updateDoc(flagRef, {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `communityFlags/${flagId}`);
      }
    },
    [user, isAdmin]
  );

  const deleteCommunityFlag = useCallback(
    async (flagId: string) => {
      if (!user) return;
      if (!BLUEPRINT_LIMITS.ID_REGEX.test(flagId)) return;
      const flagRef = doc(db, 'communityFlags', flagId);
      try {
        await deleteDoc(flagRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `communityFlags/${flagId}`);
      }
    },
    [user]
  );

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isSigningIn,
        isAdmin,
        userAccount,
        communityProfile,
        communityDirectory,
        communityFlags,
        auditReports,
        usbDeviceScans,
        signInWithGoogle,
        signOutUser,
        saveUserPreferences,
        saveCommunityProfile,
        saveAuditReport,
        deleteAuditReport,
        saveUsbDeviceScan,
        deleteUsbDeviceScan,
        submitCommunityFlag,
        moderateCommunityFlag,
        deleteCommunityFlag,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
