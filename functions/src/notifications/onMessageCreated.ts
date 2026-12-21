import * as admin from 'firebase-admin';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import * as logger from 'firebase-functions/logger';

const NOTIFICATION_CHANNEL_ID = 'connectchat_messages';
const INVALID_TOKEN_CODES = new Set([
  'messaging/invalid-registration-token',
  'messaging/registration-token-not-registered',
]);

/**
 * Triggered when a new message is written to chats/{chatId}/messages/{messageId}.
 * - Guarantees idempotency using processedNotifications/{eventId}.
 * - Atomically increments recipient unreadCount inside a transaction.
 * - Sends FCM push notification (never to sender), honoring privacy preferences.
 * - Cleans up expired/invalid FCM tokens automatically.
 * - Does NOT log message contents.
 */
export const onMessageCreated = onDocumentCreated(
  'chats/{chatId}/messages/{messageId}',
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const { chatId, messageId } = event.params;
    const messageData = snap.data();
    const senderId = String(messageData.senderId ?? '');
    const rawText = String(messageData.text ?? '');
    if (!senderId || !rawText) return;

    const db = admin.firestore();
    const eventRef = db.collection('processedNotifications').doc(`${chatId}_${messageId}`);

    // Idempotency guard against duplicate triggers.
    const alreadyProcessed = await db.runTransaction(async (tx) => {
      const existing = await tx.get(eventRef);
      if (existing.exists) return true;
      tx.set(eventRef, {
        chatId,
        messageId,
        processedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      return false;
    });

    if (alreadyProcessed) {
      logger.info('Skipping duplicate message event', { chatId, messageId });
      return;
    }

    const chatSnap = await db.collection('chats').doc(chatId).get();
    if (!chatSnap.exists) return;

    const chatData = chatSnap.data() ?? {};
    const participants: string[] = Array.isArray(chatData.participants)
      ? chatData.participants.map(String)
      : [];

    const recipients = participants.filter((uid) => uid !== senderId);
    if (recipients.length === 0) return;

    const senderSummary = chatData.participantSummaries?.[senderId];
    let senderName = typeof senderSummary?.displayName === 'string' ? senderSummary.displayName : '';
    if (!senderName) {
      const senderSnap = await db.collection('users').doc(senderId).get();
      senderName = String(senderSnap.data()?.displayName ?? 'ConnectChat User');
    }

    for (const recipientUid of recipients) {
      // Increment unread count atomically.
      const memberRef = db.collection('chats').doc(chatId).collection('memberData').doc(recipientUid);
      const notificationEnabled = await db.runTransaction(async (tx) => {
        const memberSnap = await tx.get(memberRef);
        const currentUnread =
          memberSnap.exists && typeof memberSnap.data()?.unreadCount === 'number'
            ? memberSnap.data()!.unreadCount
            : 0;
        const enabled = !memberSnap.exists || memberSnap.data()?.notificationEnabled !== false;
        tx.set(
          memberRef,
          {
            unreadCount: currentUnread + 1,
            notificationEnabled: enabled,
          },
          { merge: true }
        );
        return enabled;
      });

      if (!notificationEnabled) continue;

      // Honor recipient's privacy preference for notification previews.
      const recipientUserSnap = await db.collection('users').doc(recipientUid).get();
      const showPreview = recipientUserSnap.data()?.privacy?.showNotificationPreview !== false;
      const preview = showPreview
        ? rawText.length > 100
          ? `${rawText.slice(0, 97)}...`
          : rawText
        : 'New message';

      const tokenSnaps = await db
        .collection('deviceTokens')
        .doc(recipientUid)
        .collection('tokens')
        .get();

      if (tokenSnaps.empty) continue;

      const tokens: { id: string; token: string }[] = [];
      tokenSnaps.forEach((doc) => {
        const token = doc.data()?.token;
        if (typeof token === 'string' && token.length > 0) {
          tokens.push({ id: doc.id, token });
        }
      });

      if (tokens.length === 0) continue;

      try {
        const response = await admin.messaging().sendEachForMulticast({
          tokens: tokens.map((t) => t.token),
          notification: {
            title: senderName,
            body: preview,
          },
          data: {
            chatId,
            messageId,
            senderId,
            senderName,
          },
          android: {
            priority: 'high',
            notification: {
              channelId: NOTIFICATION_CHANNEL_ID,
              sound: 'default',
            },
          },
        });

        // Remove expired or unregistered tokens.
        const cleanupDeletes: Promise<FirebaseFirestore.WriteResult>[] = [];
        response.responses.forEach((res, idx) => {
          if (!res.success && res.error && INVALID_TOKEN_CODES.has(res.error.code)) {
            const badToken = tokens[idx];
            if (badToken) {
              cleanupDeletes.push(
                db
                  .collection('deviceTokens')
                  .doc(recipientUid)
                  .collection('tokens')
                  .doc(badToken.id)
                  .delete()
              );
            }
          }
        });

        if (cleanupDeletes.length > 0) {
          await Promise.allSettled(cleanupDeletes);
        }
      } catch (error) {
        logger.error('Failed to deliver FCM notification', { chatId, messageId, error });
      }
    }
  }
);
