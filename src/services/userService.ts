import { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import { getFirebaseFunctions, getFirestore, serverTimestamp } from './firebase';
import { PublicUserSummary, UserProfile } from '@/types';
import { logger } from '@/utils/errors';

function toMillis(value: unknown): number | null {
  if (typeof value === 'number') return value;
  if (value && typeof (value as FirebaseFirestoreTypes.Timestamp).toMillis === 'function') {
    return (value as FirebaseFirestoreTypes.Timestamp).toMillis();
  }
  return null;
}

export function mapUserDoc(
  uid: string,
  data: FirebaseFirestoreTypes.DocumentData
): UserProfile {
  return {
    uid,
    displayName: String(data.displayName ?? 'ConnectChat User'),
    displayNameLower: typeof data.displayNameLower === 'string' ? data.displayNameLower : undefined,
    phoneNumber: String(data.phoneNumber ?? ''),
    photoURL: typeof data.photoURL === 'string' ? data.photoURL : null,
    about: typeof data.about === 'string' ? data.about : 'Available on ConnectChat',
    createdAt: toMillis(data.createdAt),
    lastActiveAt: toMillis(data.lastActiveAt),
    privacy: {
      showLastSeen: data.privacy?.showLastSeen !== false,
      showNotificationPreview: data.privacy?.showNotificationPreview !== false,
    },
  };
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getFirestore().collection('users').doc(uid).get();
  if (!snap.exists) return null;
  const data = snap.data();
  return data ? mapUserDoc(snap.id, data) : null;
}

export async function createOrUpdateProfile(params: {
  uid: string;
  phoneNumber: string;
  displayName: string;
  about?: string;
  photoURL?: string | null;
  isNewProfile: boolean;
}): Promise<UserProfile> {
  const { uid, phoneNumber, displayName, about, photoURL, isNewProfile } = params;
  const trimmedName = displayName.trim();
  const ref = getFirestore().collection('users').doc(uid);

  const payload: Record<string, unknown> = {
    uid,
    phoneNumber,
    displayName: trimmedName,
    displayNameLower: trimmedName.toLowerCase(),
    about: (about ?? 'Available on ConnectChat').trim(),
    lastActiveAt: serverTimestamp(),
  };

  if (photoURL !== undefined) {
    payload.photoURL = photoURL;
  } else if (isNewProfile) {
    payload.photoURL = null;
  }

  if (isNewProfile) {
    payload.createdAt = serverTimestamp();
    payload.privacy = {
      showLastSeen: true,
      showNotificationPreview: true,
    };
  }

  await ref.set(payload, { merge: true });
  const fresh = await ref.get();
  const freshData = fresh.data();
  return mapUserDoc(uid, freshData ?? { uid, phoneNumber, displayName: trimmedName });
}

export async function updateUserPrivacy(
  uid: string,
  privacy: { showLastSeen?: boolean; showNotificationPreview?: boolean }
): Promise<void> {
  const updateData: Record<string, unknown> = {};
  if (typeof privacy.showLastSeen === 'boolean') {
    updateData['privacy.showLastSeen'] = privacy.showLastSeen;
  }
  if (typeof privacy.showNotificationPreview === 'boolean') {
    updateData['privacy.showNotificationPreview'] = privacy.showNotificationPreview;
  }
  if (Object.keys(updateData).length === 0) return;
  await getFirestore().collection('users').doc(uid).update(updateData);
}

export async function touchLastActive(uid: string): Promise<void> {
  try {
    await getFirestore().collection('users').doc(uid).update({
      lastActiveAt: serverTimestamp(),
    });
  } catch (error) {
    logger.warn('UserService', 'Failed to update lastActiveAt');
    logger.error('UserService', 'lastActiveAt error', error);
  }
}

/**
 * Performs secure server-side user lookup through Cloud Functions so the full
 * user phone directory is never exposed to clients.
 */
export async function searchUsersSecurely(query: string): Promise<PublicUserSummary[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const callable = getFirebaseFunctions().httpsCallable<{ query: string }, { users: PublicUserSummary[] }>(
    'lookupUsers'
  );
  const response = await callable({ query: trimmed });
  return Array.isArray(response.data?.users) ? response.data.users : [];
}

export function subscribeToUserPresence(
  uid: string,
  callback: (summary: PublicUserSummary | null) => void
): () => void {
  return getFirestore()
    .collection('users')
    .doc(uid)
    .onSnapshot(
      (snap) => {
        if (!snap.exists) {
          callback(null);
          return;
        }
        const data = snap.data();
        if (!data) {
          callback(null);
          return;
        }
        const showLastSeen = data.privacy?.showLastSeen !== false;
        callback({
          uid: snap.id,
          displayName: String(data.displayName ?? 'ConnectChat User'),
          phoneNumber: String(data.phoneNumber ?? ''),
          photoURL: typeof data.photoURL === 'string' ? data.photoURL : null,
          lastActiveAt: showLastSeen ? toMillis(data.lastActiveAt) : null,
          showLastSeen,
        });
      },
      (error) => {
        logger.error('UserService', 'Presence subscription error', error);
      }
    );
}
