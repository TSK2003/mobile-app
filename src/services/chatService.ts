import { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import { getFirebaseFunctions, getFirestore } from './firebase';
import { Chat, ChatListItem, PublicUserSummary } from '@/types';
import { buildPrivateChatId } from '@/utils';
import { logger } from '@/utils/errors';

function toMillis(value: unknown): number | null {
  if (typeof value === 'number') return value;
  if (value && typeof (value as FirebaseFirestoreTypes.Timestamp).toMillis === 'function') {
    return (value as FirebaseFirestoreTypes.Timestamp).toMillis();
  }
  return null;
}

export function mapChatDoc(id: string, data: FirebaseFirestoreTypes.DocumentData): Chat {
  return {
    id,
    participants: Array.isArray(data.participants) ? data.participants.map(String) : [],
    participantSummaries:
      typeof data.participantSummaries === 'object' && data.participantSummaries !== null
        ? (data.participantSummaries as Chat['participantSummaries'])
        : undefined,
    createdAt: toMillis(data.createdAt),
    lastMessage: String(data.lastMessage ?? ''),
    lastMessageAt: toMillis(data.lastMessageAt),
    lastMessageSenderId: typeof data.lastMessageSenderId === 'string' ? data.lastMessageSenderId : null,
    lastMessageId: typeof data.lastMessageId === 'string' ? data.lastMessageId : null,
  };
}

/**
 * Creates or returns an existing 1-to-1 private chat via Cloud Function so
 * duplicates are prevented server-side and participant validation is enforced.
 */
export async function createOrGetPrivateChat(params: {
  currentUid: string;
  targetUid: string;
}): Promise<string> {
  const { currentUid, targetUid } = params;
  if (currentUid === targetUid) {
    throw new Error('You cannot start a conversation with yourself.');
  }

  const callable = getFirebaseFunctions().httpsCallable<{ targetUid: string }, { chatId: string }>(
    'createPrivateChat'
  );
  const result = await callable({ targetUid });
  if (result.data?.chatId) {
    return result.data.chatId;
  }
  return buildPrivateChatId(currentUid, targetUid);
}

/**
 * Subscribes to the current user's conversations and merges each chat's
 * memberData document for accurate unread counts and notification preferences.
 */
export function subscribeToUserChats(
  currentUid: string,
  onUpdate: (items: ChatListItem[]) => void,
  onError: (error: unknown) => void
): () => void {
  const memberUnsubs = new Map<string, () => void>();
  const memberState = new Map<string, { unreadCount: number; notificationEnabled: boolean }>();
  let latestChats: Chat[] = [];

  const emit = () => {
    const items: ChatListItem[] = latestChats.map((chat) => {
      const otherUid = chat.participants.find((uid) => uid !== currentUid) ?? currentUid;
      const summary = chat.participantSummaries?.[otherUid];
      const otherUser: PublicUserSummary = {
        uid: otherUid,
        displayName: summary?.displayName ?? 'ConnectChat User',
        phoneNumber: summary?.phoneNumber ?? '',
        photoURL: summary?.photoURL ?? null,
      };
      const meta = memberState.get(chat.id);
      return {
        chat,
        otherUser,
        unreadCount: meta?.unreadCount ?? 0,
        notificationEnabled: meta?.notificationEnabled !== false,
      };
    });
    onUpdate(items);
  };

  const chatsUnsub = getFirestore()
    .collection('chats')
    .where('participants', 'array-contains', currentUid)
    .orderBy('lastMessageAt', 'desc')
    .limit(50)
    .onSnapshot(
      (snapshot) => {
        latestChats = snapshot.docs.map((doc) => mapChatDoc(doc.id, doc.data()));
        const activeIds = new Set(latestChats.map((c) => c.id));

        // Clean up removed chats' memberData listeners.
        for (const [chatId, unsub] of memberUnsubs.entries()) {
          if (!activeIds.has(chatId)) {
            unsub();
            memberUnsubs.delete(chatId);
            memberState.delete(chatId);
          }
        }

        // Attach memberData listener for newly discovered chats.
        for (const chat of latestChats) {
          if (!memberUnsubs.has(chat.id)) {
            const unsub = getFirestore()
              .collection('chats')
              .doc(chat.id)
              .collection('memberData')
              .doc(currentUid)
              .onSnapshot(
                (memberSnap) => {
                  const data = memberSnap.data();
                  memberState.set(chat.id, {
                    unreadCount: typeof data?.unreadCount === 'number' ? data.unreadCount : 0,
                    notificationEnabled: data?.notificationEnabled !== false,
                  });
                  emit();
                },
                (err) => logger.error('ChatService', 'memberData listener error', err)
              );
            memberUnsubs.set(chat.id, unsub);
          }
        }

        emit();
      },
      (error) => {
        logger.error('ChatService', 'Chats subscription error', error);
        onError(error);
      }
    );

  return () => {
    chatsUnsub();
    for (const unsub of memberUnsubs.values()) {
      unsub();
    }
    memberUnsubs.clear();
  };
}

export async function getChatById(chatId: string): Promise<Chat | null> {
  const snap = await getFirestore().collection('chats').doc(chatId).get();
  if (!snap.exists) return null;
  const data = snap.data();
  return data ? mapChatDoc(snap.id, data) : null;
}

export async function toggleChatNotifications(
  chatId: string,
  uid: string,
  enabled: boolean
): Promise<void> {
  await getFirestore()
    .collection('chats')
    .doc(chatId)
    .collection('memberData')
    .doc(uid)
    .set({ notificationEnabled: enabled }, { merge: true });
}
