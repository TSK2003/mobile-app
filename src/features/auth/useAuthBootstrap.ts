import { useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { subscribeToAuthState } from '@/services/authService';
import { getUserProfile, touchLastActive } from '@/services/userService';
import { subscribeToConnectivity } from '@/services/connectivityService';
import { useAuthStore } from '@/store/authStore';
import { useChatStore } from '@/store/chatStore';
import { logger } from '@/utils/errors';

/**
 * Bootstraps Firebase auth session persistence, user profile loading,
 * network connectivity monitoring, and foreground presence updates.
 */
export function useAuthBootstrap(): void {
  const setAuthUser = useAuthStore((s) => s.setAuthUser);
  const setProfile = useAuthStore((s) => s.setProfile);
  const setInitialized = useAuthStore((s) => s.setInitialized);
  const setLoadingProfile = useAuthStore((s) => s.setLoadingProfile);
  const clearAllChats = useChatStore((s) => s.clearAllChats);

  useEffect(() => {
    const unsubNet = subscribeToConnectivity();

    const unsubAuth = subscribeToAuthState(async (user) => {
      if (!user) {
        setAuthUser(null, null);
        setProfile(null);
        setLoadingProfile(false);
        clearAllChats();
        setInitialized(true);
        return;
      }

      setAuthUser(user.uid, user.phoneNumber ?? null);
      setLoadingProfile(true);
      try {
        const profile = await getUserProfile(user.uid);
        setProfile(profile);
        if (profile) {
          touchLastActive(user.uid);
        }
      } catch (error) {
        logger.error('AuthBootstrap', 'Failed to load user profile', error);
      } finally {
        setLoadingProfile(false);
        setInitialized(true);
      }
    });

    const handleAppState = (nextState: AppStateStatus) => {
      const { firebaseUid, profile } = useAuthStore.getState();
      if (nextState === 'active' && firebaseUid && profile) {
        touchLastActive(firebaseUid);
      }
    };

    const appStateSub = AppState.addEventListener('change', handleAppState);

    return () => {
      unsubNet();
      unsubAuth();
      appStateSub.remove();
    };
  }, [setAuthUser, setProfile, setInitialized, setLoadingProfile, clearAllChats]);
}
