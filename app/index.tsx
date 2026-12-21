import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import { useTheme } from '@/theme';
import { APP_NAME } from '@/constants';

export default function IndexGate() {
  const { colors, radius, spacing, typography } = useTheme();
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isLoadingProfile = useAuthStore((s) => s.isLoadingProfile);
  const firebaseUid = useAuthStore((s) => s.firebaseUid);
  const profile = useAuthStore((s) => s.profile);

  if (!isInitialized || isLoadingProfile) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.logoBox,
            {
              backgroundColor: colors.primary,
              borderRadius: radius.xl,
              marginBottom: spacing.lg,
            },
          ]}
        >
          <Ionicons name="chatbubbles" size={40} color="#FFFFFF" />
        </View>
        <Text style={[typography.display, { color: colors.text }]}>{APP_NAME}</Text>
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>
          Real-time cloud messaging
        </Text>
        <ActivityIndicator
          size="small"
          color={colors.primary}
          style={{ marginTop: spacing.xxl }}
        />
      </View>
    );
  }

  if (!firebaseUid) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!profile) {
    return <Redirect href="/(auth)/profile-setup" />;
  }

  return <Redirect href="/(tabs)/chats" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBox: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
