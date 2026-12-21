import * as admin from 'firebase-admin';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

function buildPrivateChatId(uidA: string, uidB: string): string {
  const sorted = [uidA.trim(), uidB.trim()].sort();
  return `${sorted[0]}__${sorted[1]}`;
}

/**
 * Creates or returns an existing 1-to-1 private conversation.
 * Prevents duplicate conversations between the same pair of users.
 */
export const createPrivateChat = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const currentUid = request.auth.uid;
  const targetUid = String(request.data?.targetUid ?? '').trim();

  if (!targetUid) {
    throw new HttpsError('invalid-argument', 'Target user ID is required.');
  }
  if (targetUid === currentUid) {
    throw new HttpsError('invalid-argument', 'Cannot start a chat with yourself.');
  }

  const db = admin.firestore();
  const [currentSnap, targetSnap] = await Promise.all([
    db.collection('users').doc(currentUid).get(),
    db.collection('users').doc(targetUid).get(),
  ]);

  if (!currentSnap.exists || !targetSnap.exists) {
    throw new HttpsError('not-found', 'User profile not found.');
  }

  const chatId = buildPrivateChatId(currentUid, targetUid);
  const chatRef = db.collection('chats').doc(chatId);
  const currentData = currentSnap.data() ?? {};
  const targetData = targetSnap.data() ?? {};

  await db.runTransaction(async (tx) => {
    const existing = await tx.get(chatRef);
    const participantSummaries = {
      [currentUid]: {
        displayName: String(currentData.displayName ?? 'ConnectChat User'),
        photoURL: typeof currentData.photoURL === 'string' ? currentData.photoURL : null,
        phoneNumber: String(currentData.phoneNumber ?? ''),
      },
      [targetUid]: {
        displayName: String(targetData.displayName ?? 'ConnectChat User'),
        photoURL: typeof targetData.photoURL === 'string' ? targetData.photoURL : null,
        phoneNumber: String(targetData.phoneNumber ?? ''),
      },
    };

    if (existing.exists) {
      tx.update(chatRef, { participantSummaries });
      return;
    }

    const participants = [currentUid, targetUid].sort();
    tx.set(chatRef, {
      participants,
      participantSummaries,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      lastMessage: '',
      lastMessageAt: admin.firestore.FieldValue.serverTimestamp(),
      lastMessageSenderId: null,
      lastMessageId: null,
    });

    for (const uid of participants) {
      tx.set(chatRef.collection('memberData').doc(uid), {
        unreadCount: 0,
        lastReadAt: admin.firestore.FieldValue.serverTimestamp(),
        lastDeliveredAt: admin.firestore.FieldValue.serverTimestamp(),
        notificationEnabled: true,
      });
    }
  });

  return { chatId };
});
