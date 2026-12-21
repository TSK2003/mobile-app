import { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import { getFirebaseFunctions, getFirestore, serverTimestamp } from './firebase';
import { Message, MessageStatus } from '@/types';
import { MESSAGE_PAGE_SIZE } from '@/constants';
import { logger } from '@/utils/errors';

function toMillis(value: unknown): number {
  if (typeof value === 'number') return value;
  if (value && typeof (value as FirebaseFirestoreTypes.Timestamp).toMillis === 'function') {
    return (value as FirebaseFirestoreTypes.Timestamp).toMillis();
  }
  return Date.now();
}

function mapMessageDoc(
  chatId: string,
  doc: FirebaseFirestoreTypes.QueryDocumentSnapshot
): Message {
  const data = doc.data();
  const hasPendingWrites = doc.metadata.hasPendingWrites;
  const rawStatus = String(data.status ?? 'sent') as MessageStatus;
  // Never falsely show delivered/read before server confirms the write.
  const status: MessageStatus = hasPendingWrites ? 'sending' : rawStatus;
  const createdMs = data.createdAt ? toMillis(data.createdAt) : toMillis(data.clientCreatedAt);

  return {
    id: doc.id,
    chatId,
    senderId: String(data.senderId ?? ''),
    text: String(data.text ?? ''),
    messageType: 'text',
    createdAt: createdMs,
    serverCreatedAt: data.createdAt ? toMillis(data.createdAt) : null,
    status,
    clientPending: hasPendingWrites,
  };
}

/**
 * Subscribes to the most recent page of messages in a conversation.
 * Uses includeMetadataChanges so offline-queued writes are visibly marked 'sending'.
 */
export function subscribeToLatestMessages(
  chatId: string,
  onMessages: (
    messages: Message[],
    oldestDoc: FirebaseFirestoreTypes.QueryDocumentSnapshot | null
  ) => void,
  onError: (error: unknown) => void
): () => void {
  return getFirestore()
    .collection('chats')
    .doc(chatId)
    .collection('messages')
    .orderBy('createdAt', 'desc')
    .limit(MESSAGE_PAGE_SIZE)
    .onSnapshot(
      { includeMetadataChanges: true },
      (snapshot) => {
        const docs = snapshot.docs;
        const messages = docs.map((doc) => mapMessageDoc(chatId, doc)).reverse();
        const oldestDoc = docs.length > 0 ? docs[docs.length - 1] ?? null : null;
        onMessages(messages, oldestDoc);
      },
      (error) => {
        logger.error('MessageService', 'Messages subscription error', error);
        onError(error);
      }
    );
}

/**
 * Loads an older page of messages using cursor-based pagination.
 */
export async function loadOlderMessages(
  chatId: string,
  cursorDoc: FirebaseFirestoreTypes.QueryDocumentSnapshot
): Promise<{
  messages: Message[];
  oldestDoc: FirebaseFirestoreTypes.QueryDocumentSnapshot | null;
  hasMore: boolean;
}> {
  const snapshot = await getFirestore()
    .collection('chats')
    .doc(chatId)
    .collection('messages')
    .orderBy('createdAt', 'desc')
    .startAfter(cursorDoc)
    .limit(MESSAGE_PAGE_SIZE)
    .get();

  const docs = snapshot.docs;
  return {
    messages: docs.map((doc) => mapMessageDoc(chatId, doc)).reverse(),
    oldestDoc: docs.length > 0 ? docs[docs.length - 1] ?? null : null,
    hasMore: docs.length === MESSAGE_PAGE_SIZE,
  };
}

/**
 * Persists a message with a client-generated stable ID to prevent duplicates on retry.
 * Firestore queues the write automatically when offline and syncs on reconnect.
 */
export async function sendTextMessage(params: {
  chatId: string;
  messageId: string;
  senderId: string;
  text: string;
}): Promise<void> {
  const { chatId, messageId, senderId, text } = params;
  const trimmed = text.trim();
  const db = getFirestore();
  const chatRef = db.collection('chats').doc(chatId);
  const messageRef = chatRef.collection('messages').doc(messageId);

  const batch = db.batch();
  batch.set(messageRef, {
    senderId,
    text: trimmed,
    messageType: 'text',
    createdAt: serverTimestamp(),
    clientCreatedAt: Date.now(),
    status: 'sent',
  });
  batch.update(chatRef, {
    lastMessage: trimmed.slice(0, 120),
    lastMessageAt: serverTimestamp(),
    lastMessageSenderId: senderId,
    lastMessageId: messageId,
  });

  await batch.commit();
}

/**
 * Server-side delivery acknowledgement so 'delivered' is only set when
 * the recipient device actually receives the message.
 */
export async function acknowledgeMessagesDelivered(chatId: string): Promise<void> {
  try {
    const callable = getFirebaseFunctions().httpsCallable<{ chatId: string }, { updated: number }>(
      'markMessagesDelivered'
    );
    await callable({ chatId });
  } catch (error) {
    logger.error('MessageService', 'markMessagesDelivered failed', error);
  }
}

/**
 * Server-side read receipt update that marks incoming messages 'read'
 * and resets the recipient's unread counter atomically.
 */
export async function acknowledgeMessagesRead(chatId: string): Promise<void> {
  try {
    const callable = getFirebaseFunctions().httpsCallable<{ chatId: string }, { updated: number }>(
      'markMessagesRead'
    );
    await callable({ chatId });
  } catch (error) {
    logger.error('MessageService', 'markMessagesRead failed', error);
  }
}
