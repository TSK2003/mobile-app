import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Button, Card, ErrorBanner, Input } from '@/components';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useChatStore } from '@/store/chatStore';
import { deleteCurrentAccount, signOutUser } from '@/services/authService';
import { createOrUpdateProfile } from '@/services/userService';
import { uploadProfilePhoto } from '@/services/storageService';
import { formatPhoneDisplay, profileSchema } from '@/utils';
import { getUserFriendlyError } from '@/utils/errors';

export default function ProfileScreen() {
  const router = useRouter();
  const { colors, radius, spacing, typography } = useTheme();
  const firebaseUid = useAuthStore((s) => s.firebaseUid);
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);
  const resetAuth = useAuthStore((s) => s.resetAuth);
  const clearAllChats = useChatStore((s) => s.clearAllChats);

  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [about, setAbout] = useState(profile?.about ?? 'Available on ConnectChat');
  const [selectedUri, setSelectedUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startEditing = () => {
    setDisplayName(profile?.displayName ?? '');
    setAbout(profile?.about ?? 'Available on ConnectChat');
    setSelectedUri(null);
    setError(null);
    setEditing(true);
  };

  const handlePickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Photo library permission is needed to update your avatar.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setSelectedUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!firebaseUid || !profile) return;
    setError(null);
    const parsed = profileSchema.safeParse({ displayName, about });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid profile values.');
      return;
    }

    setSaving(true);
    try {
      let photoURL = profile.photoURL;
      if (selectedUri) {
        photoURL = await uploadProfilePhoto(firebaseUid, selectedUri);
      }
      const updated = await createOrUpdateProfile({
        uid: firebaseUid,
        phoneNumber: profile.phoneNumber,
        displayName: parsed.data.displayName,
        about: parsed.data.about,
        photoURL,
        isNewProfile: false,
      });
      setProfile(updated);
      setEditing(false);
    } catch (err) {
      setError(getUserFriendlyError(err, 'Could not update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    setError(null);
    setLoggingOut(true);
    try {
      await signOutUser();
      resetAuth();
      clearAllChats();
      router.replace('/(auth)/login');
    } catch (err) {
      setError(getUserFriendlyError(err, 'Failed to sign out.'));
    } finally {
      setLoggingOut(false);
    }
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your ConnectChat profile and sign you out. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setError(null);
            setDeleting(true);
            try {
              await deleteCurrentAccount();
              resetAuth();
              clearAllChats();
              router.replace('/(auth)/login');
            } catch (err) {
              setError(getUserFriendlyError(err, 'Failed to delete account.'));
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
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
        <Text style={[typography.title, { color: colors.text }]}>Profile</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
        {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

        <Card style={{ alignItems: 'center', gap: spacing.sm }}>
          <Pressable
            onPress={editing ? handlePickPhoto : undefined}
            disabled={!editing}
            style={styles.avatarWrap}
          >
            <Avatar
              name={profile?.displayName ?? 'User'}
              uri={selectedUri ?? profile?.photoURL}
              size={92}
            />
            {editing ? (
              <View
                style={[
                  styles.cameraBadge,
                  {
                    backgroundColor: colors.primary,
                    borderColor: colors.surface,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <Ionicons name="camera" size={16} color="#FFFFFF" />
              </View>
            ) : null}
          </Pressable>

          {!editing ? (
            <>
              <Text style={[typography.heading, { color: colors.text, marginTop: spacing.sm }]}>
                {profile?.displayName ?? 'ConnectChat User'}
              </Text>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                {profile?.about ?? 'Available on ConnectChat'}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {profile?.phoneNumber ? formatPhoneDisplay(profile.phoneNumber) : ''}
              </Text>
              <Button
                title="Edit Profile"
                variant="secondary"
                onPress={startEditing}
                style={{ marginTop: spacing.md }}
              />
            </>
          ) : (
            <View style={{ width: '100%', gap: spacing.md, marginTop: spacing.md }}>
              <Input
                label="Display Name"
                value={displayName}
                onChangeText={setDisplayName}
                maxLength={50}
              />
              <Input
                label="About"
                value={about}
                onChangeText={setAbout}
                maxLength={140}
              />
              <View style={styles.rowBtns}>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Cancel"
                    variant="outline"
                    onPress={() => setEditing(false)}
                    disabled={saving}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title="Save" onPress={handleSave} loading={saving} />
                </View>
              </View>
            </View>
          )}
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Button
            title="Log Out"
            variant="outline"
            onPress={handleLogout}
            loading={loggingOut}
          />
          <Button
            title="Delete Account"
            variant="danger"
            onPress={confirmDeleteAccount}
            loading={deleting}
          />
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
  avatarWrap: {
    position: 'relative',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBtns: {
    flexDirection: 'row',
    gap: 12,
  },
});
