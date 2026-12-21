import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components';
import { APP_NAME, APP_PACKAGE, APP_VERSION } from '@/constants';
import { ThemeMode, useTheme } from '@/theme';
import { useSettingsStore } from '@/store/settingsStore';
import { useAuthStore } from '@/store/authStore';
import { updateUserPrivacy } from '@/services/userService';
import { logger } from '@/utils/errors';

const THEME_OPTIONS: { label: string; value: ThemeMode; icon: keyof typeof Ionicons.glyphMap }[] = [
  { label: 'System', value: 'system', icon: 'phone-portrait-outline' },
  { label: 'Light', value: 'light', icon: 'sunny-outline' },
  { label: 'Dark', value: 'dark', icon: 'moon-outline' },
];

export default function SettingsScreen() {
  const { colors, radius, spacing, typography } = useTheme();
  const firebaseUid = useAuthStore((s) => s.firebaseUid);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);
  const showNotificationPreview = useSettingsStore((s) => s.showNotificationPreview);
  const showLastSeen = useSettingsStore((s) => s.showLastSeen);

  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const setNotificationsEnabled = useSettingsStore((s) => s.setNotificationsEnabled);
  const setShowNotificationPreview = useSettingsStore((s) => s.setShowNotificationPreview);
  const setShowLastSeen = useSettingsStore((s) => s.setShowLastSeen);

  const handleToggleLastSeen = async (val: boolean) => {
    setShowLastSeen(val);
    if (firebaseUid) {
      try {
        await updateUserPrivacy(firebaseUid, { showLastSeen: val });
      } catch (err) {
        logger.error('SettingsScreen', 'Failed to sync showLastSeen', err);
      }
    }
  };

  const handleTogglePreview = async (val: boolean) => {
    setShowNotificationPreview(val);
    if (firebaseUid) {
      try {
        await updateUserPrivacy(firebaseUid, { showNotificationPreview: val });
      } catch (err) {
        logger.error('SettingsScreen', 'Failed to sync showNotificationPreview', err);
      }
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
        <Text style={[typography.title, { color: colors.text }]}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
        <Card style={{ gap: spacing.md }}>
          <Text style={[typography.heading, { color: colors.text }]}>Appearance</Text>
          <View style={styles.themeRow}>
            {THEME_OPTIONS.map((opt) => {
              const active = themeMode === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setThemeMode(opt.value)}
                  style={[
                    styles.themeBtn,
                    {
                      backgroundColor: active ? colors.primaryMuted : colors.surfaceSecondary,
                      borderColor: active ? colors.primary : colors.border,
                      borderRadius: radius.md,
                      paddingVertical: spacing.md,
                    },
                  ]}
                >
                  <Ionicons
                    name={opt.icon}
                    size={20}
                    color={active ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      typography.captionStrong,
                      { color: active ? colors.primary : colors.textSecondary, marginTop: 4 },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Text style={[typography.heading, { color: colors.text }]}>Notifications</Text>
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyMedium, { color: colors.text }]}>Push Notifications</Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                Receive alerts for new incoming messages
              </Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
          <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyMedium, { color: colors.text }]}>Message Previews</Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                Show message text inside notifications
              </Text>
            </View>
            <Switch
              value={showNotificationPreview}
              onValueChange={handleTogglePreview}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Text style={[typography.heading, { color: colors.text }]}>Privacy</Text>
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyMedium, { color: colors.text }]}>Online & Last Seen</Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                Allow contacts to see when you were last active
              </Text>
            </View>
            <Switch
              value={showLastSeen}
              onValueChange={handleToggleLastSeen}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </Card>

        <Card style={{ gap: spacing.xs }}>
          <Text style={[typography.heading, { color: colors.text, marginBottom: spacing.xs }]}>
            About {APP_NAME}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            Version {APP_VERSION}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Package: {APP_PACKAGE}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.sm }]}>
            Cloud-backed real-time messaging powered by Firebase Authentication, Cloud Firestore, Cloud Functions, and FCM. Transport is encrypted via TLS; end-to-end encryption is not enabled in this version.
          </Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  themeBtn: {
    flex: 1,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});
