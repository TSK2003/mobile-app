import * as admin from 'firebase-admin';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';

/**
 * Deletes the authenticated user's profile, FCM device tokens, profile photo,
 * and Firebase Auth account cleanly on the server.
 */
export const deleteUserAccount = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  const db = admin.firestore();

  try {
    // 1. Delete all registered FCM tokens for this user.
    const tokensSnap = await db.collection('deviceTokens').doc(uid).collection('tokens').get();
    if (!tokensSnap.empty) {
      const batch = db.batch();
      tokensSnap.forEach((doc) => batch.delete(doc.ref));
      await batch.commit();
    }

    // 2. Delete user profile document.
    await db.collection('users').doc(uid).delete();

    // 3. Remove uploaded profile avatar if present.
    try {
      await admin.storage().bucket().file(`profilePhotos/${uid}/avatar.jpg`).delete();
    } catch {
      // Avatar may not exist; safe to ignore.
    }

    // 4. Delete Firebase Auth account.
    await admin.auth().deleteUser(uid);

    return { deleted: true };
  } catch (error) {
    logger.error('Account deletion failed', { uid, error });
    throw new HttpsError('internal', 'Failed to delete account. Please try again.');
  }
});
