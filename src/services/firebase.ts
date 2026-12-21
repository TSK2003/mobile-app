import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import functions from '@react-native-firebase/functions';
import messaging from '@react-native-firebase/messaging';
import storage from '@react-native-firebase/storage';
import { EMULATOR_HOST, FIREBASE_REGION, USE_FIREBASE_EMULATOR } from '@/constants';
import { logger } from '@/utils/errors';

let initialized = false;

/**
 * Configures React Native Firebase native modules once at startup.
 * Enables Firestore offline caching so chats remain readable during temporary
 * network drops (e.g. mobile data switches or hotspot disconnects).
 */
export function initializeFirebase(): void {
  if (initialized) return;
  initialized = true;

  try {
    firestore().settings({
      persistence: true,
      cacheSizeBytes: firestore.CACHE_SIZE_UNLIMITED,
    });

    if (USE_FIREBASE_EMULATOR) {
      auth().useEmulator(`http://${EMULATOR_HOST}:9099`);
      firestore().useEmulator(EMULATOR_HOST, 8080);
      functions(undefined).useEmulator(EMULATOR_HOST, 5001);
      storage().useEmulator(EMULATOR_HOST, 9199);
      logger.info('Firebase', 'Connected to Firebase Emulator Suite', { host: EMULATOR_HOST });
    }
  } catch (error) {
    logger.error('Firebase', 'Failed to initialize Firebase settings', error);
  }
}

export function getFirebaseAuth() {
  initializeFirebase();
  return auth();
}

export function getFirestore() {
  initializeFirebase();
  return firestore();
}

export function getFirebaseFunctions() {
  initializeFirebase();
  return functions(undefined);
}

export function getFirebaseFunctionsRegion() {
  initializeFirebase();
  // Use the configured region for all Cloud Functions calls.
  return FIREBASE_REGION;
}

export function getFirebaseMessaging() {
  initializeFirebase();
  return messaging();
}

export function getFirebaseStorage() {
  initializeFirebase();
  return storage();
}

export const serverTimestamp = () => firestore.FieldValue.serverTimestamp();
export const arrayUnion = (...values: unknown[]) => firestore.FieldValue.arrayUnion(...values);
