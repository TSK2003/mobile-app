import {
  buildE164,
  buildPrivateChatId,
  e164PhoneSchema,
  formatPhoneDisplay,
  generateClientMessageId,
  getInitials,
  messageTextSchema,
  otpSchema,
  profileSchema,
} from '@/utils';
import { getUserFriendlyError } from '@/utils/errors';

describe('ConnectChat utils', () => {
  test('buildPrivateChatId is deterministic regardless of UID order', () => {
    expect(buildPrivateChatId('uid_a', 'uid_b')).toBe('uid_a__uid_b');
    expect(buildPrivateChatId('uid_b', 'uid_a')).toBe('uid_a__uid_b');
  });

  test('generateClientMessageId produces unique IDs', () => {
    const ids = new Set(Array.from({ length: 50 }, () => generateClientMessageId()));
    expect(ids.size).toBe(50);
  });

  test('buildE164 and formatPhoneDisplay format Indian numbers cleanly', () => {
    const e164 = buildE164('+91', '98765-43210');
    expect(e164).toBe('+919876543210');
    expect(e164PhoneSchema.safeParse(e164).success).toBe(true);
    expect(formatPhoneDisplay(e164)).toBe('+91 98765 43210');
  });

  test('otpSchema validates 6-digit codes only', () => {
    expect(otpSchema.safeParse('123456').success).toBe(true);
    expect(otpSchema.safeParse('12345').success).toBe(false);
    expect(otpSchema.safeParse('abcdef').success).toBe(false);
  });

  test('profileSchema enforces display name bounds', () => {
    expect(profileSchema.safeParse({ displayName: 'A' }).success).toBe(false);
    expect(profileSchema.safeParse({ displayName: 'Karthick S' }).success).toBe(true);
  });

  test('messageTextSchema rejects blank messages', () => {
    expect(messageTextSchema.safeParse('   ').success).toBe(false);
    expect(messageTextSchema.safeParse('Hello').success).toBe(true);
  });

  test('getInitials handles single and multi-word names', () => {
    expect(getInitials('Karthick')).toBe('KA');
    expect(getInitials('Karthick S')).toBe('KS');
    expect(getInitials('')).toBe('?');
  });

  test('getUserFriendlyError maps Firebase auth and network codes', () => {
    expect(getUserFriendlyError({ code: 'auth/invalid-verification-code' })).toContain(
      'incorrect'
    );
    expect(getUserFriendlyError({ code: 'auth/network-request-failed' })).toContain(
      'internet'
    );
    expect(getUserFriendlyError({ code: 'firestore/permission-denied' })).toContain(
      'permission'
    );
  });
});
