import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { useConnectivityStore } from '@/store/connectivityStore';

export function ConnectionBanner() {
  const { colors, spacing, typography } = useTheme();
  const isConnected = useConnectivityStore((s) => s.isConnected);
  const isInternetReachable = useConnectivityStore((s) => s.isInternetReachable);

  if (isConnected && isInternetReachable) return null;

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: colors.warningBackground,
          paddingVertical: spacing.xs + 2,
          paddingHorizontal: spacing.lg,
          gap: spacing.sm,
        },
      ]}
    >
      <Ionicons name="cloud-offline-outline" size={15} color={colors.warning} />
      <Text style={[typography.captionStrong, { color: colors.warning }]}>
        No internet connection — messages will sync when reconnected
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
