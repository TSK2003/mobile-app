import React, { useEffect, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { Button, ErrorBanner, Input } from '@/components';
import { OTP_LENGTH, OTP_RESEND_SECONDS } from '@/constants';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { sendPhoneOtp, verifyPhoneOtp } from '@/services/authService';
import { getUserProfile } from '@/services/userService';
import { formatPhoneDisplay, otpSchema } from '@/utils';
import { getUserFriendlyError } from '@/utils/errors';

export default function VerifyOtpScreen() {
  const router = useRouter();
  const { colors, spacing, typography } = useTheme();
  const pendingConfirmation = useAuthStore((s) => s.pendingConfirmation);
  const pendingPhoneNumber = useAuthStore((s) => s.pendingPhoneNumber);
  const setPendingVerification = useAuthStore((s) => s.setPendingVerification);
  const setProfile = useAuthStore((s) => s.setProfile);

  const [code, setCode] = useState('');
  const [countdown, setCountdown] = useState(OTP_RESEND_SECONDS);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  if (!pendingConfirmation || !pendingPhoneNumber) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background, padding: spacing.xxl }]}>
        <View style={styles.emptyWrap}>
          <Text style={[typography.heading, { color: colors.text }]}>Verification Session Expired</Text>
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.sm },
            ]}
          >
            Please go back and enter your phone number again to receive a new OTP.
          </Text>
          <Button
            title="Back to Login"
            onPress={() => router.replace('/(auth)/login')}
            style={{ marginTop: spacing.xl }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const handleVerify = async () => {
    setError(null);
    const parsed = otpSchema.safeParse(code);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a valid 6-digit OTP.');
      return;
    }

    setVerifying(true);
    try {
      const credential = await verifyPhoneOtp(pendingConfirmation, parsed.data);
      const uid = credential?.user.uid;
      setPendingVerification(null, null);

      if (!uid) {
        setError('Verification succeeded, but user session was not found.');
        return;
      }

      const existingProfile = await getUserProfile(uid);
      if (existingProfile) {
        setProfile(existingProfile);
        router.replace('/(tabs)/chats');
      } else {
        router.replace('/(auth)/profile-setup');
      }
    } catch (err) {
      setError(getUserFriendlyError(err, 'Invalid or expired OTP. Please try again.'));
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || resending) return;
    setError(null);
    setResending(true);
    try {
      const confirmation = await sendPhoneOtp(pendingPhoneNumber, true);
      setPendingVerification(confirmation, pendingPhoneNumber);
      setCode('');
      setCountdown(OTP_RESEND_SECONDS);
    } catch (err) {
      setError(getUserFriendlyError(err, 'Failed to resend OTP. Please try again shortly.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.header, { paddingHorizontal: spacing.lg, paddingVertical: spacing.md }]}>
          <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Go back">
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={[styles.content, { padding: spacing.xxl }]}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[typography.title, { color: colors.text }]}>Verify Your Number</Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm }]}>
            Enter the {OTP_LENGTH}-digit code sent to{' '}
            <Text style={[typography.bodyStrong, { color: colors.text }]}>
              {formatPhoneDisplay(pendingPhoneNumber)}
            </Text>
            .
          </Text>

          <View style={{ marginTop: spacing.xxl, gap: spacing.lg }}>
            {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

            <Input
              label="Verification Code (OTP)"
              placeholder="123456"
              keyboardType="number-pad"
              maxLength={OTP_LENGTH}
              value={code}
              onChangeText={(text) => setCode(text.replace(/\D/g, ''))}
              textContentType="oneTimeCode"
              autoFocus
              style={styles.otpInput}
              returnKeyType="done"
              onSubmitEditing={handleVerify}
            />

            <Button title="Verify & Continue" onPress={handleVerify} loading={verifying} />

            <View style={styles.resendRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                Didn&apos;t receive the code?{' '}
              </Text>
              {countdown > 0 ? (
                <Text style={[typography.captionStrong, { color: colors.textMuted }]}>
                  Resend in {countdown}s
                </Text>
              ) : (
                <Pressable onPress={handleResend} disabled={resending} hitSlop={8}>
                  <Text style={[typography.captionStrong, { color: colors.primary }]}>
                    {resending ? 'Sending...' : 'Resend OTP'}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  content: {
    flexGrow: 1,
    paddingTop: 24,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpInput: {
    letterSpacing: 8,
    fontSize: 22,
    textAlign: 'center',
    fontWeight: '700',
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
