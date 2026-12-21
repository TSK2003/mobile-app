import * as admin from 'firebase-admin';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

interface LookupResult {
  uid: string;
  displayName: string;
  phoneNumber: string;
  photoURL: string | null;
}

/**
 * Protected user lookup so the full phone directory is never exposed publicly.
 * Supports:
 * - Exact phone number lookup (with or without leading '+').
 * - Prefix search on displayNameLower (minimum 2 characters, capped at 15 results).
 */
export const lookupUsers = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const callerUid = request.auth.uid;
  const rawQuery = String(request.data?.query ?? '').trim();
  if (rawQuery.length < 2 || rawQuery.length > 60) {
    throw new HttpsError('invalid-argument', 'Query must be between 2 and 60 characters.');
  }

  const db = admin.firestore();
  const isPhoneLike = /^\+?\d{6,15}$/.test(rawQuery.replace(/\s|-/g, ''));

  const users: LookupResult[] = [];

  if (isPhoneLike) {
    const cleaned = rawQuery.replace(/\s|-/g, '');
    const candidates = new Set<string>([cleaned]);
    if (!cleaned.startsWith('+')) {
      candidates.add(`+${cleaned}`);
      if (cleaned.length === 10) {
        candidates.add(`+91${cleaned}`);
      }
    }

    for (const phone of candidates) {
      const snap = await db.collection('users').where('phoneNumber', '==', phone).limit(5).get();
      snap.forEach((doc) => {
        if (doc.id === callerUid) return;
        const data = doc.data();
        if (!users.some((u) => u.uid === doc.id)) {
          users.push({
            uid: doc.id,
            displayName: String(data.displayName ?? 'ConnectChat User'),
            phoneNumber: String(data.phoneNumber ?? ''),
            photoURL: typeof data.photoURL === 'string' ? data.photoURL : null,
          });
        }
      });
    }
  } else {
    const prefix = rawQuery.toLowerCase();
    const snap = await db
      .collection('users')
      .orderBy('displayNameLower')
      .startAt(prefix)
      .endAt(`${prefix}\uf8ff`)
      .limit(15)
      .get();

    snap.forEach((doc) => {
      if (doc.id === callerUid) return;
      const data = doc.data();
      users.push({
        uid: doc.id,
        displayName: String(data.displayName ?? 'ConnectChat User'),
        phoneNumber: String(data.phoneNumber ?? ''),
        photoURL: typeof data.photoURL === 'string' ? data.photoURL : null,
      });
    });
  }

  return { users };
});
