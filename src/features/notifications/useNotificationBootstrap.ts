import { useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import {
  configureAndroidNotificationChannel,
  getInitialNotificationPayload,
  registerDeviceToken,
  requestNotificationPermission,
  subscribeToForegroundMessages,
  subscribeToNotificationOpen,
  subscribeToTokenRefresh,
} from '@/services/notificationService';
import { useAuthStore } from '@/store/authStore';
import { useChatStore } from '@/store/chatStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useToastStore } from '@/store/toastStore';

/**
 * Wires FCM permission requests, token lifecycle, foreground in-app banners,
 * and tap-to-open navigation with deduplication so the same notification never
 * navigates twice.
 */
export function useNotificationBootstrap(): void {
  const router = useRouter();
  const firebaseUid = useAuthStore((s) => s.firebaseUid);
  const profile = useAuthStore((s) => s.profile);
  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);
  const showToast = useToastStore((s) => s.showToast);
  const handledMessageIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    configureAndroidNotificationChannel();
  }, []);

  useEffect(() => {
    if (!firebaseUid || !profile) return;

    let unsubTokenRefresh: (() => void) | undefined;
    let active = true;

    const setup = async () => {
      if (!notificationsEnabled) return;
      const granted = await requestNotificationPermission();
      if (!active || !granted) return;

      await registerDeviceToken(firebaseUid);
      if (!active) return;
      unsubTokenRefresh = subscribeToTokenRefresh(firebaseUid);
    };

    setup();

    const navigateToChat = (chatId?: string, messageId?: string) => {
      if (!chatId) return;
      const key = messageId ? `${chatId}:${messageId}` : chatId;
      if (handledMessageIds.current.has(key)) return;
      handledMessageIds.current.add(key);

      // Keep set bounded
      if (handledMessageIds.current.size > 50) {
        const first = handledMessageIds.current.values().next().value;
        if (first) handledMessageIds.current.delete(first);
      }

      router.push(`/chat/${chatId}`);
    };

    const unsubForeground = subscribeToForegroundMessages((payload) => {
      const activeChatId = useChatStore.getState().activeChatId;
      const { notificationsEnabled: enabled, showNotificationPreview } = useSettingsStore.getState();
      if (!enabled) return;
      if (payload.chatId && payload.chatId === activeChatId) return;

      showToast({
        title: payload.senderName ?? 'New message',
        body: showNotificationPreview
          ? payload.preview ?? 'Sent you a message'
          : 'New ConnectChat message',
        type: 'message',
        chatId: payload.chatId,
      });
    });

    const unsubOpen = subscribeToNotificationOpen((payload) => {
      navigateToChat(payload.chatId, payload.messageId);
    });

    getInitialNotificationPayload().then((payload) => {
      if (active && payload?.chatId) {
        navigateToChat(payload.chatId, payload.messageId);
      }
    });

    return () => {
      active = false;
      unsubForeground();
      unsubOpen();
      unsubTokenRefresh?.();
    };
  }, [firebaseUid, profile, notificationsEnabled, router, showToast]);
}
