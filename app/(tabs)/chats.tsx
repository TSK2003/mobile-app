import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Badge, ChatListSkeleton, EmptyState, ErrorBanner } from '@/components';
import { APP_NAME } from '@/constants';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useChatStore } from '@/store/chatStore';
import { subscribeToUserChats } from '@/services/chatService';
import { acknowledgeMessagesDelivered } from '@/services/messageService';
import { ChatListItem } from '@/types';
import { formatChatListTime } from '@/utils';
import { getUserFriendlyError } from '@/utils/errors';

export default function ChatsScreen() {
  const router = useRouter();
  const { colors, radius, spacing, typography } = useTheme();
  const firebaseUid = useAuthStore((s) => s.firebaseUid);
  const profile = useAuthStore((s) => s.profile);
  const chats = useChatStore((s) => s.chats);
  const isLoadingChats = useChatStore((s) => s.isLoadingChats);
  const setChats = useChatStore((s) => s.setChats);
  const setLoadingChats = useChatStore((s) => s.setLoadingChats);

  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseUid) return;
    setLoadingChats(true);
    setError(null);

    const unsub = subscribeToUserChats(
      firebaseUid,
      (items) => {
        setChats(items);
        setLoadingChats(false);
        // Acknowledge delivery for chats that have unread incoming messages.
        for (const item of items) {
          if (item.unreadCount > 0 && item.chat.lastMessageSenderId !== firebaseUid) {
            acknowledgeMessagesDelivered(item.chat.id);
          }
        }
      },
      (err) => {
        setLoadingChats(false);
        setError(getUserFriendlyError(err, 'Unable to load conversations.'));
      }
    );

    return () => unsub();
  }, [firebaseUid, setChats, setLoadingChats]);

  const filteredChats = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (item) =>
        item.otherUser.displayName.toLowerCase().includes(q) ||
        item.otherUser.phoneNumber.includes(q) ||
        item.chat.lastMessage.toLowerCase().includes(q)
    );
  }, [chats, search]);

  const renderItem = useCallback(
    ({ item }: { item: ChatListItem }) => {
      const isUnread = item.unreadCount > 0;
      const isOwnLast = item.chat.lastMessageSenderId === firebaseUid;

      return (
        <Pressable
          onPress={() => router.push(`/chat/${item.chat.id}`)}
          style={({ pressed }) => [
            styles.chatRow,
            {
              backgroundColor: pressed ? colors.surfaceSecondary : colors.background,
              borderBottomColor: colors.borderSubtle,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.md,
              gap: spacing.md,
            },
          ]}
        >
          <Avatar
            name={item.otherUser.displayName}
            uri={item.otherUser.photoURL}
            size={50}
          />
          <View style={styles.chatContent}>
            <View style={styles.chatTopRow}>
              <Text
                style={[typography.bodyStrong, { color: colors.text, flex: 1 }]}
                numberOfLines={1}
              >
                {item.otherUser.displayName}
              </Text>
              <Text
                style={[
                  typography.micro,
                  { color: isUnread ? colors.primary : colors.textMuted },
                ]}
              >
                {formatChatListTime(item.chat.lastMessageAt)}
              </Text>
            </View>
            <View style={[styles.chatBottomRow, { marginTop: spacing.xxs + 1 }]}>
              <Text
                style={[
                  isUnread ? typography.captionStrong : typography.caption,
                  {
                    color: isUnread ? colors.text : colors.textSecondary,
                    flex: 1,
                    marginRight: spacing.sm,
                  },
                ]}
                numberOfLines={1}
              >
                {item.chat.lastMessage
                  ? isOwnLast
                    ? `You: ${item.chat.lastMessage}`
                    : item.chat.lastMessage
                  : 'No messages yet — say hi!'}
              </Text>
              <Badge count={item.unreadCount} />
            </View>
          </View>
        </Pressable>
      );
    },
    [colors, firebaseUid, router, spacing, typography]
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.headerBackground,
            borderBottomColor: colors.borderSubtle,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          },
        ]}
      >
        <Text style={[typography.title, { color: colors.text }]}>{APP_NAME}</Text>
        <Pressable
          onPress={() => router.push('/(tabs)/profile')}
          accessibilityLabel="Open profile"
          hitSlop={8}
        >
          <Avatar
            name={profile?.displayName ?? 'Me'}
            uri={profile?.photoURL}
            size={36}
          />
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }}>
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.inputBackground,
              borderColor: colors.border,
              borderRadius: radius.full,
              paddingHorizontal: spacing.md,
            },
          ]}
        >
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search conversations"
            placeholderTextColor={colors.textMuted}
            style={[typography.body, styles.searchInput, { color: colors.text }]}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {error ? (
        <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.sm }}>
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </View>
      ) : null}

      {isLoadingChats ? (
        <ChatListSkeleton />
      ) : (
        <FlatList
          data={filteredChats}
          keyExtractor={(item) => item.chat.id}
          renderItem={renderItem}
          contentContainerStyle={filteredChats.length === 0 ? { flexGrow: 1 } : undefined}
          ListEmptyComponent={
            <EmptyState
              icon="chatbubbles-outline"
              title={search ? 'No matching chats' : 'No conversations yet'}
              description={
                search
                  ? 'Try another name or phone number.'
                  : 'Find registered friends by phone number or name to start messaging.'
              }
              actionLabel={search ? undefined : 'Start Conversation'}
              onAction={search ? undefined : () => router.push('/(tabs)/contacts')}
            />
          }
        />
      )}

      <Pressable
        onPress={() => router.push('/(tabs)/contacts')}
        accessibilityRole="button"
        accessibilityLabel="Start new conversation"
        style={[
          styles.fab,
          {
            backgroundColor: colors.primary,
            borderRadius: radius.full,
            right: spacing.xl,
            bottom: spacing.xl,
          },
        ]}
      >
        <Ionicons name="chatbubble-ellipses" size={24} color="#FFFFFF" />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchBox: {
    height: 42,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chatContent: {
    flex: 1,
  },
  chatTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chatBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fab: {
    position: 'absolute',
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
});
