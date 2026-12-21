import React, { useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, ErrorBanner, Input } from '@/components';
import { APP_NAME, COUNTRY_CODES, DEFAULT_COUNTRY } from '@/constants';
import { useTheme } from '@/theme';
import { CountryCode } from '@/types';
import { buildE164, e164PhoneSchema, normalizePhoneDigits } from '@/utils';
import { sendPhoneOtp } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { getUserFriendlyError } from '@/utils/errors';

export default function LoginScreen() {
  const router = useRouter();
  const { colors, radius, spacing, typography } = useTheme();
  const setPendingVerification = useAuthStore((s) => s.setPendingVerification);

  const [country, setCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [phoneInput, setPhoneInput] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendOtp = async () => {
    setError(null);
    const digits = normalizePhoneDigits(phoneInput);

    if (digits.length < country.minLength || digits.length > country.maxLength) {
      setError(`Enter a valid ${country.name} phone number (${country.minLength} digits).`);
      return;
    }

    const e164 = buildE164(country.dialCode, digits);
    const validation = e164PhoneSchema.safeParse(e164);
    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? 'Invalid phone number.');
      return;
    }

    setLoading(true);
    try {
      const confirmation = await sendPhoneOtp(e164);
      setPendingVerification(confirmation, e164);
      router.push('/(auth)/verify-otp');
    } catch (err) {
      setError(getUserFriendlyError(err, 'Could not send OTP. Please check your number and connection.'));
    } finally {
      setLoading(false);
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
          <View style={styles.brandBlock}>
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
              <Ionicons name="chatbubbles" size={34} color="#FFFFFF" />
            </View>
            <Text style={[typography.display, { color: colors.text }]}>{APP_NAME}</Text>
            <Text
              style={[
                typography.body,
                { color: colors.textSecondary, marginTop: spacing.sm, textAlign: 'center' },
              ]}
            >
              Sign in with your mobile number to chat securely over the internet.
            </Text>
          </View>

          <View style={{ marginTop: spacing.xxxl, gap: spacing.lg }}>
            {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

            <View>
              <Text
                style={[
                  typography.captionStrong,
                  { color: colors.textSecondary, marginBottom: spacing.xs },
                ]}
              >
                Country
              </Text>
              <Pressable
                onPress={() => setPickerVisible(true)}
                style={[
                  styles.countrySelector,
                  {
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                    paddingHorizontal: spacing.md,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Select country code"
              >
                <Text style={{ fontSize: 20, marginRight: spacing.sm }}>{country.flag}</Text>
                <Text style={[typography.bodyMedium, { color: colors.text, flex: 1 }]}>
                  {country.name} ({country.dialCode})
                </Text>
                <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
              </Pressable>
            </View>

            <Input
              label="Phone Number"
              placeholder={country.code === 'IN' ? '98765 43210' : 'Enter mobile number'}
              keyboardType="phone-pad"
              value={phoneInput}
              onChangeText={(text) => setPhoneInput(normalizePhoneDigits(text))}
              maxLength={country.maxLength}
              leftElement={
                <Text style={[typography.bodyMedium, { color: colors.textSecondary }]}>
                  {country.dialCode}
                </Text>
              }
              returnKeyType="done"
              onSubmitEditing={handleSendOtp}
            />

            <Button
              title="Send Verification Code"
              onPress={handleSendOtp}
              loading={loading}
              style={{ marginTop: spacing.sm }}
            />

            <Text
              style={[
                typography.caption,
                { color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm },
              ]}
            >
              Standard SMS verification applies. Works on mobile data, Wi-Fi, or mobile hotspot.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={pickerVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setPickerVisible(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.surface,
                borderTopLeftRadius: radius.xl,
                borderTopRightRadius: radius.xl,
                padding: spacing.lg,
              },
            ]}
          >
            <View style={[styles.modalHeader, { marginBottom: spacing.md }]}>
              <Text style={[typography.heading, { color: colors.text }]}>Select Country</Text>
              <Pressable onPress={() => setPickerVisible(false)} hitSlop={8}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>
            <FlatList
              data={COUNTRY_CODES}
              keyExtractor={(item) => `${item.code}-${item.dialCode}`}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    setCountry(item);
                    setPickerVisible(false);
                  }}
                  style={[
                    styles.countryItem,
                    {
                      borderBottomColor: colors.borderSubtle,
                      paddingVertical: spacing.md,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 22, marginRight: spacing.md }}>{item.flag}</Text>
                  <Text style={[typography.bodyMedium, { color: colors.text, flex: 1 }]}>
                    {item.name}
                  </Text>
                  <Text style={[typography.body, { color: colors.textSecondary }]}>
                    {item.dialCode}
                  </Text>
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  brandBlock: {
    alignItems: 'center',
  },
  logoBox: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countrySelector: {
    minHeight: 48,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
