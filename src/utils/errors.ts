import { IS_DEV } from '@/constants';

/**
 * Safe logger that suppresses verbose/debug output in production
 * and never logs message contents, OTP values, or secrets.
 */
export const logger = {
  info(scope: string, message: string, meta?: Record<string, unknown>) {
    if (IS_DEV) {
      console.log(`[${scope}] ${message}`, meta ?? '');
    }
  },
  warn(scope: string, message: string, meta?: Record<string, unknown>) {
    if (IS_DEV) {
      console.warn(`[${scope}] ${message}`, meta ?? '');
    }
  },
  error(scope: string, message: string, error?: unknown) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : undefined;
    if (IS_DEV) {
      console.error(`[${scope}] ${message}`, code ? { code } : error);
    }
  },
};

const FIREBASE_ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-phone-number': 'Please enter a valid phone number with country code.',
  'auth/missing-phone-number': 'Phone number is required.',
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
  'auth/invalid-verification-code': 'The verification code is incorrect. Please try again.',
  'auth/code-expired': 'This verification code has expired. Request a new code.',
  'auth/session-expired': 'The verification session expired. Please request a new OTP.',
  'auth/quota-exceeded': 'SMS limit reached temporarily. Try again later or use a test number.',
  'auth/network-request-failed': 'No internet connection. Check mobile data, Wi-Fi, or hotspot.',
  'auth/requires-recent-login': 'For security, please sign in again before deleting your account.',
  'auth/app-not-authorized': 'This Android app build is not authorized in Firebase (check SHA-1/SHA-256).',
  'auth/captcha-check-failed': 'Verification check failed. Ensure Google Play Services is available.',
  'firestore/permission-denied': 'You do not have permission to perform this action.',
  'firestore/unavailable': 'Cannot reach ConnectChat servers. Check your internet connection.',
  'permission-denied': 'You do not have permission to perform this action.',
  unavailable: 'Service is temporarily unavailable. Check your internet connection.',
  unauthenticated: 'Please sign in to continue.',
  'functions/unauthenticated': 'Please sign in to continue.',
  'functions/invalid-argument': 'Invalid request details. Please check your input.',
  'functions/not-found': 'The requested user or conversation was not found.',
  'functions/already-exists': 'This record already exists.',
  'functions/resource-exhausted': 'Too many requests. Please slow down and try again.',
  'storage/unauthorized': 'You are not allowed to upload this image.',
  'storage/canceled': 'Upload was cancelled.',
  'storage/unknown': 'Could not upload the image. Please try again.',
};

export function getUserFriendlyError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!error) return fallback;

  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code: unknown }).code);
    const mapped = FIREBASE_ERROR_MESSAGES[code];
    if (mapped) return mapped;
  }

  if (error instanceof Error && error.message) {
    const lower = error.message.toLowerCase();
    if (lower.includes('network') || lower.includes('offline') || lower.includes('internet')) {
      return 'No internet connection. Check mobile data, Wi-Fi, or hotspot.';
    }
    if (lower.includes('permission-denied') || lower.includes('permission denied')) {
      return 'You do not have permission to perform this action.';
    }
    return error.message.length < 160 ? error.message : fallback;
  }

  return fallback;
}
