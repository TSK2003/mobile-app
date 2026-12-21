import { CountryCode } from '@/types';

export const APP_NAME = 'ConnectChat';
export const APP_PACKAGE = 'com.aescion.connectchat';
export const APP_VERSION = '1.0.0';

export const DEFAULT_COUNTRY: CountryCode = {
  name: 'India',
  code: 'IN',
  dialCode: '+91',
  flag: '🇮🇳',
  minLength: 10,
  maxLength: 10,
};

export const COUNTRY_CODES: CountryCode[] = [
  DEFAULT_COUNTRY,
  { name: 'United States', code: 'US', dialCode: '+1', flag: '🇺🇸', minLength: 10, maxLength: 10 },
  { name: 'United Kingdom', code: 'GB', dialCode: '+44', flag: '🇬🇧', minLength: 10, maxLength: 10 },
  { name: 'United Arab Emirates', code: 'AE', dialCode: '+971', flag: '🇦🇪', minLength: 9, maxLength: 9 },
  { name: 'Singapore', code: 'SG', dialCode: '+65', flag: '🇸🇬', minLength: 8, maxLength: 8 },
  { name: 'Australia', code: 'AU', dialCode: '+61', flag: '🇦🇺', minLength: 9, maxLength: 9 },
  { name: 'Canada', code: 'CA', dialCode: '+1', flag: '🇨🇦', minLength: 10, maxLength: 10 },
  { name: 'Germany', code: 'DE', dialCode: '+49', flag: '🇩🇪', minLength: 10, maxLength: 11 },
  { name: 'Malaysia', code: 'MY', dialCode: '+60', flag: '🇲🇾', minLength: 9, maxLength: 10 },
  { name: 'Japan', code: 'JP', dialCode: '+81', flag: '🇯🇵', minLength: 10, maxLength: 10 },
];

export const OTP_RESEND_SECONDS = 60;
export const OTP_LENGTH = 6;
export const MESSAGE_PAGE_SIZE = 30;
export const MAX_MESSAGE_LENGTH = 4000;
export const MAX_DISPLAY_NAME_LENGTH = 50;
export const MIN_DISPLAY_NAME_LENGTH = 2;

export const NOTIFICATION_CHANNEL_ID = 'connectchat_messages';
export const NOTIFICATION_CHANNEL_NAME = 'Messages';

export const FIREBASE_REGION = process.env.EXPO_PUBLIC_FIREBASE_REGION ?? 'us-central1';
export const USE_FIREBASE_EMULATOR = process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATOR === 'true';
export const EMULATOR_HOST = process.env.EXPO_PUBLIC_EMULATOR_HOST ?? '10.0.2.2';
export const IS_DEV = __DEV__;

export const STORAGE_KEYS = {
  SETTINGS: 'connectchat.settings.v1',
  FCM_TOKEN_ID: 'connectchat.fcmTokenId.v1',
} as const;
