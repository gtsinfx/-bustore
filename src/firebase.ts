import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { BrandId } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (Firestore offline).');
      return false;
    }
    return true;
  }
}

testConnection();

// Synchronized validation bounds from firebase-blueprint.json
export const APP_ADMIN_EMAIL = 'gtsinfx@gmail.com';

export const BLUEPRINT_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  HANDLE_REGEX: /^[a-zA-Z0-9_.-]+$/,
  PACKAGE_NAME_REGEX: /^[a-zA-Z0-9_.]+$/,
  HANDLE_MIN: 3,
  HANDLE_MAX: 32,
  DISPLAY_NAME_MAX: 64,
  USER_NAME_MAX: 100,
  EMAIL_MAX: 160,
  BIO_MAX: 280,
  APP_NAME_MAX: 80,
  PACKAGE_NAME_MAX: 120,
  NOTE_MAX: 280,
  USB_DEVICE_MODEL_MAX: 80,
  USB_ANDROID_VER_MAX: 24,
  USB_SERIAL_HASH_MAX: 24,
  USB_VERDICT_MAX: 280,
  REMEDIATED_IDS_MAX: 30,
  VALID_BRANDS: [
    'Samsung',
    'Google',
    'Xiaomi',
    'OPPO',
    'Realme',
    'Vivo',
    'OnePlus',
    'Nothing',
  ] as readonly BrandId[],
};

export function sanitizeBrand(brand: string): BrandId {
  return BLUEPRINT_LIMITS.VALID_BRANDS.includes(brand as BrandId)
    ? (brand as BrandId)
    : 'Samsung';
}

export function sanitizeUsbBrand(brand: string): BrandId | 'Custom' {
  const lower = brand.trim().toLowerCase();
  const matched = BLUEPRINT_LIMITS.VALID_BRANDS.find((b) => b.toLowerCase() === lower);
  if (matched) return matched;
  if (lower.includes('poco') || lower.includes('redmi') || lower.includes('xiaomi')) return 'Xiaomi';
  if (lower.includes('pixel') || lower.includes('google')) return 'Google';
  if (lower.includes('samsung') || lower.includes('galaxy')) return 'Samsung';
  if (lower.includes('oppo')) return 'OPPO';
  if (lower.includes('realme')) return 'Realme';
  if (lower.includes('vivo') || lower.includes('iqoo')) return 'Vivo';
  if (lower.includes('oneplus')) return 'OnePlus';
  if (lower.includes('nothing') || lower.includes('cmf')) return 'Nothing';
  return 'Custom';
}

