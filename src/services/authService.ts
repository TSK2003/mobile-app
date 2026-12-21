import { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { getFirebaseAuth, getFirebaseFunctions } from './firebase';
import { unregisterCurrentDeviceToken } from './notificationService';
import { logger } from '@/utils/errors';

export function subscribeToAuthState(
  callback: (user: FirebaseAuthTypes.User | null) => void
): () => void {
  return getFirebaseAuth().onAuthStateChanged(callback);
}

export function getCurrentAuthUser(): FirebaseAuthTypes.User | null {
  return getFirebaseAuth().currentUser;
}

/**
 * Initiates Firebase Phone Authentication OTP delivery.
 * Never logs or persists any OTP value.
 */
export async function sendPhoneOtp(
  e164PhoneNumber: string,
  forceResend = false
): Promise<FirebaseAuthTypes.ConfirmationResult> {
  logger.info('AuthService', 'Requesting phone OTP', { forceResend });
  return getFirebaseAuth().signInWithPhoneNumber(e164PhoneNumber, forceResend);
}

export async function verifyPhoneOtp(
  confirmation: FirebaseAuthTypes.ConfirmationResult,
  code: string
): Promise<FirebaseAuthTypes.UserCredential | null> {
  logger.info('AuthService', 'Verifying phone OTP code');
  return confirmation.confirm(code);
}

export async function signOutUser(): Promise<void> {
  const uid = getCurrentAuthUser()?.uid;
  if (uid) {
    try {
      await unregisterCurrentDeviceToken(uid);
    } catch (error) {
      logger.warn('AuthService', 'Could not clean up FCM token before sign out');
      logger.error('AuthService', 'Token cleanup error', error);
    }
  }
  await getFirebaseAuth().signOut();
}

/**
 * Calls the deleteAccount Cloud Function to remove Firestore user data, tokens,
 * and Auth record safely server-side, then clears local auth session.
 */
export async function deleteCurrentAccount(): Promise<void> {
  const currentUser = getCurrentAuthUser();
  if (!currentUser) {
    throw new Error('You must be signed in to delete your account.');
  }

  try {
    await unregisterCurrentDeviceToken(currentUser.uid);
  } catch (error) {
    logger.warn('AuthService', 'Token cleanup before account deletion failed');
    logger.error('AuthService', 'Token cleanup error', error);
  }

  const callable = getFirebaseFunctions().httpsCallable('deleteUserAccount');
  await callable({});

  try {
    await getFirebaseAuth().signOut();
  } catch {
    // Session may already be invalidated after server-side deletion.
  }
}
