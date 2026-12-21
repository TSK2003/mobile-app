import * as admin from 'firebase-admin';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

async function assertParticipant(chatId: string, uid: string) {
  const chatSnap = await admin.firestore().collection('chats').doc(chatId).get();
  if (!chatSnap.exists) {
    throw new HttpsError('not-found', 'Conversation not found.');
  }
  const participants: string[] = Array.isArray(chatSnap.data()?.participants)
    ? chatSnap.data()!.participants.map(String)
    : [];
  if (!participants.includes(uid)) {
    throw new HttpsError('permission-denied', 'You are not a participant of this conversation.');
  }
}

/**
 * Marks all incoming 'sent' messages in a chat as 'delivered' once the
 * recipient device confirms receipt.
 */
export const markMessagesDelivered = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  const uid = request.auth.uid;
  const chatId = String(request.data?.chatId ?? '').trim();
  if (!chatId) {
    throw new HttpsError('invalid-argument', 'chatId is required.');
  }

  await assertParticipant(chatId, uid);

  const db = admin.firestore();
  const chatRef = db.collection('chats').doc(chatId);
  const pendingSnap = await chatRef
    .collection('messages')
    .where('status', '==', 'sent')
    .orderBy('createdAt', 'asc')
    .limit(100)
    .get();

  const batch = db.batch();
  let updated = 0;
  pendingSnap.forEach((doc) => {
    if (doc.data()?.senderId !== uid) {
      batch.update(doc.ref, { status: 'delivered' });
      updated += 1;
    }
  });

  batch.set(
    chatRef.collection('memberData').doc(uid),
    { lastDeliveredAt: admin.firestore.FieldValue.serverTimestamp() },
    { merge: true }
  );

  await batch.commit();
  return { updated };
});

/**
 * Marks all incoming unread messages in a chat as 'read' and resets the
 * caller's unreadCount atomically.
 */
export const markMessagesRead = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  const uid = request.auth.uid;
  const chatId = String(request.data?.chatId ?? '').trim();
  if (!chatId) {
    throw new HttpsError('invalid-argument', 'chatId is required.');
  }

  await assertParticipant(chatId, uid);

  const db = admin.firestore();
  const chatRef = db.collection('chats').doc(chatId);
  const [sentSnap, deliveredSnap] = await Promise.all([
    chatRef
      .collection('messages')
      .where('status', '==', 'sent')
      .orderBy('createdAt', 'asc')
      .limit(100)
      .get(),
    chatRef
      .collection('messages')
      .where('status', '==', 'delivered')
      .orderBy('createdAt', 'asc')
      .limit(100)
      .get(),
  ]);

  const batch = db.batch();
  let updated = 0;

  for (const snap of [sentSnap, deliveredSnap]) {
    snap.forEach((doc) => {
      if (doc.data()?.senderId !== uid) {
        batch.update(doc.ref, { status: 'read' });
        updated += 1;
      }
    });
  }

  batch.set(
    chatRef.collection('memberData').doc(uid),
    {
      unreadCount: 0,
      lastReadAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  await batch.commit();
  return { updated };
});
