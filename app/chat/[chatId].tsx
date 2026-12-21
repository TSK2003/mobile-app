import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import { Avatar, ChatBubble, EmptyState, ErrorBanner } from '@/components';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useChatStore } from '@/store/chatStore';
import { getChatById } from '@/services/chatService';
import { subscribeToUserPresence } from '@/services/userService';
import {
  acknowledgeMessagesRead,
  loadOlderMessages,
  sendTextMessage,
  subscribeToLatestMessages,
} from '@/services/messageService';
import { Message, PublicUserSummary } from '@/types';
import {
  formatLastSeen,
  generateClientMessageId,
  messageTextSchema,
} from '@/utils';
import { getUserFriendlyError } from '@/utils/errors';

export default function ConversationScreen() {
  const { chatId } = useLocalSearchParams<{ chatId: string }>();
  const router = useRouter();
  const { colors, radius, spacing, typography } = useTheme();

  const firebaseUid = useAuthStore((s) => s.firebaseUid);
  const setActiveChatId = useChatStore((s) => s.setActiveChatId);
  const serverMessages = useChatStore((s) => (chatId ? s.messagesByChat[chatId] ?? [] : []));
  const pendingMessages = useChatStore((s) =>
    chatId ? s.pendingMessagesByChat[chatId] ?? [] : []
  );
  const setServerMessages = useChatStore((s) => s.setServerMessages);
  const upsertPendingMessage = useChatStore((s) => s.upsertPendingMessage);
  const removePendingMessage = useChatStore((s) => s.removePendingMessage);
  const markPendingMessageFailed = useChatStore((s) => s.markPendingMessageFailed);

  const [otherUser, setOtherUser] = useState<PublicUserSummary | null>(null);
  const [olderMessages, setOlderMessages] = useState<Message[]>([]);
  const [hasMoreOlder, setHasMoreOlder] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const oldestDocRef = useRef<FirebaseFirestoreTypes.QueryDocumentSnapshot | null>(null);
  const listRef = useRef<FlatList<Message>>(null);
  const readAckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track active chat for suppressing duplicate foreground toast banners.
  useEffect(() => {
    if (!chatId) return;
    setActiveChatId(chatId);
    return () => setActiveChatId(null);
  }, [chatId, setActiveChatId]);

  // Load chat metadata and subscribe to recipient presence.
  useEffect(() => {
    if (!chatId || !firebaseUid) return;
    let unsubPresence: (() => void) | undefined;
    let mounted = true;

    getChatById(chatId)
      .then((chat) => {
        if (!mounted || !chat) return;
        const otherUid = chat.participants.find((u) => u !== firebaseUid);
        if (!otherUid) return;
        const fallbackSummary = chat.participantSummaries?.[otherUid];
        if (fallbackSummary) {
          setOtherUser({
            uid: otherUid,
            displayName: fallbackSummary.displayName,
            phoneNumber: fallbackSummary.phoneNumber,
            photoURL: fallbackSummary.photoURL,
          });
        }
        unsubPresence = subscribeToUserPresence(otherUid, (summary) => {
          if (mounted && summary) setOtherUser(summary);
        });
      })
      .catch((err) => {
        if (mounted) setError(getUserFriendlyError(err, 'Unable to load conversation details.'));
      });

    return () => {
      mounted = false;
      unsubPresence?.();
    };
  }, [chatId, firebaseUid]);

  // Subscribe to latest message window and trigger debounced read receipt.
  useEffect(() => {
    if (!chatId || !firebaseUid) return;
    setLoadingInitial(true);

    const scheduleReadAck = () => {
      if (readAckTimer.current) clearTimeout(readAckTimer.current);
      readAckTimer.current = setTimeout(() => {
        acknowledgeMessagesRead(chatId);
      }, 450);
    };

    const unsub = subscribeToLatestMessages(
      chatId,
      (messages, oldestDoc) => {
        if (!oldestDocRef.current && oldestDoc) {
          oldestDocRef.current = oldestDoc;
        }
        setServerMessages(chatId, messages);
        setLoadingInitial(false);

        const hasUnreadIncoming = messages.some(
          (m) => m.senderId !== firebaseUid && m.status !== 'read'
        );
        if (hasUnreadIncoming) {
          scheduleReadAck();
        }
      },
      (err) => {
        setLoadingInitial(false);
        setError(getUserFriendlyError(err, 'Unable to sync messages.'));
      }
    );

    scheduleReadAck();

    return () => {
      unsub();
      if (readAckTimer.current) clearTimeout(readAckTimer.current);
    };
  }, [chatId, firebaseUid, setServerMessages]);

  // Merge older paginated messages, live server messages, and local pending/failed messages.
  const combinedMessages = useMemo(() => {
    const map = new Map<string, Message>();
    for (const msg of olderMessages) map.set(msg.id, msg);
    for (const msg of serverMessages) map.set(msg.id, msg);
    for (const msg of pendingMessages) {
      if (!map.has(msg.id)) map.set(msg.id, msg);
    }
    return Array.from(map.values()).sort((a, b) => a.createdAt - b.createdAt);
  }, [olderMessages, serverMessages, pendingMessages]);

  const handleLoadOlder = async () => {
    if (!chatId || !hasMoreOlder || loadingOlder || !oldestDocRef.current) return;
    setLoadingOlder(true);
    try {
      const res = await loadOlderMessages(chatId, oldestDocRef.current);
      if (res.oldestDoc) oldestDocRef.current = res.oldestDoc;
      setHasMoreOlder(res.hasMore);
      if (res.messages.length > 0) {
        setOlderMessages((prev) => [...res.messages, ...prev]);
      }
    } catch (err) {
      setError(getUserFriendlyError(err, 'Could not load older messages.'));
    } finally {
      setLoadingOlder(false);
    }
  };

  const dispatchMessage = useCallback(
    async (text: string, messageId: string) => {
      if (!chatId || !firebaseUid) return;
      const optimistic: Message = {
        id: messageId,
        chatId,
        senderId: firebaseUid,
        text,
        messageType: 'text',
        createdAt: Date.now(),
        status: 'sending',
        clientPending: true,
      };
      upsertPendingMessage(chatId, optimistic);

      try {
        await sendTextMessage({
          chatId,
          messageId,
          senderId: firebaseUid,
          text,
        });
        removePendingMessage(chatId, messageId);
      } catch (err) {
        markPendingMessageFailed(
          chatId,
          messageId,
          getUserFriendlyError(err, 'Message failed to send.')
        );
      }
    },
    [chatId, firebaseUid, upsertPendingMessage, removePendingMessage, markPendingMessageFailed]
  );

  const handleSend = () => {
    setError(null);
    const parsed = messageTextSchema.safeParse(draft);
    if (!parsed.success) {
      return;
    }
    setDraft('');
    const messageId = generateClientMessageId();
    dispatchMessage(parsed.data, messageId);
    setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 60);
  };

  const handleRetry = useCallback(
    (msg: Message) => {
      dispatchMessage(msg.text, msg.id);
    },
    [dispatchMessage]
  );

  const renderMessage = useCallback(
    ({ item }: { item: Message }) => (
      <ChatBubble
        message={item}
        isOwn={item.senderId === firebaseUid}
        onRetry={handleRetry}
      />
    ),
    [firebaseUid, handleRetry]
  );

  const statusText = otherUser?.showLastSeen === false
    ? 'ConnectChat user'
    : formatLastSeen(otherUser?.lastActiveAt);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.headerBackground,
            borderBottomColor: colors.borderSubtle,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm + 2,
            gap: spacing.sm,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Back to chats">
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Avatar
          name={otherUser?.displayName ?? 'User'}
          uri={otherUser?.photoURL}
          size={40}
          showOnline={statusText === 'Online'}
        />
        <View style={{ flex: 1 }}>
          <Text style={[typography.bodyStrong, { color: colors.text }]} numberOfLines={1}>
            {otherUser?.displayName ?? 'Conversation'}
          </Text>
          <Text
            style={[
              typography.micro,
              { color: statusText === 'Online' ? colors.online : colors.textMuted },
            ]}
            numberOfLines={1}
          >
            {statusText}
          </Text>
        </View>
      </View>

      {error ? (
        <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm }}>
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </View>
      ) : null}

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {loadingInitial ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={combinedMessages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={[
              styles.listContent,
              combinedMessages.length === 0 ? { flexGrow: 1 } : undefined,
            ]}
            onContentSizeChange={() => {
              if (!loadingOlder) {
                listRef.current?.scrollToEnd({ animated: false });
              }
            }}
            ListHeaderComponent={
              hasMoreOlder && combinedMessages.length >= 25 ? (
                <Pressable
                  onPress={handleLoadOlder}
                  style={[styles.loadMore, { paddingVertical: spacing.sm }]}
                  disabled={loadingOlder}
                >
                  {loadingOlder ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Text style={[typography.captionStrong, { color: colors.primary }]}>
                      Load earlier messages
                    </Text>
                  )}
                </Pressable>
              ) : null
            }
            ListEmptyComponent={
              <EmptyState
                icon="chatbubble-outline"
                title="Start the conversation"
                description="Messages you send here are delivered in real time over the internet."
              />
            }
          />
        )}

        <View
          style={[
            styles.inputBar,
            {
              backgroundColor: colors.headerBackground,
              borderTopColor: colors.borderSubtle,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              gap: spacing.sm,
            },
          ]}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Message"
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={4000}
            style={[
              typography.body,
              styles.composerInput,
              {
                backgroundColor: colors.inputBackground,
                borderColor: colors.border,
                borderRadius: radius.xl,
                color: colors.text,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.sm + 2,
              },
            ]}
          />
          <Pressable
            onPress={handleSend}
            disabled={!draft.trim()}
            accessibilityRole="button"
            accessibilityLabel="Send message"
            style={[
              styles.sendBtn,
              {
                backgroundColor: draft.trim() ? colors.primary : colors.surfaceSecondary,
                borderRadius: radius.full,
              },
            ]}
          >
            <Ionicons
              name="send"
              size={18}
              color={draft.trim() ? '#FFFFFF' : colors.textMuted}
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  listContent: {
    paddingVertical: 10,
  },
  loadMore: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  composerInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderWidth: 1,
  },
  sendBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
