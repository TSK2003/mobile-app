import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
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
import { Avatar, Button, ErrorBanner, Input } from '@/components';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { createOrUpdateProfile } from '@/services/userService';
import { uploadProfilePhoto } from '@/services/storageService';
import { formatPhoneDisplay, profileSchema } from '@/utils';
import { getUserFriendlyError } from '@/utils/errors';

export default function ProfileSetupScreen() {
  const router = useRouter();
  const { colors, radius, spacing, typography } = useTheme();
  const firebaseUid = useAuthStore((s) => s.firebaseUid);
  const phoneNumber = useAuthStore((s) => s.phoneNumber);
  const setProfile = useAuthStore((s) => s.setProfile);

  const [displayName, setDisplayName] = useState('');
  const [about, setAbout] = useState('Available on ConnectChat');
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePickPhoto = async () => {
    setError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Photo library permission is needed to choose a profile picture.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setSelectedImageUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    setError(null);
    if (!firebaseUid || !phoneNumber) {
      setError('Authentication session missing. Please sign in again.');
      router.replace('/(auth)/login');
      return;
    }

    const parsed = profileSchema.safeParse({ displayName, about });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please enter a valid display name.');
      return;
    }

    setSaving(true);
    try {
      let photoURL: string | null = null;
      if (selectedImageUri) {
        photoURL = await uploadProfilePhoto(firebaseUid, selectedImageUri);
      }

      const profile = await createOrUpdateProfile({
        uid: firebaseUid,
        phoneNumber,
        displayName: parsed.data.displayName,
        about: parsed.data.about,
        photoURL,
        isNewProfile: true,
      });

      setProfile(profile);
      router.replace('/(tabs)/chats');
    } catch (err) {
      setError(getUserFriendlyError(err, 'Could not save your profile. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.content, { padding: spacing.xxl }]}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[typography.title, { color: colors.text }]}>Set Up Your Profile</Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.xs }]}>
            Add your name and an optional photo so friends can recognize you.
          </Text>

          <View style={styles.avatarWrap}>
            <Pressable onPress={handlePickPhoto} style={styles.avatarBtn}>
              <Avatar name={displayName || 'CC'} uri={selectedImageUri} size={96} />
              <View
                style={[
                  styles.cameraBadge,
                  {
                    backgroundColor: colors.primary,
                    borderColor: colors.background,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <Ionicons name="camera" size={16} color="#FFFFFF" />
              </View>
            </Pressable>
            {phoneNumber ? (
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.sm }]}>
                {formatPhoneDisplay(phoneNumber)}
              </Text>
            ) : null}
          </View>

          <View style={{ gap: spacing.lg }}>
            {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

            <Input
              label="Display Name"
              placeholder="Enter your name"
              value={displayName}
              onChangeText={setDisplayName}
              maxLength={50}
              autoFocus
            />

            <Input
              label="About (optional)"
              placeholder="Available on ConnectChat"
              value={about}
              onChangeText={setAbout}
              maxLength={140}
            />

            <Button
              title="Complete Setup"
              onPress={handleSave}
              loading={saving}
              style={{ marginTop: spacing.sm }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingTop: 36,
  },
  avatarWrap: {
    alignItems: 'center',
    marginVertical: 28,
  },
  avatarBtn: {
    position: 'relative',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
