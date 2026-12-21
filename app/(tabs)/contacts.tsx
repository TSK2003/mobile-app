import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Button, EmptyState, ErrorBanner, Input } from '@/components';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { searchUsersSecurely } from '@/services/userService';
import { createOrGetPrivateChat } from '@/services/chatService';
import { PublicUserSummary } from '@/types';
import { formatPhoneDisplay } from '@/utils';
import { getUserFriendlyError } from '@/utils/errors';

export default function ContactsScreen() {
  const router = useRouter();
  const { colors, radius, spacing, typography } = useTheme();
  const firebaseUid = useAuthStore((s) => s.firebaseUid);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicUserSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const [startingUid, setStartingUid] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async () => {
    setError(null);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setError('Enter a full phone number (e.g. +919876543210) or at least 2 letters of a name.');
      return;
    }

    setSearching(true);
    setHasSearched(true);
    try {
      const users = await searchUsersSecurely(trimmed);
      setResults(users.filter((u) => u.uid !== firebaseUid));
    } catch (err) {
      setError(getUserFriendlyError(err, 'Could not search users right now.'));
    } finally {
      setSearching(false);
    }
  };

  const handleStartChat = async (target: PublicUserSummary) => {
    if (!firebaseUid) return;
    setError(null);
    setStartingUid(target.uid);
    try {
      const chatId = await createOrGetPrivateChat({
        currentUid: firebaseUid,
        targetUid: target.uid,
      });
      router.push(`/chat/${chatId}`);
    } catch (err) {
      setError(getUserFriendlyError(err, 'Could not start conversation.'));
    } finally {
      setStartingUid(null);
    }
  };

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
        <Text style={[typography.title, { color: colors.text }]}>Find People</Text>
      </View>

      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

        <Input
          placeholder="Search by phone (+91...) or name"
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          onSubmitEditing={handleSearch}
          leftElement={<Ionicons name="search" size={18} color={colors.textMuted} />}
          rightElement={
            query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </Pressable>
            ) : null
          }
        />

        <Button
          title="Search Users"
          onPress={handleSearch}
          loading={searching}
        />

        <Text style={[typography.caption, { color: colors.textMuted }]}>
          For privacy, the full user directory is never listed publicly. Searches are verified securely on the server.
        </Text>
      </View>

      <FlatList
        data={results}
        keyExtractor={(item) => item.uid}
        contentContainerStyle={results.length === 0 ? { flexGrow: 1 } : undefined}
        renderItem={({ item }) => (
          <View
            style={[
              styles.userRow,
              {
                borderBottomColor: colors.borderSubtle,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
                gap: spacing.md,
              },
            ]}
          >
            <Avatar name={item.displayName} uri={item.photoURL} size={46} />
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyStrong, { color: colors.text }]} numberOfLines={1}>
                {item.displayName}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                {formatPhoneDisplay(item.phoneNumber)}
              </Text>
            </View>
            <Pressable
              onPress={() => handleStartChat(item)}
              disabled={startingUid === item.uid}
              style={[
                styles.chatBtn,
                {
                  backgroundColor: colors.primaryMuted,
                  borderRadius: radius.full,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm,
                },
              ]}
            >
              {startingUid === item.uid ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={[typography.captionStrong, { color: colors.primary }]}>Message</Text>
              )}
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          searching ? null : (
            <EmptyState
              icon={hasSearched ? 'person-outline' : 'search-outline'}
              title={hasSearched ? 'No matching users found' : 'Search ConnectChat users'}
              description={
                hasSearched
                  ? 'Ask the person to verify they have registered with ConnectChat using that number.'
                  : 'Enter a friend’s full phone number with country code or their display name.'
              }
            />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chatBtn: {
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
