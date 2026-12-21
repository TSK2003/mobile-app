import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import { getFirebaseMessaging, getFirestore, serverTimestamp } from './firebase';
import {
  NOTIFICATION_CHANNEL_ID,
  NOTIFICATION_CHANNEL_NAME,
  STORAGE_KEYS,
} from '@/constants';
import { AppNotificationPayload } from '@/types';
import { logger } from '@/utils/errors';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: false, // Foreground notifications use our in-app banner.
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function configureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
    name: NOTIFICATION_CHANNEL_NAME,
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 150, 200],
    lightColor: '#2563EB',
    sound: 'default',
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const existing = await Notifications.getPermissionsAsync();
      if (existing.status !== 'granted') {
        const requested = await Notifications.requestPermissionsAsync();
        if (requested.status !== 'granted') {
          return false;
        }
      }
    }

    const authStatus = await getFirebaseMessaging().requestPermission();
    const enabled =
      authStatus === FirebaseMessagingTypes.AuthorizationStatus.AUTHORIZED ||
      authStatus === FirebaseMessagingTypes.AuthorizationStatus.PROVISIONAL;
    return enabled;
  } catch (error) {
    logger.error('NotificationService', 'Permission request failed', error);
    return false;
  }
}

function makeTokenDocId(token: string): string {
  // Deterministic safe document ID derived from the token tail.
  let hash = 0;
  for (let i = 0; i < token.length; i++) {
    hash = (hash * 31 + token.charCodeAt(i)) | 0;
  }
  return `android_${Math.abs(hash).toString(36)}_${token.slice(-10).replace(/[^a-zA-Z0-9]/g, '')}`;
}

export async function registerDeviceToken(uid: string): Promise<string | null> {
  try {
    const token = await getFirebaseMessaging().getToken();
    if (!token) return null;

    const tokenId = makeTokenDocId(token);
    await getFirestore()
      .collection('deviceTokens')
      .doc(uid)
      .collection('tokens')
      .doc(tokenId)
      .set(
        {
          token,
          platform: Platform.OS,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

    await AsyncStorage.setItem(STORAGE_KEYS.FCM_TOKEN_ID, tokenId);
    logger.info('NotificationService', 'Registered FCM device token');
    return tokenId;
  } catch (error) {
    logger.error('NotificationService', 'Failed to register FCM token', error);
    return null;
  }
}

export async function unregisterCurrentDeviceToken(uid: string): Promise<void> {
  try {
    const storedTokenId = await AsyncStorage.getItem(STORAGE_KEYS.FCM_TOKEN_ID);
    if (storedTokenId) {
      await getFirestore()
        .collection('deviceTokens')
        .doc(uid)
        .collection('tokens')
        .doc(storedTokenId)
        .delete();
      await AsyncStorage.removeItem(STORAGE_KEYS.FCM_TOKEN_ID);
    }
    await getFirebaseMessaging().deleteToken();
  } catch (error) {
    logger.error('NotificationService', 'Failed to unregister FCM token', error);
  }
}

export function subscribeToTokenRefresh(uid: string): () => void {
  return getFirebaseMessaging().onTokenRefresh(async (newToken) => {
    try {
      const tokenId = makeTokenDocId(newToken);
      await getFirestore()
        .collection('deviceTokens')
        .doc(uid)
        .collection('tokens')
        .doc(tokenId)
        .set(
          {
            token: newToken,
            platform: Platform.OS,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      await AsyncStorage.setItem(STORAGE_KEYS.FCM_TOKEN_ID, tokenId);
    } catch (error) {
      logger.error('NotificationService', 'Token refresh persistence failed', error);
    }
  });
}

export function extractNotificationPayload(
  remoteMessage: FirebaseMessagingTypes.RemoteMessage | null
): AppNotificationPayload | null {
  if (!remoteMessage) return null;
  const data = remoteMessage.data ?? {};
  return {
    chatId: typeof data.chatId === 'string' ? data.chatId : undefined,
    senderId: typeof data.senderId === 'string' ? data.senderId : undefined,
    senderName:
      typeof data.senderName === 'string'
        ? data.senderName
        : remoteMessage.notification?.title ?? undefined,
    messageId: typeof data.messageId === 'string' ? data.messageId : undefined,
    preview: remoteMessage.notification?.body ?? (typeof data.preview === 'string' ? data.preview : undefined),
  };
}

export function subscribeToForegroundMessages(
  onMessage: (payload: AppNotificationPayload) => void
): () => void {
  return getFirebaseMessaging().onMessage(async (remoteMessage) => {
    const payload = extractNotificationPayload(remoteMessage);
    if (payload) {
      onMessage(payload);
    }
  });
}

export function subscribeToNotificationOpen(
  onOpen: (payload: AppNotificationPayload) => void
): () => void {
  return getFirebaseMessaging().onNotificationOpenedApp((remoteMessage) => {
    const payload = extractNotificationPayload(remoteMessage);
    if (payload?.chatId) {
      onOpen(payload);
    }
  });
}

export async function getInitialNotificationPayload(): Promise<AppNotificationPayload | null> {
  try {
    const remoteMessage = await getFirebaseMessaging().getInitialNotification();
    return extractNotificationPayload(remoteMessage);
  } catch (error) {
    logger.error('NotificationService', 'getInitialNotification failed', error);
    return null;
  }
}

export function registerBackgroundMessageHandler(): void {
  getFirebaseMessaging().setBackgroundMessageHandler(async () => {
    // System displays notification payload automatically in background/killed states.
    // Avoid logging message contents here.
  });
}
