import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { useToastStore } from '@/store/toastStore';

export function InAppNotificationBanner() {
  const { colors, radius, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToastStore((s) => s.currentToast);
  const dismiss = useToastStore((s) => s.dismissToast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      dismiss();
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast, dismiss]);

  if (!toast) return null;

  const iconName =
    toast.type === 'message'
      ? 'chatbubble-ellipses'
      : toast.type === 'success'
      ? 'checkmark-circle'
      : toast.type === 'warning'
      ? 'warning'
      : toast.type === 'error'
      ? 'alert-circle'
      : 'information-circle';

  const accent =
    toast.type === 'success'
      ? colors.success
      : toast.type === 'warning'
      ? colors.warning
      : toast.type === 'error'
      ? colors.danger
      : colors.primary;

  const handlePress = () => {
    const chatId = toast.chatId;
    dismiss();
    if (chatId) {
      router.push(`/chat/${chatId}`);
    }
  };

  return (
    <View style={[styles.wrapper, { top: insets.top + spacing.sm, paddingHorizontal: spacing.md }]}>
      <Pressable
        onPress={handlePress}
        style={[
          styles.banner,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
            borderRadius: radius.lg,
            padding: spacing.md,
            gap: spacing.md,
          },
        ]}
      >
        <Ionicons name={iconName} size={22} color={accent} />
        <View style={styles.textCol}>
          <Text style={[typography.bodyStrong, { color: colors.text }]} numberOfLines={1}>
            {toast.title}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
            {toast.body}
          </Text>
        </View>
        <Pressable onPress={dismiss} hitSlop={8} accessibilityLabel="Dismiss notification">
          <Ionicons name="close" size={18} color={colors.textMuted} />
        </Pressable>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 100,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
  },
  textCol: {
    flex: 1,
  },
});
